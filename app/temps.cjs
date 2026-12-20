// Temperaturer: läser LibreHardwareMonitors egen webbserver (data.json). Bara läsning, inget installeras.
'use strict';
const num = v => { const m = String(v ?? '').replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, '$1').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };

// Går igenom sensorträdet. Hårdvarunoder känns igen på ikonen (cpu.png, ati.png/amd.png/nvidia.png, mainboard.png …).
function parse(root) {
  const out = { cpu: null, cpuMax: null, gpu: null, hot2: null, fans: [], gpuFan: null, cpuName: '', gpuName: '' };
  const hwKind = n => { const u = String(n.ImageURL || '').toLowerCase();
    if (/cpu/.test(u)) return 'cpu'; if (/ati|amd|nvidia|radeon|gpu/.test(u) && !/cpu/.test(u)) return 'gpu'; if (/mainboard|chip|superio/.test(u)) return 'mb'; return null; };
  const cpuT = [], gpuAll = new Map(); // gpu-namn -> temperaturer (Ryzen har också en inbyggd Radeon)
  (function walk(n, hw) {
    const k = hwKind(n); if (k && n.Children?.length) { hw = { kind: k, name: String(n.Text || '') }; if (k === 'cpu' && !out.cpuName) out.cpuName = hw.name; }
    const v = String(n.Value ?? ''), text = String(n.Text || '');
    if (!n.Children?.length && hw && v) {
      const type = String(n.Type || ''), isT = type === 'Temperature' || /°C/.test(v), isF = type === 'Fan' || /RPM/i.test(v), x = num(v);
      if (x != null && isT && x > 0 && x < 150) { if (hw.kind === 'cpu') cpuT.push({ text, x }); if (hw.kind === 'gpu') { if (!gpuAll.has(hw.name)) gpuAll.set(hw.name, []); gpuAll.get(hw.name).push({ text, x }); } }
      if (x != null && isF && x > 0 && x < 20000) { if (hw.kind === 'gpu') { if (!out.gpuFan) out.gpuFan = Math.round(x); } else out.fans.push({ name: text.replace(/^Fan\s*#?/i, 'Fläkt ').trim().slice(0, 24), rpm: Math.round(x) }); }
    }
    for (const c of n.Children || []) walk(c, hw);
  })(root);
  const pick = (arr, re) => (arr.find(t => re.test(t.text)) || null);
  const c = pick(cpuT, /Tctl|Tdie|Package|CPU Total/i) || pick(cpuT, /Core.*Average|Core Max/i) || (cpuT.length ? cpuT.reduce((a, b) => (b.x > a.x ? b : a)) : null);
  if (c) out.cpu = Math.round(c.x); if (cpuT.length) out.cpuMax = Math.round(Math.max(...cpuT.map(t => t.x)));
  const names = [...gpuAll.keys()], dgpu = names.find(n => /\b(RX|RTX|GTX|Arc|Quadro|Pro W)\b/i.test(n)) || names.find(n => !/Radeon\(TM\) Graphics|^AMD Radeon Graphics$|UHD|Iris/i.test(n)) || names[0];
  const gpuT = dgpu ? gpuAll.get(dgpu) : []; out.gpuName = dgpu || '';
  const g = pick(gpuT, /^GPU Core$|GPU Core|^GPU$|Edge/i) || gpuT[0]; if (g) out.gpu = Math.round(g.x);
  const h = pick(gpuT, /Hot ?Spot|Junction/i); if (h) out.hot2 = Math.round(h.x);
  out.fans = out.fans.slice(0, 8);
  return out;
}

module.exports = function createTemps({ getPrefs, onChange, onWarn, linux }) {
  let state = null, timer = null, warned = { cpu: 0, gpu: 0 };
  async function poll() {
    const P = getPrefs(); if (!P.tempOn) { state = null; onChange(state); return state; }
    try {
      let v;
      if (linux) { // Linux: kärnans egna sensorer (/sys/class/hwmon) och nvidia-smi, inget extra program behövs
        const t = await linux(); v = { cpu: t.cpu, cpuMax: t.cpu, gpu: t.gpu, hot2: null, fans: t.fans.slice(0, 8).map((rpm, i) => ({ name: 'Fläkt ' + (i + 1), rpm })), gpuFan: null, cpuName: '', gpuName: t.gpuName };
        if (v.cpu == null && v.gpu == null) throw new Error('Hittar inga temperaturer i /sys/class/hwmon. Prova: sudo pacman -S lm_sensors && sudo sensors-detect');
      } else {
      const r = await fetch(P.tempUrl.replace(/\/+$/, '') + '/data.json', { signal: AbortSignal.timeout(3000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
      v = parse(await r.json());
      if (v.cpu == null && v.gpu == null) throw new Error('Hittar inga temperaturer. Kör du LibreHardwareMonitor som administratör?');
      }
      const hotC = v.cpu != null && v.cpu >= P.tempCpuMax, hotG = v.gpu != null && v.gpu >= P.tempGpuMax;
      state = { ok: true, ...v, hot: hotC || hotG, at: Date.now() };
      const now = Date.now();
      if (hotC && now - warned.cpu > 10 * 60000) { warned.cpu = now; onWarn({ part: 'CPU', t: v.cpu, max: P.tempCpuMax }); }
      if (hotG && now - warned.gpu > 10 * 60000) { warned.gpu = now; onWarn({ part: 'GPU', t: v.gpu, max: P.tempGpuMax }); }
    } catch (e) {
      const msg = e.name === 'TimeoutError' || /ECONNREFUSED|fetch failed/i.test(e.message + (e.cause?.code || '')) ? 'Hittar inte LibreHardwareMonitor. Är webbservern igång (Options → Remote Web Server → Run)?' : e.message;
      state = { ok: false, error: msg, at: Date.now() };
    }
    onChange(state); return state;
  }
  function start() { clearInterval(timer); timer = setInterval(() => { if (getPrefs().tempOn) poll(); }, 5000); if (getPrefs().tempOn) poll(); }
  return { poll, start, get state() { return state; }, _parse: parse };
};
