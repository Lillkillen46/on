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
  window.ISLAND_TOOLS = { recog, ocr: () => island.ocr.start() };
})();
