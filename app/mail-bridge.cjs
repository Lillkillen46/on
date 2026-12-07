// Räknar olästa mail via Proton Mail Bridge (körs lokalt på din dator). Endast 127.0.0.1, endast räkning: inga mail läses.
const net = require('node:net'), tls = require('node:tls');
const q = s => '"' + String(s).replace(/[\\"]/g, c => '\\' + c) + '"';
function unread({ port = 1143, user, pass, timeout = 10000 }) {
  return new Promise((resolve) => {
    let sock = net.connect({ host: '127.0.0.1', port }), buf = '', step = 0, out = null, done = false;
    const end = r => { if (done) return; done = true; clearTimeout(timer); try { sock.write('a9 LOGOUT\r\n'); } catch {} try { sock.destroy(); } catch {} resolve(r); };
    const timer = setTimeout(() => end({ ok: false, error: 'timeout' }), timeout);
    const send = l => sock.write(l + '\r\n');
    const onLine = line => {
      if (step === 0 && line.startsWith('* OK')) { step = 1; return send('a1 STARTTLS'); }
      if (step === 1 && line.startsWith('a1 ')) {
        if (!line.startsWith('a1 OK')) return end({ ok: false, error: 'starttls' });
        step = 2; sock.removeAllListeners('data');
        // Bridge har ett eget certifikat; vi pratar bara med 127.0.0.1 så det godtas här.
        sock = tls.connect({ socket: sock, rejectUnauthorized: false }, () => send(`a2 LOGIN ${q(user)} ${q(pass)}`));
        sock.on('data', onData); sock.on('error', () => end({ ok: false, error: 'tls' })); return;
      }
      if (step === 2 && line.startsWith('a2 ')) { if (!line.startsWith('a2 OK')) return end({ ok: false, error: 'login' }); step = 3; return send('a3 STATUS INBOX (UNSEEN MESSAGES)'); }
      if (step === 3 && line.startsWith('* STATUS')) { const u = /UNSEEN (\d+)/.exec(line), m = /MESSAGES (\d+)/.exec(line); out = { unread: u ? +u[1] : 0, total: m ? +m[1] : 0 }; return; }
      if (step === 3 && line.startsWith('a3 ')) return end(out ? { ok: true, ...out } : { ok: false, error: 'status' });
    };
    const onData = d => { buf += d.toString('utf8'); let i; while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); onLine(l); } };
    sock.on('data', onData);
    sock.on('error', e => end({ ok: false, error: e.code === 'ECONNREFUSED' ? 'bridge-off' : 'net' }));
  });
}
module.exports = { unread, q };
