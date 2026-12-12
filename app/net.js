// Nät-fliken (VPN och nätverk), musikpulsen och "Förklara det här". Laddas efter extras.js.
var VPNS = null, PINGV = undefined;
let NET = null, NETIP = null, SPEED = null, netPoll = 0, SHOWIP = false, showT = 0;
const eye = () => `<button class="neye" data-neye title="${SHOWIP ? 'Dölj' : 'Visa'}"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${SHOWIP ? '' : '<path d="M4 4l16 16"/>'}</svg></button>`;
const priv = t => `<span class="priv ${SHOWIP ? '' : 'hid'}">${t}</span>`;
const flag = cc => /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '';
const mbit = bps => bps == null ? '–' : bps * 8 / 1e6 >= 10 ? Math.round(bps * 8 / 1e6) + ' Mbit/s' : (bps * 8 / 1e6).toFixed(1) + ' Mbit/s';
const VPNN = { proton: 'Proton VPN', surfshark: 'Surfshark', nordvpn: 'NordVPN', mullvad: 'Mullvad VPN', other: 'VPN-appen' }, vpnName = () => VPNN[P.vpnApp] || 'VPN-appen';
const vpnOpen = () => island.vpnOpen().then(r => { if (!r.ok) say(r.error || 'Kunde inte öppna VPN-appen.', { id: 'cfile', force: true, mood: 'wait', ms: 6000 }); });
const LAND = { SE: 'Sverige', NO: 'Norge', DK: 'Danmark', FI: 'Finland', DE: 'Tyskland', NL: 'Nederländerna', CH: 'Schweiz', GB: 'Storbritannien', US: 'USA', FR: 'Frankrike', IS: 'Island', ES: 'Spanien', IT: 'Italien', PL: 'Polen', JP: 'Japan', CA: 'Kanada' };

island.netx.vpn().then(v => { VPNS = v; draw(); });
island.netx.onPing(v => { PINGV = v; draw(); });
island.netx.onVpn(v => {
  VPNS = v; NETIP = null; draw();
  if (EV('vpn')) { if (!v.on) say('⚠ VPN:en slogs av!', { id: 'vpn', mood: 'wait', urgent: true, force: true, ms: 0, sound: P.sound, buttons: [['Öppna ' + vpnName(), vpnOpen], ['OK', () => {}]] });
    else say('🛡 VPN är på igen.', { id: 'vpn', mood: 'happy', ms: 5000, force: true }); }
  if (P.netAutoIp) setTimeout(getIp, 3000);
});
island.netx.onSpeed(x => { if (SPEED?.busy) { SPEED.phase = x.phase; SPEED.pct = x.of ? Math.round(x.bytes / x.of * 100) : SPEED.pct; if (tab === 'net') drawNet(); } });

async function pollNet() { if (tab !== 'net' || small) return; NET = await island.netx.info(); VPNS = NET.vpn; if (NET.ping !== undefined) PINGV = NET.ping; drawNet(); }
async function getIp() { NETIP = { busy: true }; if (tab === 'net') drawNet(); NETIP = await island.netx.ip(); if (tab === 'net') drawNet(); }
async function runSpeed() { if (SPEED?.busy) return; SPEED = { busy: true, phase: 'ping', pct: 0 }; drawNet(); const r = await island.netx.speed(); SPEED = r; drawNet(); }

const shield = on => `<svg viewBox="0 0 64 72" width="74" height="84"><defs><linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${on ? '#3ddc97' : '#ff6b6b'}"/><stop offset="1" stop-color="${on ? '#1a8f5f' : '#b02a2a'}"/></linearGradient></defs>
  <path d="M32 3l26 10v19c0 17-11 30-26 37C17 62 6 49 6 32V13z" fill="url(#shg)" ${on ? 'class="shon"' : ''}/>${on ? '<path d="M21 36l8 8 15-16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M24 26l16 16M40 26L24 42" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'}</svg>`;
