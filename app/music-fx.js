// Premiumvy för musik: suddigt omslag i bakgrunden, färger från omslaget, omslaget "andas" i takt,
// mjuk övergång vid låtbyte, glödande förloppsmätare, equalizer och snö i jullåtar.
// Byggs bara om när låten byts; varje sekund uppdateras bara tid, mätare och knapp (då hackar inga effekter).
(function () {
  const old = drawMusic;
  let built = '', colKey = '', M1 = '', M2 = '', raf = 0, lastBeatT = 0;
  const on = () => P.musicFx !== false && !document.body.classList.contains('lite');
  // bakgrunden ligger i hela ön (bakom allt innehåll), inte bara i fliken, så att inga kanter syns
  const BG = document.createElement('div'); BG.id = 'mfxbg'; document.querySelector('.island').prepend(BG);
  const showBg = v => document.body.classList.toggle('mfxon', v);
  const isXmas = m => /\b(jul|juletid|julen|tomte|christmas|xmas|santa|jingle|snow|snö|rudolph|mistletoe|silent night|stilla natt|nu tändas|hosianna|staffan|let it snow|last christmas|feliz navidad)\b/i.test(`${m.title} ${m.album}`);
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
      M1 = rgb(a); M2 = rgb(b); apply();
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
    BG.className = (xmas ? 'xmas' : '') + (summer ? ' summer' : '');
    BG.innerHTML = `${m.art ? `<div class="mbgi" style="${art}"></div>` : ''}<div class="mbgg"></div>${xmas ? `<div class="msnow">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${6 + (i * 7) % 7}s;--dl:-${(i * 1.3) % 7}s;--s:${.5 + (i % 4) * .25}"></i>`).join('')}</div>` : ''}${summer ? '<div class="msun"></div>' : ''}`;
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
  function beatLoop(t) {
    raf = 0; const el = $('t-music');
    if (!el || tab !== 'music' || small || !music?.playing || !on() || document.hidden) { el?.style.setProperty('--beat', '0'); return; }
    if (t - lastBeatT > 50) { lastBeatT = t; const v = typeof PL === 'object' && PL?.an ? Math.max(0, Math.min(1, PL.pv || 0)) : (.5 + .5 * Math.sin(t / 420)) * .35; el.style.setProperty('--beat', v.toFixed(3)); }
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
