// Glimt: ett eget litet husdjur i ön. Reagerar på Claude, musik, tiden på dygnet och klapp.
(() => {
  let state = 'idle', until = 0, lastActive = Date.now();
  // tillbehör (låses upp med nivåer och i julkalendern)
  const star = (cx, cy, r, ri) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; return (cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2); }).join(' ');
  const ACC = {
    partyhatt: '<path d="M14 13.5L22 .8 30 13.5z" fill="#4dabf7"/><path d="M16.5 9.5l4-2M19 5.5l3.5-1.5M25 9l-5 2.5M27.5 12l-9 1" stroke="#ffd43b" stroke-width="1.3"/><circle cx="22" cy="1.2" r="2" fill="#ff6b9d"/>',
    tomteluva: '<path d="M9.5 14Q11 6 21 4.6Q29 3.6 36 1.2Q32.6 7.6 34.5 14Z" fill="#e03131"/><rect x="8" y="12.4" width="28" height="4.4" rx="2.2" fill="#fff"/><circle cx="36" cy="1.6" r="2.6" fill="#fff"/>',
    krona: '<path d="M12.5 13.5V5.6l4.8 3.9L22 3.4l4.7 6.1 4.8-3.9v7.9z" fill="#ffd43b" stroke="#e8a800" stroke-width=".8" stroke-linejoin="round"/><circle cx="22" cy="10.6" r="1.3" fill="#e03131"/><circle cx="16.5" cy="11.3" r=".9" fill="#4dabf7"/><circle cx="27.5" cy="11.3" r=".9" fill="#4dabf7"/>',
    renhorn: '<path d="M15.5 11L12 3M13.2 6.2L9.2 5M12.5 4.4l2-2.6M28.5 11L32 3M30.8 6.2l4-1.2M31.5 4.4l-2-2.6" stroke="#8b5a2b" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="22" cy="25" r="1.9" fill="#ff2d2d"/>',
    luciakrona: '<path d="M10 12.5Q22 8.5 34 12.5" stroke="#2b8a3e" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="14" cy="11.6" r=".9" fill="#e03131"/><circle cx="30" cy="11.6" r=".9" fill="#e03131"/>' + [13.5, 19, 25, 30.5].map(x => `<rect x="${x - 1.1}" y="4.4" width="2.2" height="6.6" rx=".6" fill="#fff"/><ellipse class="pe-flame" cx="${x}" cy="3" rx="1.1" ry="1.8" fill="#ffc53d"/>`).join(''),
    horlurar: '<path d="M8.2 20Q8.2 7.5 22 7.5T35.8 20" stroke="#26262e" stroke-width="2.4" fill="none"/><rect x="4.6" y="16.5" width="5.6" height="9" rx="2.4" fill="#e0457b"/><rect x="33.8" y="16.5" width="5.6" height="9" rx="2.4" fill="#e0457b"/>',
    solglasogon: '<rect x="11.3" y="17.4" width="9.4" height="7.2" rx="2.6" fill="#111"/><rect x="23.3" y="17.4" width="9.4" height="7.2" rx="2.6" fill="#111"/><path d="M20.7 20.3h2.6M11.3 19.4l-3-1.4M32.7 19.4l3-1.4" stroke="#111" stroke-width="1.5"/><path d="M13.2 19.3l3-1.2M25.2 19.3l3-1.2" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>',
    stjarnglasogon: `<polygon points="${star(16, 21, 5.6, 2.8)}" fill="#ff6b9d" stroke="#c2255c" stroke-width=".7"/><polygon points="${star(28, 21, 5.6, 2.8)}" fill="#ff6b9d" stroke="#c2255c" stroke-width=".7"/><path d="M20.8 21h2.4" stroke="#c2255c" stroke-width="1.3"/>`,
    halsduk: '<path d="M9.2 28.6Q22 34 34.8 28.6l-.4 3.8Q22 37.6 9.8 32.4z" fill="#e03131"/><path d="M27.5 31.4l1.8 7 3.2-.9-1.6-6.8z" fill="#c92a2a"/><path d="M28.5 36.3l2.8-.8" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>',
    julsjal: '<path d="M9.2 28.6Q22 34 34.8 28.6l-.4 3.8Q22 37.6 9.8 32.4z" fill="#2b8a3e"/><path d="M14 30.8v4.4M19 31.9v4.4M24 32v4.4M29 31v4.4" stroke="#e03131" stroke-width="1.8"/><path d="M27.5 31.4l1.8 7 3.2-.9-1.6-6.8z" fill="#e03131"/>',
    rosett: '<path d="M22 31.5l-6-3.6v7.2zM22 31.5l6-3.6v7.2z" fill="#ff6b9d" stroke="#c2255c" stroke-width=".6" stroke-linejoin="round"/><circle cx="22" cy="31.5" r="1.8" fill="#c2255c"/>',
    julstjarna: `<polygon class="pe-star" points="${star(22, 3.6, 4.4, 1.9)}" fill="#ffd43b" stroke="#f08c00" stroke-width=".6" stroke-linejoin="round"/>`,
  };
  function svg(size, color, st, accIn) {
    const acc0 = accIn || window.ISLAND_PET?.acc || {}, acc = window.ISLAND_PET?.party && !accIn ? { ...acc0, head: 'partyhatt' } : acc0, A = k => ACC[acc[k]] || '';
    const ant = acc.top === 'julstjarna' ? `<line x1="22" y1="9" x2="22" y2="6" stroke="${color}" stroke-width="1.6"/>` : acc.head && acc.head !== 'horlurar' ? '' : `<line x1="22" y1="9" x2="22" y2="4" stroke="${color}" stroke-width="1.6"/><circle class="pe-ant" cx="22" cy="3.5" r="2.4" fill="#ffd84d"/>`;
    const eyes = st === 'sleep' ? '<path class="pe-closed" d="M13 22q3 2 6 0M25 22q3 2 6 0" stroke="#1b1b22" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
      : `<g class="pe-eyes"><ellipse cx="16" cy="21" rx="3.4" ry="${st === 'wait' ? 4.4 : 3.8}" fill="#fff"/><ellipse cx="28" cy="21" rx="3.4" ry="${st === 'wait' ? 4.4 : 3.8}" fill="#fff"/>
         <circle class="pe-pup" cx="16.6" cy="21.6" r="1.7" fill="#1b1b22"/><circle class="pe-pup" cx="28.6" cy="21.6" r="1.7" fill="#1b1b22"/></g>`;
    const mouth = st === 'happy' ? '<path d="M18 28q4 4 8 0" stroke="#1b1b22" stroke-width="1.8" fill="#1b1b22" stroke-linecap="round"/>'
      : st === 'wait' ? '<ellipse cx="22" cy="29" rx="2" ry="2.4" fill="#1b1b22"/>' : st === 'sleep' ? '<path d="M20 29h4" stroke="#1b1b22" stroke-width="1.6" stroke-linecap="round"/>'
      : '<path d="M19 28q3 2.2 6 0" stroke="#1b1b22" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    const extra = st === 'wait' ? '<text class="pe-bang" x="36" y="10" font-size="11" font-weight="900" fill="#ff5d73">!</text>'
      : st === 'sleep' ? '<text class="pe-z" x="34" y="11" font-size="8" font-weight="800" fill="#9ab">z</text>'
      : st === 'happy' ? '<g class="pe-spark"><path d="M5 8l1.5 3 3 1.5-3 1.5L5 17l-1.5-3L.5 12.5l3-1.5z" fill="#ffd43b"/><path d="M39 6l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#ffd43b"/></g>'
      : st === 'music' ? '<text class="pe-note" x="35" y="12" font-size="9" fill="#e0457b">♪</text>' : st === 'work' ? '<g class="pe-dots"><circle cx="35" cy="9" r="1.4" fill="#ffb547"/><circle cx="39" cy="9" r="1.4" fill="#ffb547"/></g>' : '';
    return `<svg class="pet st-${st}" viewBox="0 0 44 40" overflow="visible" width="${size}" height="${size * 40 / 44}" aria-label="Glimt">
      ${ant}
      <g class="pe-body"><path d="M7 25c0-9 6.5-16 15-16s15 7 15 16c0 7-6 11-15 11S7 32 7 25z" fill="${color}"/>
      <ellipse cx="22" cy="35" rx="11" ry="2" fill="rgba(0,0,0,.25)"/>${eyes}${mouth}<circle cx="11.5" cy="26" r="2.2" fill="rgba(255,120,150,.45)"/><circle cx="32.5" cy="26" r="2.2" fill="rgba(255,120,150,.45)"/>${A('neck')}${A('face')}${!acc.head || acc.head === 'horlurar' || acc.head === 'renhorn' ? A('top') : ''}${A('head')}</g>${acc.head && acc.head !== 'horlurar' ? `<g transform="translate(5 10)">${extra}</g>` : extra}</svg>`;
  }
  function compute(ctx) {
    const now = Date.now(), h = new Date().getHours();
    if (ctx.active) lastActive = now;
    if (now < until) return state;
    if (ctx.claude === 'waiting') return 'wait';
    if (ctx.claude === 'working') return 'work';
    if (ctx.music) return 'music';
    if (h >= 23 || h < 6 || now - lastActive > 20 * 60000) return 'sleep';
    return 'idle';
  }
  const MOOD = { idle: 'Glimt tittar runt', work: 'Glimt hjälper Claude att jobba', wait: 'Glimt säger: Claude behöver dig!', happy: 'Glimt firar!', music: 'Glimt dansar till musiken', sleep: 'Glimt sover… zzz' };
  window.ISLAND_PET = {
    buddy(kind, size) {
      const B = {
        katt: '<path d="M5.5 13L7.5 2.5 14 9zM26.5 13l-2-10.5L18 9z" fill="#f59f00"/><path d="M8 10.5l.9-5.2 3.4 3.6zM24 10.5l-.9-5.2-3.4 3.6z" fill="#ffc9a3"/><ellipse cx="16" cy="18.5" rx="11.5" ry="10" fill="#f59f00"/><path d="M11 9.5l1.5 3M16 8.6v3.4M21 9.5l-1.5 3" stroke="#d9480f" stroke-width="1.3" stroke-linecap="round"/><g class="bd-eye"><ellipse cx="11.6" cy="17.6" rx="1.7" ry="2.1" fill="#212529"/><ellipse cx="20.4" cy="17.6" rx="1.7" ry="2.1" fill="#212529"/></g><path d="M14.8 21h2.4L16 22.4z" fill="#ff8fab"/><path d="M16 22.4q-1.2 1.6-2.6.6M16 22.4q1.2 1.6 2.6.6" stroke="#212529" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M3 19.5l5.5.8M3.5 23l5-.7M29 19.5l-5.5.8M28.5 23l-5-.7" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/>',
        spoke: '<path d="M5.5 30.5V14.5a10.5 10.5 0 0 1 21 0v16l-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3z" fill="#f1f3f5" fill-opacity=".95"/><g class="bd-eye"><ellipse cx="12.3" cy="15" rx="2" ry="2.8" fill="#343a40"/><ellipse cx="19.7" cy="15" rx="2" ry="2.8" fill="#343a40"/></g><ellipse cx="16" cy="21" rx="2.2" ry="1.6" fill="#343a40"/><circle cx="9.6" cy="19" r="1.5" fill="#ffc9c9"/><circle cx="22.4" cy="19" r="1.5" fill="#ffc9c9"/>',
        pingvin: '<ellipse cx="16" cy="18" rx="11" ry="12.5" fill="#25262b"/><ellipse cx="16" cy="20.5" rx="7.5" ry="9" fill="#f8f9fa"/><g class="bd-eye"><circle cx="12.6" cy="13.5" r="1.6" fill="#25262b"/><circle cx="19.4" cy="13.5" r="1.6" fill="#25262b"/></g><path d="M13.8 16.2h4.4L16 19z" fill="#fd7e14"/><path d="M9 30.5h5M18 30.5h5" stroke="#fd7e14" stroke-width="2.4" stroke-linecap="round"/><path d="M7 22q9 5 18 0l-.3 2.4q-8.7 4.6-17.4 0z" fill="#e03131"/>',
      };
      return B[kind] ? `<svg class="buddy bd-${kind}" viewBox="0 0 32 32" width="${size}" height="${size}" overflow="visible">${B[kind]}</svg>` : '';
    },
    svg, compute, ACC, acc: {}, mood: s => MOOD[s] || '',
    celebrate(ms = 4000) { state = 'happy'; until = Date.now() + ms; },
    poke() { state = 'happy'; until = Date.now() + 1800; lastActive = Date.now(); },
    get state() { return state; }, set state(v) { state = v; },
  };
})();
