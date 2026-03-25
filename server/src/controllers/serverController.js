import { Server } from '../models/Server.js';

export async function listServers(req, res) {
  const servers = await Server.find({ isActive: true }).sort({ country: 1, name: 1 }).lean();
  return res.json({
    servers: servers.map((s) => ({
      id: s._id.toString(),
      name: s.name,
      country: s.country,
      flag: s.flag,
      host: s.host,
      port: s.port,
      publicKey: s.publicKey,
      isActive: s.isActive,
    })),
  });
}
