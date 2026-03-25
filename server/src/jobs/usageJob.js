import { Session } from '../models/Session.js';
import { dumpTransferRemote } from '../services/wireguardSsh.js';

/**
 * Parse `wg show wg0 transfer` lines:
 * <base64_pubkey>=\t<received>\t<sent>
 */
export function parseWgTransfer(output) {
  const map = new Map();
  const lines = output.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = trimmed.match(/^(\S+)\s+(\d+)\s+(\d+)\s*$/);
    if (!m) continue;
    const pub = m[1];
    const rx = BigInt(m[2]);
    const tx = BigInt(m[3]);
    map.set(pub, { rx, tx });
  }
  return map;
}

export async function syncUsageFromWireGuard() {
  const raw = await dumpTransferRemote();
  const stats = parseWgTransfer(raw);

  const activeSessions = await Session.find({ status: 'active' });
  for (const session of activeSessions) {
    const pub = session.clientPublicKey.trim();
    const stat = stats.get(pub);
    if (!stat) continue;

    const rx = Number(stat.rx);
    const tx = Number(stat.tx);
    const totalNow = rx + tx;
    const prevTotal = (session.lastRx || 0) + (session.lastTx || 0);
    const delta = Math.max(0, totalNow - prevTotal);

    session.bytesUsed = (session.bytesUsed || 0) + delta;
    session.lastRx = rx;
    session.lastTx = tx;
    await session.save();
  }

  return { peers: stats.size, sessions: activeSessions.length };
}
