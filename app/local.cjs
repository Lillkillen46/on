// Lokal AI: pratar med LM Studio (eller Ollama) via deras OpenAI-kompatibla server på din dator.
// Inget skickas till internet. Standardadress: LM Studio http://127.0.0.1:1234 (Ollama: http://127.0.0.1:11434).
'use strict';
const base = u => String(u || 'http://127.0.0.1:1234').trim().replace(/\/+$/, '').replace(/\/v1$/, '');

async function models(url) {
  const r = await fetch(base(url) + '/v1/models', { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error('servern svarade ' + r.status);
  const j = await r.json();
  return (j.data || []).map(m => String(m.id)).filter(id => id && !/embed/i.test(id));
}

// Strömmar ett svar. onDelta får text, onThink får tankar (reasoning_content eller <think>…</think>).
async function stream({ url, model, messages, signal, onDelta, onThink, maxTokens = 4096, temperature }) {
  const body = { model, messages, stream: true, max_tokens: maxTokens };
  if (temperature != null) body.temperature = temperature;
  const r = await fetch(base(url) + '/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  if (!r.ok) { let t = ''; try { t = (await r.json()).error?.message || ''; } catch {} throw new Error(t || 'servern svarade ' + r.status); }
  const dec = new TextDecoder(); let buf = '', inThink = false, text = '', think = '';
  const emitContent = s => {
    // vissa modeller skriver tankarna direkt i texten mellan <think> och </think>
    while (s) {
      if (inThink) { const i = s.indexOf('</think>'); if (i < 0) { think += s; onThink?.(s); return; } think += s.slice(0, i); onThink?.(s.slice(0, i)); s = s.slice(i + 8); inThink = false; }
      else { const i = s.indexOf('<think>'); if (i < 0) { text += s; onDelta?.(s); return; } if (i) { text += s.slice(0, i); onDelta?.(s.slice(0, i)); } s = s.slice(i + 7); inThink = true; }
    }
  };
  for await (const chunk of r.body) {
    buf += dec.decode(chunk, { stream: true }); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue; const d = line.slice(5).trim(); if (d === '[DONE]') return { text, think };
      let j; try { j = JSON.parse(d); } catch { continue; }
      const dl = j.choices?.[0]?.delta || {};
      const th = dl.reasoning_content ?? dl.reasoning; if (th) { think += th; onThink?.(th); }
      if (dl.content) emitContent(dl.content);
    }
  }
  return { text, think };
}

module.exports = { models, stream, base };
