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
      AN.ctx = new AudioContext(); const src = AN.ctx.createMediaStreamSource(st); AN.an = AN.ctx.createAnalyser(); AN.an.fftSize = 256; AN.an.smoothingTimeConstant = .55; src.connect(AN.an); AN.st = st; AN.qs = 0; AN.quiet = 0;
      if (AN.ctx.state === 'suspended') AN.ctx.resume().catch(() => {});
      st.getAudioTracks()[0].addEventListener('ended', () => { stopOwn(); AN.fails++; });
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

  // en stil per låt: genren (från Apple/Deezer) först, sedan ord i titeln
  const STYLES = { xmas: 'Jul', club: 'Klubb', rock: 'Rock', hiphop: 'Hiphop', phonk: 'Mörk', classical: 'Klassiskt', chill: 'Chill', love: 'Kärlek', sad: 'Regn', summer: 'Sommar', pop: 'Pop', base: '' };
  function pickStyle(m) {
    const g = String(m.genre || '').toLowerCase(), txt = `${m.title} ${m.album} ${m.artist}`, kw = re => re.test(txt);
    if (/holiday|christmas|jul/.test(g) || isXmas(m)) return 'xmas';
    if (kw(/\b(phonk|halloween|horror|demon|drift|devil|hell|skräck)\b/i)) return 'phonk';
    if (/dance|electr|house|techno|trance|edm|hardstyle|dubstep|drum|bass|club|eurodance|garage|hardcore dance/.test(g)) return 'club';
    if (/rock|metal|punk|grunge|emo|hardcore/.test(g)) return 'rock';
    if (/hip.?hop|rap|trap|drill|grime/.test(g)) return 'hiphop';
    if (/classical|klassisk|soundtrack|film|score|instrumental|piano|orchestr|opera|games|anime|new age/.test(g)) return 'classical';
    if (/lo.?fi|jazz|ambient|acoustic|singer|folk|indie|chill|easy listening|blues/.test(g)) return kw(/\b(sad|cry|tears|alone|lonely|broken|rain|regn|ledsen|ensam)\b/i) ? 'sad' : 'chill';
    if (/r&b|rnb|soul|funk/.test(g)) return 'love';
    if (/reggae|latin|reggaeton|country|tropical|afro|dancehall|samba|salsa/.test(g)) return 'summer';
    if (kw(/\b(sad|cry|crying|tears|tårar|alone|ensam|lonely|ledsen|broken|rain|regn|goodbye|hejdå|miss you|sorry|förlåt|lost)\b/i)) return 'sad';
    if (kw(/\b(love|kärlek|heart|hjärta|baby|kiss|kyss|romance|älskar|darling|forever|för alltid)\b/i)) return 'love';
    if (isSummer(m)) return 'summer';
    if (/pop|schlager|k-pop|j-pop/.test(g)) return 'pop';
    if (isClub(m)) return 'club';
    if (kw(/\b(rock|metal|punk)\b/i)) return 'rock';
    if (kw(/\b(rap|hiphop|hip hop|gangsta|thug|drip)\b/i)) return 'hiphop';
    if (kw(/\b(piano|symphony|sonata|concerto|nocturne|theme|ost)\b/i)) return 'classical';
    if (kw(/\b(lofi|lo-fi|chill|relax|sleep|study)\b/i)) return 'chill';
    return g ? 'pop' : 'base';
  }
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
    const el = $('t-music'), st = pickStyle(m), xmas = st === 'xmas', summer = st === 'summer', club = st === 'club';
    el.classList.add('mfx'); el.classList.toggle('xmas', xmas); el.classList.toggle('summer', summer);
    const art = m.art ? `background-image:url(${artUrl(m.art)})` : '';
    const R = (a, b) => a + Math.random() * (b - a), N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    BG.className = ['st-' + st, xmas && 'xmas', summer && 'summer', club && 'club', LUM < .28 && 'dark'].filter(Boolean).join(' ');
    const extra = {
      // rock: glöd som stiger från botten
      rock: () => `<div class="mglow"></div><div class="mfire">${N(60, () => `<i style="left:${R(0, 100).toFixed(1)}%;--s:${R(2.5, 6).toFixed(1)}px;--d:${R(2.5, 5.5).toFixed(1)}s;--dl:-${R(0, 6).toFixed(1)}s;--x:${R(-40, 40).toFixed(0)}px"></i>`)}</div>`,
      // hiphop: tryckvågor från omslaget i takt med basen + guldglitter
      hiphop: () => `<div class="mring"><i></i><i></i><i></i></div><div class="mgold">${N(24, () => `<i style="left:${R(0, 100).toFixed(1)}%;top:${R(0, 90).toFixed(1)}%;--d:${R(1.2, 3.2).toFixed(1)}s;--dl:-${R(0, 3).toFixed(1)}s"></i>`)}</div>`,
      // pop: konfetti
      pop: () => `<div class="mconf">${N(44, i => `<i style="left:${R(-2, 100).toFixed(1)}%;--d:${R(4, 8).toFixed(1)}s;--dl:-${R(0, 8).toFixed(1)}s;--r:${R(360, 1080).toFixed(0)}deg;--c:${['var(--m1)', 'var(--m2)', '#fff', '#ffd54a', '#5ef0ff'][i % 5]};--w:${R(4, 8).toFixed(0)}px"></i>`)}</div>`,
      // kärlek: hjärtan som svävar uppåt
      love: () => `<div class="mheart">${N(22, i => `<i style="left:${R(2, 98).toFixed(1)}%;--s:${R(14, 30).toFixed(0)}px;--d:${R(6, 11).toFixed(1)}s;--dl:-${R(0, 11).toFixed(1)}s;--x:${R(-30, 30).toFixed(0)}px;--c:var(${i % 3 ? '--m1' : '--m2'})">♥</i>`)}</div>`,
      // regn: snedställda strimmor, lite gråare bakgrund
      sad: () => `<div class="mrain">${N(70, i => `<i class="z${i % 2}" style="left:${R(-10, 105).toFixed(1)}%;--d:${R(.55, 1.1).toFixed(2)}s;--dl:-${R(0, 1.2).toFixed(2)}s;--h:${R(14, 34).toFixed(0)}px"></i>`)}</div>`,
      // chill: mjuka vågor längst ner
      chill: () => `<div class="mwave"><i></i><i></i><i></i></div>`,
      // klassiskt: ljusstrålar uppifrån och gyllene damm
      classical: () => `<div class="mrays"></div><div class="mdust">${N(40, () => `<i style="left:${R(0, 100).toFixed(1)}%;top:${R(0, 100).toFixed(1)}%;--s:${R(1.5, 3.5).toFixed(1)}px;--d:${R(8, 16).toFixed(1)}s;--dl:-${R(0, 16).toFixed(1)}s;--x:${R(-60, 60).toFixed(0)}px;--y:${R(-50, 20).toFixed(0)}px"></i>`)}</div>`,
      // mörkt (phonk): dimma och röda blixtar
      phonk: () => `<div class="mfog"><i></i><i></i></div>`,
    }[st]?.() || '';
    // snö i tre lager (långt bort: små, suddiga och långsamma; nära: större och snabbare), som svajar i sidled
    const snow = xmas ? Array.from({ length: 70 }, (_, i) => { const z = i % 3, s = [.35, .6, 1][z] * R(.7, 1.3);
      return `<i class="z${z}" style="left:${R(-5, 100).toFixed(1)}%;--s:${s.toFixed(2)};--d:${(R(7, 11) * [1.8, 1.25, .85][z]).toFixed(1)}s;--dl:-${R(0, 14).toFixed(1)}s;--sw:${R(8, 26).toFixed(0)}px;--sd:${R(2.5, 5).toFixed(1)}s"><b></b></i>`; }).join('') : '';
    const bokeh = Array.from({ length: 16 }, (_, i) => `<i style="left:${R(0, 100).toFixed(1)}%;--s:${R(10, 46).toFixed(0)}px;--d:${R(9, 20).toFixed(1)}s;--dl:-${R(0, 20).toFixed(1)}s;--c:var(${i % 2 ? '--m1' : '--m2'});--o:${R(.15, .45).toFixed(2)}"></i>`).join('');
    const stars = Array.from({ length: 30 }, () => `<i style="left:${R(0, 100).toFixed(1)}%;top:${R(0, 85).toFixed(1)}%;--d:${R(1.5, 4).toFixed(1)}s;--dl:-${R(0, 4).toFixed(1)}s;--s:${R(1, 2.6).toFixed(1)}px"></i>`).join('');
    BG.innerHTML = `${m.art ? `<div class="mbgi" style="${art}"></div>` : ''}<div class="mbgg"></div><div class="mflash"></div>
      ${club ? '<div class="mlaser"><i></i><i></i><i></i><i></i></div>' : ''}<div class="mstars">${stars}</div><div class="mbok">${bokeh}</div>
      ${extra}<canvas class="mviz"></canvas>${xmas ? `<div class="msnow">${snow}</div>` : ''}${summer ? '<div class="msun"></div>' : ''}`;
    VZ = BG.querySelector('.mviz');
    el.innerHTML = `<div class="mbg"></div>
      <div class="art enter" style="${art}">${m.art ? '<i class="shine"></i>' : ic('music')}</div>
      <div class="mus"><div class="ttw"><div class="tt" data-copysong title="Klicka för att kopiera artist och låt">${esc(m.title || 'Okänd låt')}</div></div>
        <div class="ar ell">${esc(m.artist || '')}${m.album && m.album !== m.title ? ` <span class="muted">· ${esc(m.album)}</span>` : ''}</div>
        ${P.lyrics ? '<div class="lyr ell dim"></div>' : ''}
        <div class="prog"><span class="pt0">0:00</span><div class="bar"><i></i><b class="knob"></b></div><span class="pt1"></span></div>
        <div class="ctl"><button data-mc="prev" title="Föregående">${SVG.prev}</button><button class="pp" data-mc="toggle" title="Spela/pausa"></button><button data-mc="next" title="Nästa">${SVG.next}</button>
          <span class="meq"><i></i><i></i><i></i><i></i></span>${STYLES[st] ? `<span class="mgen" title="${esc(m.genre ? 'Genre: ' + m.genre : 'Stil utifrån låtnamnet')}">${STYLES[st]}</span>` : ''}<span class="muted mono" style="font-size:11px">${esc((m.app || '').split('!').pop().split('.')[0])}</span></div></div>`;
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
  function viz(v, lvl) {
    if (!VZ || P.musicViz === false) return; const W = VZ.clientWidth, H = VZ.clientHeight; if (!W || !H) return;
    if (VZ.width !== W) VZ.width = W; if (VZ.height !== H) VZ.height = H;
    const g = VZ.getContext('2d'), N = 48, bw = W / N; g.clearRect(0, 0, W, H);
    const data = lvl == null && FQ && analyser() ? FQ : null;
    const gr = g.createLinearGradient(0, H, 0, 0), cs = getComputedStyle(BG); gr.addColorStop(0, cs.getPropertyValue('--m2').trim() || '#5b3fd6'); gr.addColorStop(1, cs.getPropertyValue('--m1').trim() || '#e0457b');
    g.fillStyle = gr; const t = performance.now() / 1000;
    for (let i = 0; i < N; i++) {
      // spegla så att basen ligger i mitten (snyggare i en bred ö)
      const k = Math.abs(i - (N - 1) / 2) / (N / 2); let a;
      if (data) { const bin = Math.min(data.length - 1, Math.floor(Math.pow(k, 1.6) * data.length * .7) + 1); a = data[bin] / 255; }
      else if (lvl != null) a = Math.min(1, lvl * 1.25 * (1 - k * .55) * (.6 + .4 * Math.abs(Math.sin(t * 5.1 + i * 1.7) * Math.cos(t * 2.3 - i * .9))) + v * (1 - k) * .35);
      else a = (.25 + .2 * Math.sin(t * 2.2 + i * .55) + .15 * Math.sin(t * 3.7 - i * .3)) * (1 - k * .5) * (.6 + v);
      const h = Math.max(2, a * H * .9); g.globalAlpha = .55; g.beginPath(); g.roundRect ? g.roundRect(i * bw + bw * .2, H - h, bw * .6, h, 2) : g.rect(i * bw + bw * .2, H - h, bw * .6, h); g.fill();
    }
  }
  // musikappens egen ljudnivå (från Windows mätare för just den appen, på den enhet den spelar på).
  // Följer både musiken och hur högt du har, oavsett om appen spelar på standardenheten eller inte (t.ex. Sonar Media).
  const MT = { v: -1, at: 0, slow: 0, fast: 0, pv: 0, prev: 0, name: null };
  island.meter?.on(v => { MT.v = v; MT.at = performance.now(); });
  const meterName = m => String(m?.app || '').split('!').pop().replace(/\.exe$/i, '').trim();
  const meterOk = () => MT.v >= 0 && performance.now() - MT.at < 600;
  function meterSet(n) { if (MT.name === n) return; MT.name = n; MT.v = -1; island.meter?.watch(n); }
  function beatLoop(t) {
    raf = 0; const el = $('t-music');
    if (!el || tab !== 'music' || small || !music?.playing || !on() || document.hidden) { el?.style.setProperty('--beat', '0'); BG.style.setProperty('--beat', '0');
      if (AN.an && !AN.stopT) AN.stopT = setTimeout(() => { stopOwn(); AN.stopT = 0; }, 8000); meterSet(''); return; }
    clearTimeout(AN.stopT); AN.stopT = 0;
    meterSet(meterName(music));
    if (!analyser() && !meterOk()) ownAnalyser();
    if (t - lastBeatT > 33) { lastBeatT = t; const an = analyser(); let v;
      if (meterOk()) {
        // nivån direkt från musikappen: takt = topp jämfört med sitt eget snitt, staplarna följer volymen (ingen nivåanpassning)
        const l = Math.min(1, MT.v); MT.slow = MT.slow * .96 + l * .04; MT.fast = Math.max(l, MT.fast * .82);
        const hit = l > MT.slow * 1.18 + .015 ? Math.min(1, (l - MT.slow) * 4) : 0; MT.pv = Math.max(MT.pv * .84, hit, l * .3); v = MT.pv;
        const tr = Math.min(1, Math.abs(l - MT.prev) * 5); MT.prev = l;
        const bands = [MT.slow * 1.5 + hit * .4, MT.fast, l * (.75 + .25 * Math.sin(t / 95)), tr * .8 + l * .25];
        const eq = el.querySelector('.meq'); if (eq) { eq.classList.add('live'); eq.querySelectorAll('i').forEach((b, i) => { b.style.height = Math.max(12, Math.min(100, bands[i] * 115)) + '%'; }); }
        v = Math.max(0, Math.min(1, v)); const s = v.toFixed(3); el.style.setProperty('--beat', s); BG.style.setProperty('--beat', s); viz(v, l); raf = requestAnimationFrame(beatLoop); return;
      }
      if (an?.context?.state === 'suspended') an.context.resume().catch(() => {});
      let silent = true;
      if (an) { if (!FQ || FQ.length !== an.frequencyBinCount) FQ = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(FQ);
        for (let i = 1; i < 40; i++) if (FQ[i] > 10) { silent = false; break; }
        // tyst ström (fångsten gav inget ljud): räkna tiden, ge upp den egna analysen efter 5 s och prova igen senare
        if (!silent) AN.qs = 0; else if (!AN.qs) AN.qs = t;
        AN.quiet = AN.qs ? t - AN.qs : 0;
        if (AN.quiet > 5000 && an === AN.an) { stopOwn(); AN.fails++; AN.qs = 0; AN.quiet = 0; }
      }
      if (an && AN.quiet < 1200) {
        // takt: bas jämfört med sitt eget snitt (samma idé som Musikpulsen)
        let bass = 0; for (let i = 1; i <= 4; i++) bass += FQ[i]; bass /= 4; AN.avg = AN.avg ? AN.avg * .96 + bass * .04 : bass;
        const hit = bass > AN.avg * 1.12 + 6 ? Math.min(1, (bass - AN.avg) / 60) : 0; AN.pv = Math.max((AN.pv || 0) * .85, hit, bass / 255 * .25); v = PL?.an ? Math.max(PL.pv || 0, AN.pv) : AN.pv;
        // lilla equalizern: fyra band (bas, låg-mellan, mellan, diskant)
        const bands = [[1, 3], [4, 10], [11, 28], [29, 70]].map(([a, b]) => { let s = 0; for (let i = a; i <= b && i < FQ.length; i++) s += FQ[i]; return s / (b - a + 1) / 255; });
        AN.pk = Math.max((AN.pk || .3) * .992, ...bands, .08); // följer ljudnivån så att även tyst musik syns
        const eq = el.querySelector('.meq'); if (eq) { eq.classList.add('live'); eq.querySelectorAll('i').forEach((b, i) => { b.style.height = Math.max(14, Math.min(100, bands[i] / AN.pk * 100)) + '%'; }); }
      } else { v = (.5 + .5 * Math.sin(t / 420)) * .35; const eq = el.querySelector('.meq.live'); if (eq) { eq.classList.remove('live'); eq.querySelectorAll('i').forEach(b => b.style.height = ''); } }
      v = Math.max(0, Math.min(1, v)); const s = v.toFixed(3); el.style.setProperty('--beat', s); BG.style.setProperty('--beat', s); viz(v); }
    raf = requestAnimationFrame(beatLoop);
  }
  drawMusic = function () {
    const el = $('t-music');
    if (!on() || !music) { if (el) { el.classList.remove('mfx', 'xmas', 'summer', 'playing'); } showBg(false); built = ''; return old.apply(this, arguments); }
    showBg(true);
    colors(music);
    const key = [music.title, music.artist, music.album, music.art ? music.art.length : 0, P.lyrics ? 1 : 0, music.genre || ''].join('|');
    if (key !== built || !el.querySelector('.mbg')) { built = key; build(music); }
    update(music);
    if (!raf) raf = requestAnimationFrame(beatLoop);
  };
  island.onPrefs?.(() => { built = ''; });
  // bakgrunden bara när musikfliken är öppen
  const _draw = draw; draw = function () { _draw.apply(this, arguments); if (tab !== 'music' || small || !music || !on()) showBg(false); };
})();
