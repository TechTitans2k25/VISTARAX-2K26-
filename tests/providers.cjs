// Loaded only in the isolated test subprocess. Never send test submissions externally.
const original = global.fetch;
const { createHmac } = require('node:crypto');
global.fetch = async (input, opts) => {
  const url = new URL(input.url || input);
  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return original(input, opts);
  const request = new Request(input, opts);
  if (url.hostname === 'challenges.cloudflare.com') {
    const value = new URLSearchParams(await request.text()).get('response');
    return Response.json({ success: value !== 'bad', action: 'register', hostname: value === 'ok' ? '127.0.0.1' : 'wrong.invalid' });
  }
  if (url.hostname === 'script.google.com') {
    const {message, signature} = await request.json();
    const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET;
    if (createHmac('sha256', secret).update(message).digest('hex') !== signature || message.includes(secret)) throw Error('Invalid signing');
    const {nonce, action, values} = JSON.parse(message);
    if (action === 'SYNC_ALL' && values.length === 0) return Response.json({ok: false});
    return Response.json({ok: true, nonce, mode: action, count: values.length});
  }
  throw Error('External connection disabled for tests');
};
