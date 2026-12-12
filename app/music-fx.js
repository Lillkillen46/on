// Premiumvy för musik: suddigt omslag i bakgrunden, färger från omslaget, omslaget "andas" i takt,
// mjuk övergång vid låtbyte, glödande förloppsmätare, equalizer och snö i jullåtar.
// Byggs bara om när låten byts; varje sekund uppdateras bara tid, mätare och knapp (då hackar inga effekter).
(function () {
  const old = drawMusic;
  // egen ljudanalys (datorns ljud analyseras bara här i ön, inget spelas in eller sparas) om Musikpuls inte redan kör en
  const AN = { an: null, ctx: null, st: null, busy: false, fails: 0, stopT: 0 };
  async function ownAnalyser() {
    if (AN.an || AN.busy || AN.fails > 2) return; AN.busy = true;
    try { const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }); st.getVideoTracks().forEach(t => t.stop());
      if (!st.getAudioTracks().length) throw new Error('inget ljud');
      AN.ctx = new AudioContext(); const src = AN.ctx.createMediaStreamSource(st); AN.an = AN.ctx.createAnalyser(); AN.an.fftSize = 256; AN.an.smoothingTimeConstant = .55; src.connect(AN.an); AN.st = st;
    } catch { AN.fails++; } AN.busy = false;
  }
  function stopOwn() { try { AN.st?.getTracks().forEach(t => t.stop()); AN.ctx?.close(); } catch {} AN.an = AN.ctx = AN.st = null; }
  const analyser = () => (typeof PL === 'object' && PL?.an) || AN.an;
  let built = '', colKey = '', M1 = '', M2 = '', LUM = .5, raf = 0, lastBeatT = 0, VZ = null, FQ = null;
  const on = () => P.musicFx !== false && !document.body.classList.contains('lite');
  // bakgrunden ligger i hela ön (bakom allt innehåll), inte bara i fliken, så att inga kanter syns
  const BG = document.createElement('div'); BG.id = 'mfxbg'; document.querySelector('.island').prepend(BG);
  const showBg = v => document.body.classList.toggle('mfxon', v);
  const isXmas = m => /\b(jul|juletid|julen|tomte|christmas|xmas|santa|jingle|snow|snö|rudolph|mistletoe|silent night|stilla natt|nu tändas|hosianna|staffan|let it snow|last christmas|feliz navidad)\b/i.test(`${m.title} ${m.album}`);
  const isClub = m => /\b(club|party|rave|dance|disco|techno|house|edm|bass|drop|remix|bizarre|night|natt|neon|festival|banger|phonk|trap|hardstyle|dj)\b/i.test(`${m.title} ${m.album} ${m.artist}`);
  const isSummer = m => /\b(sommar|summer|sol|sun|beach|strand|tropical|ibiza|midsommar)\b/i.test(`${m.title} ${m.album}`);

  // två tydliga färger ur omslaget (hue-hinkar viktade på mättnad och ljusstyrka)
  function colors(m) {
    const key = m?.art ? m.title + '|' + m.artist + '|' + m.art.length : ''; if (key === colKey) return; colKey = key; M1 = M2 = '';
    if (!key) return apply();
    const img = new Image(); img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data, B = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dl = mx - mn; if (mx < .12) continue;
        let h = 0; if (dl) h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h = (h * 60 + 360) % 360;
        const w = (dl + .04) * (mx + .2), k = B[Math.floor(h / 30) % 12]; k.w += w; k.r += d[i] * w; k.g += d[i + 1] * w; k.b += d[i + 2] * w;
      }
      const top = B.map((k, i) => ({ ...k, i })).filter(k => k.w > 0).sort((a, b) => b.w - a.w);
      const rgb = k => k ? `rgb(${Math.round(k.r / k.w)},${Math.round(k.g / k.w)},${Math.round(k.b / k.w)})` : '';
      const a = top[0], b = top.find(k => Math.min(Math.abs(k.i - a.i), 12 - Math.abs(k.i - a.i)) >= 2) || top[1] || a;
      M1 = rgb(a); M2 = rgb(b);
      let L = 0, n = 0; for (let i = 0; i < d.length; i += 4) { L += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; n++; } LUM = L / n;
      BG.classList.toggle('dark', LUM < .28); apply();
    };
    img.src = artUrl(m.art);
  }
  const vivid2 = c => (typeof vivid === 'function' ? vivid(c) : c) || c;
  function apply() {
    const el = $('t-music'); if (!el) return;
    const a = M1 ? vivid2(M1) : '#e0457b', b = M2 ? vivid2(M2) : '#5b3fd6';
    for (const x of [el, BG]) { x.style.setProperty('--m1', a); x.style.setProperty('--m2', b); }
  }

  function build(m) {
    const el = $('t-music'), xmas = isXmas(m), summer = !xmas && isSummer(m);
    el.classList.add('mfx'); el.classList.toggle('xmas', xmas); el.classList.toggle('summer', summer);
    const art = m.art ? `background-image:url(${artUrl(m.art)})` : '';
    const club = !xmas && isClub(m), R = (a, b) => a + Math.random() * (b - a);
    BG.className = [xmas && 'xmas', summer && 'summer', club && 'club', LUM < .28 && 'dark'].filter(Boolean).join(' ');
    // snö i tre lager (långt bort: små, suddiga och långsamma; nära: större och snabbare), som svajar i sidled
    const snow = xmas ? Array.from({ length: 70 }, (_, i) => { const z = i % 3, s = [.35, .6, 1][z] * R(.7, 1.3);
      return `<i class="z${z}" style="left:${R(-5, 100).toFixed(1)}%;--s:${s.toFixed(2)};--d:${(R(7, 11) * [1.8, 1.25, .85][z]).toFixed(1)}s;--dl:-${R(0, 14).toFixed(1)}s;--sw:${R(8, 26).toFixed(0)}px;--sd:${R(2.5, 5).toFixed(1)}s"><b></b></i>`; }).join('') : '';
    const bokeh = Array.from({ length: 16 }, (_, i) => `<i style="left:${R(0, 100).toFixed(1)}%;--s:${R(10, 46).toFixed(0)}px;--d:${R(9, 20).toFixed(1)}s;--dl:-${R(0, 20).toFixed(1)}s;--c:var(${i % 2 ? '--m1' : '--m2'});--o:${R(.15, .45).toFixed(2)}"></i>`).join('');
    const stars = Array.from({ length: 30 }, () => `<i style="left:${R(0, 100).toFixed(1)}%;top:${R(0, 85).toFixed(1)}%;--d:${R(1.5, 4).toFixed(1)}s;--dl:-${R(0, 4).toFixed(1)}s;--s:${R(1, 2.6).toFixed(1)}px"></i>`).join('');
    BG.innerHTML = `${m.art ? `<div class="mbgi" style="${art}"></div>` : ''}<div class="mbgg"></div><div class="mflash"></div>
      ${club ? '<div class="mlaser"><i></i><i></i><i></i><i></i></div>' : ''}<div class="mstars">${stars}</div><div class="mbok">${bokeh}</div>
      <canvas class="mviz"></canvas>${xmas ? `<div class="msnow">${snow}</div>` : ''}${summer ? '<div class="msun"></div>' : ''}`;
    VZ = BG.querySelector('.mviz');
    el.innerHTML = `<div class="mbg"></div>
      <div class="art enter" style="${art}">${m.art ? '<i class="shine"></i>' : ic('music')}</div>
      <div class="mus"><div class="ttw"><div class="tt" data-copysong title="Klicka för att kopiera artist och låt">${esc(m.title || 'Okänd låt')}</div></div>
        <div class="ar ell">${esc(m.artist || '')}${m.album && m.album !== m.title ? ` <span class="muted">· ${esc(m.album)}</span>` : ''}</div>
        ${P.lyrics ? '<div class="lyr ell dim"></div>' : ''}
        <div class="prog"><span class="pt0">0:00</span><div class="bar"><i></i><b class="knob"></b></div><span class="pt1"></span></div>
        <div class="ctl"><button data-mc="prev" title="Föregående">${SVG.prev}</button><button class="pp" data-mc="toggle" title="Spela/pausa"></button><button data-mc="next" title="Nästa">${SVG.next}</button>
          <span class="meq"><i></i><i></i><i></i><i></i></span><span class="muted mono" style="font-size:11px">${esc((m.app || '').split('!').pop().split('.')[0])}</span></div></div>`;
    apply(); setTimeout(() => el.querySelector('.art')?.classList.remove('enter'), 700);
    // lång titel: rulla långsamt fram och tillbaka
    requestAnimationFrame(() => { const w = el.querySelector('.ttw'), t = el.querySelector('.tt'); if (w && t && t.scrollWidth > w.clientWidth + 4) { t.style.setProperty('--mq', `-${t.scrollWidth - w.clientWidth + 8}px`); t.classList.add('mq'); } });
  }
  function update(m) {
    const el = $('t-music'), pos = musicPos(), dur = m.dur || 0;
    el.classList.toggle('playing', !!m.playing); BG.classList.toggle('playing', !!m.playing);
    const pr = el.querySelector('.prog'); if (pr) { pr.style.visibility = dur ? '' : 'hidden'; const pc = dur ? Math.min(100, pos / dur * 100) : 0; pr.querySelector('.bar i').style.width = pc + '%'; pr.querySelector('.knob').style.left = pc + '%'; pr.querySelector('.pt0').textContent = fmtT(pos); pr.querySelector('.pt1').textContent = '-' + fmtT(Math.max(0, dur - pos)); }
    const pp = el.querySelector('.pp'), want = m.playing ? 'pause' : 'play'; if (pp && pp.dataset.s !== want) { pp.dataset.s = want; pp.innerHTML = m.playing ? SVG.pause : SVG.play; }
    const ly = el.querySelector('.lyr'); if (ly) { const l = lyricLine(); const txt = l || (LYR.loading ? 'Hämtar låttext…' : LYR.none ? 'Ingen låttext hittades' : ''); if (ly.textContent !== txt) { ly.textContent = txt; ly.classList.toggle('dim', !l); ly.classList.remove('lin'); void ly.offsetWidth; if (l) ly.classList.add('lin'); } }
  }
  // takten från musikpulsen (om den är på) får omslaget och equalizern att röra sig
  function viz(v) {
    if (!VZ || P.musicViz === false) return; const W = VZ.clientWidth, H = VZ.clientHeight; if (!W || !H) return;
    if (VZ.width !== W) VZ.width = W; if (VZ.height !== H) VZ.height = H;
    const g = VZ.getContext('2d'), N = 48, bw = W / N; g.clearRect(0, 0, W, H);
    const data = FQ && analyser() ? FQ : null;
    const gr = g.createLinearGradient(0, H, 0, 0), cs = getComputedStyle(BG); gr.addColorStop(0, cs.getPropertyValue('--m2').trim() || '#5b3fd6'); gr.addColorStop(1, cs.getPropertyValue('--m1').trim() || '#e0457b');
    g.fillStyle = gr; const t = performance.now() / 1000;
    for (let i = 0; i < N; i++) {
      // spegla så att basen ligger i mitten (snyggare i en bred ö)
      const k = Math.abs(i - (N - 1) / 2) / (N / 2); let a;
      if (data) { const bin = Math.min(data.length - 1, Math.floor(Math.pow(k, 1.6) * data.length * .7) + 1); a = data[bin] / 255; }
      else a = (.25 + .2 * Math.sin(t * 2.2 + i * .55) + .15 * Math.sin(t * 3.7 - i * .3)) * (1 - k * .5) * (.6 + v);
      const h = Math.max(2, a * H * .9); g.globalAlpha = .55; g.beginPath(); g.roundRect ? g.roundRect(i * bw + bw * .2, H - h, bw * .6, h, 2) : g.rect(i * bw + bw * .2, H - h, bw * .6, h); g.fill();
    }
  }
  function beatLoop(t) {
    raf = 0; const el = $('t-music');
    if (!el || tab !== 'music' || small || !music?.playing || !on() || document.hidden) { el?.style.setProperty('--beat', '0'); BG.style.setProperty('--beat', '0');
      if (AN.an && !AN.stopT) AN.stopT = setTimeout(() => { stopOwn(); AN.stopT = 0; }, 8000); return; }
    clearTimeout(AN.stopT); AN.stopT = 0;
    if (!analyser()) ownAnalyser();
    if (t - lastBeatT > 33) { lastBeatT = t; const an = analyser(); let v;
      if (an) { if (!FQ || FQ.length !== an.frequencyBinCount) FQ = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(FQ);
        // takt: bas jämfört med sitt eget snitt (samma idé som Musikpulsen)
        let bass = 0; for (let i = 1; i <= 4; i++) bass += FQ[i]; bass /= 4; AN.avg = AN.avg ? AN.avg * .96 + bass * .04 : bass;
        const hit = bass > AN.avg * 1.12 + 6 ? Math.min(1, (bass - AN.avg) / 60) : 0; AN.pv = Math.max((AN.pv || 0) * .85, hit, bass / 255 * .25); v = PL?.an ? Math.max(PL.pv || 0, AN.pv) : AN.pv;
        // lilla equalizern: fyra band (bas, låg-mellan, mellan, diskant)
        const bands = [[1, 3], [4, 10], [11, 28], [29, 70]].map(([a, b]) => { let s = 0; for (let i = a; i <= b && i < FQ.length; i++) s += FQ[i]; return s / (b - a + 1) / 255; });
        const eq = el.querySelector('.meq'); if (eq) { eq.classList.add('live'); eq.querySelectorAll('i').forEach((b, i) => { b.style.height = Math.max(12, Math.min(100, bands[i] * 130)) + '%'; }); }
      } else { v = (.5 + .5 * Math.sin(t / 420)) * .35; el.querySelector('.meq')?.classList.remove('live'); }
      v = Math.max(0, Math.min(1, v)); const s = v.toFixed(3); el.style.setProperty('--beat', s); BG.style.setProperty('--beat', s); viz(v); }
    raf = requestAnimationFrame(beatLoop);
  }
  drawMusic = function () {
    const el = $('t-music');
    if (!on() || !music) { if (el) { el.classList.remove('mfx', 'xmas', 'summer', 'playing'); } showBg(false); built = ''; return old.apply(this, arguments); }
    showBg(true);
    colors(music);
    const key = [music.title, music.artist, music.album, music.art ? music.art.length : 0, P.lyrics ? 1 : 0].join('|');
    if (key !== built || !el.querySelector('.mbg')) { built = key; build(music); }
    update(music);
    if (!raf) raf = requestAnimationFrame(beatLoop);
  };
  island.onPrefs?.(() => { built = ''; });
  // bakgrunden bara när musikfliken är öppen
  const _draw = draw; draw = function () { _draw.apply(this, arguments); if (tab !== 'music' || small || !music || !on()) showBg(false); };
})();
