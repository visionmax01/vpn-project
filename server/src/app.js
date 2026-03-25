import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import cron from 'node-cron';
import { config } from './config/index.js';
import { authRouter } from './routes/authRoutes.js';
import { serverRouter } from './routes/serverRoutes.js';
import { vpnRouter } from './routes/vpnRoutes.js';
import { internalRouter } from './routes/internalRoutes.js';
import { meRouter } from './routes/meRoutes.js';
import { ensureDefaultServer } from './services/seedService.js';
import { syncUsageFromWireGuard } from './jobs/usageJob.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });
const vpnLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authLimiter, authRouter);
app.use('/api/auth', meRouter);
app.use('/api/servers', serverRouter);
app.use('/api/vpn', vpnLimiter, vpnRouter);
app.use('/internal', internalRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal error' });
});

async function main() {
  await mongoose.connect(config.mongoUri);
  await ensureDefaultServer();

  app.listen(config.port, () => {
    console.log(`API listening on :${config.port}`);
  });

  if (config.usageCronEnabled) {
    cron.schedule('* * * * *', async () => {
      try {
        await syncUsageFromWireGuard();
      } catch (e) {
        console.error('usage sync cron', e.message);
      }
    });
    console.log('Usage sync: in-process cron every minute');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
