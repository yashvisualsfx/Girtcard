const { redis, esc, tg, body } = require('./_lib');

module.exports = async (req, res) => {
  if (req.headers['x-telegram-bot-api-secret-token'] !== process.env.WEBHOOK_SECRET) return res.status(401).end();
  try {
    const cb = body(req).callback_query;
    if (!cb) return res.status(200).end();
    // only the seller can approve or reject
    if (String(cb.from.id) !== String(process.env.ADMIN_CHAT_ID)) {
      await tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Not allowed' });
      return res.status(200).end();
    }
    const [act, id] = String(cb.data || '').split(':');
    const raw = await redis(['GET', 'order:' + id]);
    if (!raw || !['a', 'r'].includes(act)) {
      await tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Order not found' });
      return res.status(200).end();
    }
    const o = JSON.parse(raw);
    if (o.status !== 'pending') {
      await tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Already ' + o.status });
      return res.status(200).end();
    }
    o.status = act === 'a' ? 'approved' : 'rejected';
    await redis(['SET', 'order:' + id, JSON.stringify(o), 'EX', 2592000]);

    const chat_id = cb.message.chat.id, message_id = cb.message.message_id;
    await tg('answerCallbackQuery', { callback_query_id: cb.id, text: o.status === 'approved' ? 'Approved' : 'Rejected' });
    await tg('editMessageCaption', {
      chat_id, message_id, parse_mode: 'HTML',
      caption: esc(cb.message.caption || '') + '\n\n' + (o.status === 'approved' ? '✅ <b>APPROVED</b>' : '❌ <b>REJECTED</b>'),
      reply_markup: { inline_keyboard: [] },
    });
    return res.status(200).end();
  } catch (e) {
    return res.status(200).end();
  }
};
