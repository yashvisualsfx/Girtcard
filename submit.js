const crypto = require('crypto');
const { redis, esc, body } = require('./_lib');

const PRICE = { download: 49, share: 29 }; // keep in sync with index.html

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    // simple rate limit: 6 submissions per 10 minutes per IP
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
    const n = await redis(['INCR', 'rl:' + ip]);
    if (n === 1) await redis(['EXPIRE', 'rl:' + ip, 600]);
    if (n > 6) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });

    const b = body(req);
    const plan = b.plan;
    if (!PRICE[plan]) return res.status(400).json({ error: 'Invalid plan.' });
    const name = String(b.name || '').trim().slice(0, 60);
    const utr = String(b.utr || '').trim().slice(0, 30);
    const upi = String(b.upi || '').trim().slice(0, 60);
    const shot = String(b.shot || '');
    if (name.length < 2) return res.status(400).json({ error: 'Enter the name on the payment.' });
    if (!shot.startsWith('data:image/jpeg;base64,') || shot.length > 3_000_000)
      return res.status(400).json({ error: 'Invalid screenshot.' });

    const id = crypto.randomUUID();
    await redis(['SET', 'order:' + id, JSON.stringify({ status: 'pending', plan, name, utr, upi, t: Date.now() }), 'EX', 2592000]);

    const label = plan === 'download' ? 'HD Download' : 'Share link';
    const cap =
      `🎄 <b>New payment request</b>\n\n` +
      `<b>Plan:</b> ${label} (₹${PRICE[plan]})\n` +
      `<b>Name on payment:</b> ${esc(name)}\n` +
      `<b>UTR:</b> ${esc(utr || '-')}\n` +
      `<b>Customer UPI:</b> ${esc(upi || '-')}\n` +
      `<b>Time:</b> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\n\n` +
      `Check the amount in your bank app before approving.`;

    const fd = new FormData();
    fd.append('chat_id', process.env.ADMIN_CHAT_ID);
    fd.append('caption', cap);
    fd.append('parse_mode', 'HTML');
    fd.append('reply_markup', JSON.stringify({ inline_keyboard: [[
      { text: '✅ Approve', callback_data: 'a:' + id },
      { text: '❌ Reject', callback_data: 'r:' + id },
    ]] }));
    fd.append('photo', new Blob([Buffer.from(shot.split(',')[1], 'base64')], { type: 'image/jpeg' }), 'payment.jpg');

    const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: 'POST', body: fd });
    const j = await r.json();
    if (!j.ok) return res.status(502).json({ error: 'Could not notify the seller. Please try again.' });

    return res.status(200).json({ id });
  } catch (e) {
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
};
