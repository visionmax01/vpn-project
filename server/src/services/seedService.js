import { config } from '../config/index.js';
import { Server } from '../models/Server.js';

export async function ensureDefaultServer() {
  const host = config.wgEndpoint.split(':')[0];
  const count = await Server.countDocuments();
  if (count > 0) return;
  await Server.create({
    name: config.defaultServerName,
    country: config.defaultServerCountry,
    flag: config.defaultServerFlag,
    host,
    port: config.wgListenPort,
    publicKey: config.wgServerPublicKey,
    isActive: true,
  });
}
