// Text från bild (OCR) och låtigenkänning: bubblor i ön.
(function () {
  if (!window.island?.ocr) return;
  // byter ut ön:s pratbubbla med samma id i stället för att den nya tappas
  const say = (text, opt) => { if (bubCur?.id === opt.id) { bubQ.unshift({ text, ...opt }); return nextBubble(); } window.say(text, opt); };
  // ---- text från bild ----
  island.ocr.on(r => {
    if (r.busy) return say('🔎 Läser texten…', { id: 'ocr', force: true, ms: 4000 });
    if (r.error) return say('🔎 Kunde inte läsa texten: ' + r.error, { id: 'ocr', force: true, ms: 6000, mood: 'wait' });
    if (!r.text) return say('🔎 Hittade ingen text i det du markerade.', { id: 'ocr', force: true, ms: 5000, mood: 'wait' });
    const short = r.text.length > 120 ? r.text.slice(0, 119) + '…' : r.text;
    say(`📋 Kopierat: ${short.replace(/\n/g, ' ')}`, { id: 'ocr', force: true, ms: 12000, mood: 'happy', buttons: [['Översätt', () => explain(r.text, 'translate')], ['Fråga Claude', () => explain(r.text, 'simple')]] });
  });
  const explain = (t, style) => window.dispatchEvent(new CustomEvent('ci-explain', { detail: { t, style } }));

  // ---- färgväljare ----
  const hsl = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = Math.round(h * 60); if (h < 0) h += 360; }
    return `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`; };
  const copy = t => island.copyText ? island.copyText(t) : navigator.clipboard?.writeText(t);
  island.ocr.onColor(c => {
    const rgb = `rgb(${c.r}, ${c.g}, ${c.b})`;
    say(`🎨 ${c.hex} kopierad`, { id: 'color', force: true, ms: 12000, mood: 'happy', swatch: c.hex, buttons: [['RGB', () => copy(rgb)], ['HSL', () => copy(hsl(c))], ['Ny färg', () => island.ocr.color()]] });
  });

  // ---- låtigenkänning: spelar in 8 s av datorns ljud (bara nu), skickar till AudD ----
  let busy = false;
  async function recog() {
    if (busy) return; busy = true;
    say('🎵 Lyssnar… (8 sekunder)', { id: 'recog', force: true, ms: 9000 });
    let st = null;
    try {
      island.recog.arm();
      st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      st.getVideoTracks().forEach(t => t.stop());
      const a = st.getAudioTracks(); if (!a.length) throw new Error('fick inget ljud');
      const rec = new MediaRecorder(new MediaStream(a), { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 96000 }), parts = [];
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const done = new Promise(res => { rec.onstop = res; });
      rec.start(); await new Promise(r => setTimeout(r, 8000)); rec.stop(); await done;
      a.forEach(t => t.stop());
      say('🎵 Letar efter låten…', { id: 'recog', force: true, ms: 9000 });
      const r = await island.recog.send(new Uint8Array(await new Blob(parts).arrayBuffer()));
      if (r.error) say('🎵 ' + (r.limit ? 'Gratisgränsen för idag är nådd. Lägg in en egen AudD-nyckel under Inställningar → Musik.' : 'Gick inte: ' + r.error), { id: 'recog', force: true, ms: 8000, mood: 'wait' });
      else if (r.none) say('🎵 Kände inte igen låten. Prova när musiken hörs tydligare.', { id: 'recog', force: true, ms: 6000, mood: 'wait' });
      else say(`🎵 ${r.artist} – ${r.title}${r.year ? ' (' + r.year + ')' : ''}`, { id: 'recog', force: true, ms: 15000, mood: 'happy', buttons: [...(r.link ? [['Öppna', () => island.recog.open(r.link)]] : []), ['Kopiera', () => navigator.clipboard?.writeText(`${r.artist} – ${r.title}`)]] });
    } catch (e) { try { st?.getTracks().forEach(t => t.stop()); } catch {} say('🎵 Kunde inte lyssna: ' + (e.message || e), { id: 'recog', force: true, ms: 6000, mood: 'wait' }); }
    busy = false;
  }
  island.recog.onStart(recog);
  window.ISLAND_TOOLS = { recog, ocr: () => island.ocr.start(), color: () => island.ocr.color() };
})();