function drawNet() {
  const el = $('t-net'); if (!el) return;
  const n = NET, v = VPNS || n?.vpn || { on: false }, w = n?.wifi, wired = !w && (n?.ifaces || []).some(x => !/^(vEthernet|VirtualBox|VMware|Loopback)/i.test(x.name) && x.name !== v.name);
  const conn = w ? `${esc(w.ssid)}${w.signal != null ? ` <span class="muted">${w.signal}%</span>` : ''}` : wired ? 'Kabel' : n ? '<span class="muted">Ingen anslutning</span>' : '…';
  const local = (n?.ifaces || []).find(x => x.name !== v.name)?.ip || '–';
  const card = (k, val, extra = '') => `<div class="ncard"><div class="k">${k}</div><div class="nv">${val}</div>${extra}</div>`;
  const ping = !P.netPing ? '<button class="lbtn" data-nping>Slå på</button>' : PINGV == null ? '<span class="muted">–</span>' : `${Math.round(PINGV)} <small>ms</small>`;
  const ip = !NETIP ? '<button class="lbtn" data-nip>Visa</button>' : NETIP.busy ? '<span class="muted">…</span>' : NETIP.ok ? `${flag(NETIP.loc)} ${priv(esc(NETIP.ip))}` : '<button class="lbtn" data-nip>Försök igen</button>';
  const ipSub = NETIP && !NETIP.busy && !NETIP.ok ? '<div class="ns">Ingen kontakt</div>' : NETIP?.ok ? `<div class="ns">${esc(LAND[NETIP.loc] || NETIP.loc)}${NETIP.busy ? '' : ' · <a data-nip>uppdatera</a>'}</div>` : '';
  const sp = !SPEED ? '<button class="lbtn" data-nspeed>Testa</button>' : SPEED.busy ? `<div class="nprog"><i style="width:${SPEED.phase === 'up' ? 100 : SPEED.pct || 0}%"></i></div>` : SPEED.ok ? `↓${SPEED.down} ↑${SPEED.up}` : '<button class="lbtn" data-nspeed>Försök igen</button>';
  const spSub = SPEED && !SPEED.busy && !SPEED.ok ? '<div class="ns">Ingen kontakt</div>' : SPEED?.busy ? `<div class="ns">${SPEED.phase === 'up' ? 'Testar uppladdning…' : 'Testar nedladdning…'}</div>` : SPEED?.ok ? `<div class="ns">Mbit/s · ping ${SPEED.ping ?? '–'} ms · <a data-nspeed>igen</a></div>` : '';
  el.innerHTML = `<div class="netv"><div class="nvpn ${v.on ? 'on' : 'off'}">${shield(v.on)}<div><div class="nbig">${v.on ? 'VPN på' : 'VPN av'}</div>
      <div class="ns">${v.on ? esc(v.name) + (v.ip ? ' · ' + priv(esc(v.ip)) : '') : n?.protonApp ? `${esc(vpnName())} är igång men inte ansluten` : 'Du surfar utan VPN'}</div>
      <button class="lbtn" data-nvpn style="margin-top:7px">${v.on ? 'Öppna VPN' : 'Anslut VPN'}</button></div></div>
    <div class="ngrid">${card(w ? 'WI-FI' : 'NÄTVERK', conn, w?.signal != null ? `<div class="nsig">${[25, 50, 75, 100].map(t => `<i class="${w.signal >= t - 12 ? 'on' : ''}"></i>`).join('')}</div>` : '')}
      ${card('LOKAL IP', `<span class="mono">${priv(esc(local))}</span>`, eye())}
      ${card('TRAFIK', n?.rate ? `↓ ${mbit(n.rate.down)}` : '<span class="muted">–</span>', n?.rate ? `<div class="ns">↑ ${mbit(n.rate.up)}</div>` : '')}
      ${card('PING', ping, P.netPing ? `<div class="ns">${esc(P.pingHost)}</div>` : '')}${card('PUBLIK IP', ip, ipSub + (NETIP?.ok ? eye() : ''))}${card('HASTIGHET', sp, spSub)}</div></div>`;
}
const _draw2 = draw; draw = function () { _draw2(); if (tab === 'net') { drawNet(); if (!NET) pollNet(); } };
setInterval(pollNet, 2000);
document.addEventListener('click', e => {
  if (e.target.closest('[data-neye]')) { SHOWIP = !SHOWIP; clearTimeout(showT); if (SHOWIP) showT = setTimeout(() => { SHOWIP = false; drawNet(); }, 15000); return drawNet(); }
  if (e.target.closest('[data-nip]')) return getIp();
  if (e.target.closest('[data-nspeed]')) return runSpeed();
  if (e.target.closest('[data-nping]')) return island.setPrefs({ netPing: true }).then(pollNet);
  if (e.target.closest('[data-nvpn]')) return vpnOpen();
});

