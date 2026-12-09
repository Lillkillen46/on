// Telefonnotiser i ön: visas som en pratbubbla. Följer Stör ej (inga notiser när det är på).
(function () {
  if (!window.island?.phone) return;
  let last = '';
  island.phone.onNotify(n => {
    const key = n.pkg + '|' + n.title + '|' + n.text; if (key === last) return; last = key; // samma notis två gånger i rad (vanligt på Android)
    const head = n.app ? n.app + (n.title ? ' · ' + n.title : '') : n.title;
    const body = n.text ? (n.text.length > 140 ? n.text.slice(0, 139) + '…' : n.text) : '';
    say(`📱 ${head}${body ? ': ' + body : ''}`, { id: 'ph-' + n.at, force: true, ms: 8000, mood: 'happy' });
  });
})();
