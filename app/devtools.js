// Utvecklarverktyg i snabbsöket: json, base64, uuid, hash, unix-tid, url, färg. Tomt efter ordet = använder urklippet.
window.ISLAND_DEV = (() => {
  const TOOLS = [
    ['json', 'Formatera JSON (json min = komprimera)', 'json {"a":1}'],
    ['b64', 'Koda till base64', 'b64 hej'],
    ['b64d', 'Avkoda base64', 'b64d aGVq'],
    ['uuid', 'Ny UUID', 'uuid'],
    ['sha256', 'SHA-256 (även sha1, sha512, md5)', 'sha256 hej'],
    ['unix', 'Unix-tid ⇄ datum', 'unix 1700000000'],
    ['url', 'URL-koda (urld = avkoda)', 'url a b&c'],
    ['jwt', 'Läs en JWT (utan att verifiera)', 'jwt eyJ…'],
    ['färg', 'Färg: hex ⇄ rgb ⇄ hsl', 'färg #ff8800'],
  ];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64e = s => { const b = enc.encode(s); let x = ''; for (const c of b) x += String.fromCharCode(c); return btoa(x); };
  const b64d = s => { s = s.trim().replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, ''); s += '='.repeat((4 - s.length % 4) % 4); const r = atob(s); return dec.decode(Uint8Array.from(r, c => c.charCodeAt(0))); };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  // MD5 finns inte i webbläsarens krypto, så en liten egen (bara för kontrollsummor, inte säkerhet)
  function md5(str) {
    const b = enc.encode(str), n = ((b.length + 8 >> 6) + 1) * 16, w = new Uint32Array(n);
    for (let i = 0; i < b.length; i++) w[i >> 2] |= b[i] << (i % 4 * 8);
    w[b.length >> 2] |= 0x80 << (b.length % 4 * 8); w[n - 2] = b.length * 8;
    const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0), S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let o = 0; o < n; o += 16) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, gI; const r = i >> 4;
        if (r === 0) { F = (B & C) | (~B & D); gI = i; } else if (r === 1) { F = (D & B) | (~D & C); gI = (5 * i + 1) % 16; } else if (r === 2) { F = B ^ C ^ D; gI = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); gI = (7 * i) % 16; }
        F = (F + A + K[i] + w[o + gI]) >>> 0; A = D; D = C; C = B; const s = S[r * 4 + i % 4]; B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map(x => [0, 8, 16, 24].map(s => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  }
  const fmtDate = d => d.toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'medium' });
  const item = (t, value, s) => ({ k: 'dev', t, s: s || (String(value).includes('\n') ? `Enter kopierar (${String(value).split('\n').length} rader)` : 'Enter kopierar'), value: String(value) });
  function colorItems(v) {
    let r, g, b, m;
    if ((m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v))) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c); [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
    else if ((m = /^rgba?\(?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(v))) [r, g, b] = [m[1], m[2], m[3]].map(x => Math.min(255, +x));
    else return [{ k: 'dev', t: 'Skriv en färg: #ff8800 eller rgb(255, 136, 0)', s: 'Färg', value: '' }];
    const H = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = Math.round(h * 60); if (h < 0) h += 360; }
    return [item(H, H, 'Hex'), item(`rgb(${r}, ${g}, ${b})`, `rgb(${r}, ${g}, ${b})`, 'RGB'), item(`hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`, `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`, 'HSL')];
  }

  async function run(qRaw, clip) {
    const m = /^(json|b64d?|base64d?|uuid|guid|sha1|sha256|sha512|md5|unix|url|urld|jwt|färg|farg|color)(?:\s+(min))?(?:\s([\s\S]*))?$/i.exec(qRaw.trimStart());
    const raw = qRaw.trim();
    // bara siffror som ser ut som en tidsstämpel: visa datumet direkt
    if (!m) { if (/^\d{10}(\d{3})?$/.test(raw)) { const ms = raw.length === 13 ? +raw : +raw * 1000; return [item(fmtDate(new Date(ms)), fmtDate(new Date(ms)), 'Unix-tid som datum'), item(new Date(ms).toISOString(), new Date(ms).toISOString(), 'ISO 8601')]; }
      if (/^(dev|verktyg|utvecklar)/i.test(raw)) return TOOLS.map(([k, d, ex]) => ({ k: 'dev', t: d, s: ex, fill: k + ' ' }));
      return null; }
    const kw = m[1].toLowerCase(), min = Boolean(m[2]);
    let arg = (m[3] ?? '').trim(), fromClip = false;
    if (!arg && !['uuid', 'guid', 'unix'].includes(kw)) { arg = (await clip()).trim(); fromClip = true; }
    const src = fromClip && arg ? ' (från urklippet)' : '';
    if (!arg && !['uuid', 'guid', 'unix'].includes(kw)) return [{ k: 'dev', t: 'Skriv något efter ordet, eller kopiera texten först', s: TOOLS.find(t => kw.startsWith(t[0]))?.[1] || kw, value: '' }];
    try {
      if (kw === 'json') { const v = JSON.parse(arg), out = min ? JSON.stringify(v) : JSON.stringify(v, null, 2); return [item(out.split('\n')[0].slice(0, 80) + (out.includes('\n') ? ' …' : ''), out, (min ? 'Komprimerad' : 'Formaterad') + ' JSON' + src + ' · Enter kopierar')]; }
      if (kw === 'b64' || kw === 'base64') return [item(b64e(arg), b64e(arg), 'Base64' + src)];
      if (kw === 'b64d' || kw === 'base64d') { const v = b64d(arg); return [item(v.slice(0, 100), v, 'Avkodad base64' + src)]; }
      if (kw === 'uuid' || kw === 'guid') { const list = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]; return list.map(u => item(u, u, 'UUID v4')); }
      if (kw === 'md5') { const h = md5(arg); return [item(h, h, 'MD5' + src)]; }
      if (/^sha/.test(kw)) { const h = hex(await crypto.subtle.digest({ sha1: 'SHA-1', sha256: 'SHA-256', sha512: 'SHA-512' }[kw], enc.encode(arg))); return [item(h, h, kw.toUpperCase() + src)]; }
      if (kw === 'url') return [item(encodeURIComponent(arg), encodeURIComponent(arg), 'URL-kodad' + src)];
      if (kw === 'urld') { const v = decodeURIComponent(arg.replace(/\+/g, ' ')); return [item(v, v, 'URL-avkodad' + src)]; }
      if (kw === 'unix') {
        if (!arg) { const s = Math.floor(Date.now() / 1000); return [item(String(s), s, 'Unix-tid nu (sekunder)'), item(String(Date.now()), Date.now(), 'Unix-tid nu (millisekunder)')]; }
        if (/^\d{9,13}$/.test(arg)) { const ms = arg.length >= 13 ? +arg : +arg * 1000, d = new Date(ms); return [item(fmtDate(d), fmtDate(d), 'Datum (din tidszon)'), item(d.toISOString(), d.toISOString(), 'ISO 8601 (UTC)')]; }
        const d = new Date(arg.replace(' ', 'T')); if (isNaN(d)) throw new Error('förstår inte datumet, skriv t.ex. 2026-12-24 15:00');
        return [item(String(Math.floor(d / 1000)), Math.floor(d / 1000), 'Unix-tid (sekunder)'), item(String(+d), +d, 'Unix-tid (millisekunder)')];
      }
      if (kw === 'jwt') { const [h, p] = arg.split('.'); const out = JSON.stringify({ header: JSON.parse(b64d(h)), payload: JSON.parse(b64d(p)) }, null, 2); const pl = JSON.parse(b64d(p));
        return [item(out.split('\n').slice(0, 2).join(' ').slice(0, 80) + ' …', out, 'JWT, avkodad (inte verifierad)' + src), ...(pl.exp ? [item('Går ut ' + fmtDate(new Date(pl.exp * 1000)), fmtDate(new Date(pl.exp * 1000)), pl.exp * 1000 < Date.now() ? 'Redan utgången' : 'Utgångstid')] : [])]; }
      if (/^(färg|farg|color)$/.test(kw)) return colorItems(arg);
    } catch (e) { return [{ k: 'dev', t: 'Gick inte: ' + (e.message || e), s: kw, value: '' }]; }
    return null;
  }
  return { run, TOOLS };
})();