// ================= musikpuls =================
let PL = { stream: null, an: null, ctx: null, raf: 0, pv: 0, avg: 0, fails: 0, stopT: 0 };
function vivid(c) {
  const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(c || ''); if (!m) return c;
  let [r, g, b] = m.slice(1).map(x => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, d = mx - mn;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `hsl(${Math.round(h * 60 + 360) % 360} ${d < .08 ? 10 : 85}% 62%)`;
}
const pfx = document.createElement('div'); pfx.id = 'pulsefx'; document.querySelector('.island').appendChild(pfx);
// ljudnivå från Windows mätare: musikappen (automatiskt) eller en vald ljudenhet (t.ex. SteelSeries Sonar - Media).
// Används av musikpulsen och musikvyn i stället för att lyssna på hela standardenheten.
const METER = { v: -1, at: 0, users: new Set(), name: null, since: 0, win: null };
island.meter?.on(v => { METER.v = v; METER.at = performance.now(); });
island.meter?.spec?.(a => { METER.spec = a; METER.sat = performance.now(); });
const specOk = () => METER.spec && performance.now() - METER.sat < 600; // riktiga frekvensband (32 st, bas → diskant, 0–99)
const meterOk = () => METER.v >= 0 && performance.now() - METER.at < 600;
// mätaren ger rå amplitud (0–1); örat hör i decibel, så -42 dB → 0 och 0 dB → 1 (annars ser högt ljud lågt ut)
const meterLvl = () => METER.v > 0.0001 ? Math.max(0, Math.min(1, (20 * Math.log10(METER.v) + 42) / 40)) : 0;
const meterTarget = () => P.meterSrc ? 'dev:' + P.meterSrc : String(music?.app || '').split('!').pop().replace(/\.exe$/i, '').trim();
// har mätaren fått en chans (ett par sekunder) utan att hitta något? då får den gamla ljudanalysen ta över
const meterGaveUp = () => METER.win === false || (!meterOk() && performance.now() - METER.since > 6000);
function meterUse(who, on) {
  if (on) METER.users.add(who); else METER.users.delete(who);
  const n = METER.users.size && music?.playing ? meterTarget() : '';
  if (n !== METER.name) { METER.name = n; METER.v = -1; METER.since = performance.now(); island.meter?.watch(n).then(w => { METER.win = w; }).catch(() => {}); }
}
const wantPulse = () => P.pulse !== 'off' && !document.body.classList.contains('lite') && music?.playing && !document.body.classList.contains('ghost') && !document.hidden;
async function startBeat() {
  if (PL.stream || PL.fails > 2) return Boolean(PL.stream);
  try {
    const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    st.getVideoTracks().forEach(t => t.stop());
    if (!st.getAudioTracks().length) throw new Error('inget ljud');
    PL.ctx = new AudioContext(); const src = PL.ctx.createMediaStreamSource(st); PL.an = PL.ctx.createAnalyser(); PL.an.fftSize = 256; PL.an.smoothingTimeConstant = .35; src.connect(PL.an);
    PL.stream = st; PL.buf = new Uint8Array(PL.an.frequencyBinCount); LS.set('pulse-err', ''); return true;
  } catch (e) { PL.fails++; LS.set('pulse-err', String(e?.message || e)); return false; }
}
function stopBeat() { try { PL.stream?.getTracks().forEach(t => t.stop()); PL.ctx?.close(); } catch {} PL.stream = PL.an = PL.ctx = null; }
function pulseFrame(t) {
  PL.raf = 0; if (!wantPulse()) return endPulse();
  const k = P.pulseStrength / 100;
  if (P.pulse === 'beat' && meterOk()) {
    const l = specOk() ? (METER.spec[1] + METER.spec[2] + METER.spec[3] + METER.spec[4]) / 396 : meterLvl(); PL.mavg = (PL.mavg || 0) * .94 + l * .06;
    const hit = l > PL.mavg * 1.08 + .02 ? Math.min(1, (l - PL.mavg) * 5) : 0; PL.pv = Math.max(PL.pv * .85, hit, l * .3);
  } else if (P.pulse === 'beat' && PL.an) {
    PL.an.getByteFrequencyData(PL.buf); let bass = 0; for (let i = 1; i <= 4; i++) bass += PL.buf[i]; bass /= 4;
    PL.avg = PL.avg ? PL.avg * .96 + bass * .04 : bass;
    const hit = bass > PL.avg * 1.12 + 6 ? Math.min(1, (bass - PL.avg) / 60) : 0;
    PL.pv = Math.max(PL.pv * .87, hit, bass / 255 * .25);
  } else PL.pv = .18 + .32 * (.5 + .5 * Math.sin(t / 650));
  const o = Math.round(PL.pv * k * 25) / 25; if (o !== PL.last) { PL.last = o; pfx.style.opacity = o; } // bara opacity på ett eget lager: billigt
  PL.raf = requestAnimationFrame(t2 => { if (t2 - (PL.t || 0) < 66) { PL.raf = requestAnimationFrame(pulseFrame); return; } PL.t = t2; pulseFrame(t2); });
}
function endPulse() { document.body.classList.remove('pulsing'); pfx.style.opacity = 0; PL.last = 0; if (PL.raf) cancelAnimationFrame(PL.raf); PL.raf = 0; }
setInterval(async () => {
  meterUse('pulse', wantPulse() && P.pulse === 'beat');
  if (!wantPulse()) { if (PL.stream && !PL.stopT) PL.stopT = setTimeout(() => { stopBeat(); PL.stopT = 0; }, 8000); return; }
  clearTimeout(PL.stopT); PL.stopT = 0;
  if (P.pulse === 'beat' && meterOk() && PL.stream) stopBeat(); // mätaren fungerar: ingen skärmfångst behövs
  if (P.pulse === 'beat' && !PL.stream && meterGaveUp()) await startBeat();
  if (P.pulse !== 'beat' && PL.stream) stopBeat();
  artColor?.();
  const col = P.pulseColor === 'cover' && ARTC ? vivid(ARTC) : getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '#7a5cff';
  if (pfx.dataset.c !== col) { pfx.dataset.c = col; pfx.style.setProperty('--mc', col); }
  document.body.classList.add('pulsing'); if (!PL.raf) PL.raf = requestAnimationFrame(pulseFrame);
}, 1000);
island.onPrefs?.(() => { PL.fails = 0; });

// ================= Förklara det här =================
const EXPLAIN = {
  simple: 'Förklara det här kort och enkelt på svenska. Är det kod, ett kommando eller ett felmeddelande: säg vad det gör eller betyder, och hur man fixar det om något är fel.',
  tech: 'Förklara det här tekniskt och noggrant på svenska. Är det kod: gå igenom vad den gör steg för steg och peka ut fel, risker eller saker som kan göras bättre.',
  translate: 'Översätt det här till svenska. Är det redan svenska, översätt till engelska. Svara bara med översättningen.',
};
const explainFn = async t => {
  let style = P.explainStyle; if (t && typeof t === 'object') { style = t.style || style; t = t.t; }
  const key = pretty0(style === 'translate' && P.keys?.translate ? P.keys.translate : P.keys?.explain);
  if (!t) return say(`Kopiera texten först (Ctrl+C), tryck sedan ${key}.`, { id: 'expl', mood: 'wait', force: true, ms: 7000 });
  if (CH?.busy) return say('Claude svarar redan på något. Vänta en stund.', { id: 'expl', force: true, ms: 5000 });
  show('claude'); setSmall(false); pinned = 'chat';
  await island.chat.send(`${EXPLAIN[style] || EXPLAIN.simple}\n\n"""\n${t}\n"""`, { local: Boolean(P.localExplain) });
};
island.onExplain(explainFn);
window.addEventListener("ci-explain", e => explainFn(e.detail));
function pretty0(a) { return String(a || 'Ctrl+Alt+E').replace(/Control/g, 'Ctrl').replace(/\+/g, '+'); }
