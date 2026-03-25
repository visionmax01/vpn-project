import { Server } from '../models/Server.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import {
  generateKeyPair,
  generateClientConfig,
  getNextAvailableIP,
  addPeerToServer,
  removePeerFromServer,
} from '../services/vpnService.js';

export async function connectVpn(req, res) {
  try {
    const { serverId } = req.body || {};
    const server = serverId
      ? await Server.findOne({ _id: serverId, isActive: true })
      : await Server.findOne({ isActive: true });
    if (!server) {
      return res.status(404).json({ error: 'No active server' });
    }

    const user = req.user;

    const existing = await Session.findOne({ userId: user._id, status: 'active' });
    if (existing) {
      try {
        await removePeerFromServer(existing.clientPublicKey);
      } catch (e) {
        console.warn('remove existing peer', e.message);
      }
      existing.status = 'disconnected';
      existing.disconnectedAt = new Date();
      await existing.save();
      user.activeSession = null;
      await user.save();
    }

    const { privateKey, publicKey } = generateKeyPair();
    const assignedIP = await getNextAvailableIP();

    await addPeerToServer(publicKey, assignedIP);

    const session = await Session.create({
      userId: user._id,
      serverId: server._id,
      clientPublicKey: publicKey,
      clientPrivateKey: privateKey,
      assignedIP,
      status: 'active',
      connectedAt: new Date(),
    });

    user.activeSession = session._id;
    await user.save();

    const configStr = generateClientConfig(privateKey, publicKey, assignedIP);

    return res.json({
      config: configStr,
      sessionId: session._id.toString(),
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Connect failed', detail: e.message });
  }
}

export async function disconnectVpn(req, res) {
  try {
    const user = req.user;
    const session = await Session.findOne({ userId: user._id, status: 'active' });
    if (!session) {
      return res.json({ ok: true, message: 'No active session' });
    }

    try {
      await removePeerFromServer(session.clientPublicKey);
    } catch (e) {
      console.warn('remove peer', e.message);
    }

    session.status = 'disconnected';
    session.disconnectedAt = new Date();
    await session.save();

    user.activeSession = null;
    await user.save();

    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Disconnect failed', detail: e.message });
  }
}

export async function usage(req, res) {
  const user = req.user;
  const sessions = await Session.find({ userId: user._id })
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  const active = sessions.find((s) => s.status === 'active');
  const totalBytes = sessions.reduce((acc, s) => acc + (s.bytesUsed || 0), 0);

  return res.json({
    totalBytes,
    activeSession: active
      ? {
          sessionId: active._id,
          assignedIP: active.assignedIP,
          bytesUsed: active.bytesUsed,
          connectedAt: active.connectedAt,
        }
      : null,
    recent: sessions.map((s) => ({
      sessionId: s._id,
      status: s.status,
      bytesUsed: s.bytesUsed,
      connectedAt: s.connectedAt,
      disconnectedAt: s.disconnectedAt,
    })),
  });
}
