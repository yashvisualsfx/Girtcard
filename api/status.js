const { redis } = require('./_lib');

module.exports = async (req, res) => {
  try {
    const id = String(req.query.id || '');
    if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(400).json({ status: 'invalid' });
    const raw = await redis(['GET', 'order:' + id]);
    if (!raw) return res.status(404).json({ status: 'unknown' });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ status: JSON.parse(raw).status });
  } catch (e) {
    return res.status(500).json({ status: 'error' });
  }
};
