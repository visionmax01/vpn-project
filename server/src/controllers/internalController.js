import { config } from '../config/index.js';
import { syncUsageFromWireGuard } from '../jobs/usageJob.js';

export async function usageSync(req, res) {
  if (!config.cronSecret) {
    return res.status(503).json({ error: 'CRON_SECRET not configured' });
  }
  const secret = req.headers['x-cron-secret'];
  if (secret !== config.cronSecret) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const result = await syncUsageFromWireGuard();
    return res.json({ ok: true, ...result });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}
