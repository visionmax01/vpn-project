import { execFileSync } from 'node:child_process';
import { config } from '../config/index.js';
import { Session } from '../models/Session.js';
import { addPeerRemote, removePeerRemote } from './wireguardSsh.js';

export function generateKeyPair() {
  const privateKey = execFileSync('wg', ['genkey'], { encoding: 'utf8' }).trim();
  const publicKey = execFileSync('wg', ['pubkey'], { input: privateKey, encoding: 'utf8' }).trim();
  return { privateKey, publicKey };
}

export function parseSubnetBase(cidr) {
  const [base, prefix] = cidr.split('/');
  if (!base || prefix !== '24') {
    throw new Error('Only /24 VPN_SUBNET_CIDR is supported for automatic allocation');
  }
  const parts = base.split('.');
  if (parts.length !== 4) throw new Error('Invalid CIDR');
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export async function getNextAvailableIP() {
  const prefix = parseSubnetBase(config.vpnSubnetCidr);
  const used = new Set(
    (
      await Session.find({
        assignedIP: new RegExp(`^${prefix}\\.`),
      })
        .select('assignedIP')
        .lean()
    ).map((d) => d.assignedIP.replace(/\/32$/, ''))
  );
  for (let host = 2; host <= 254; host++) {
    const ip = `${prefix}.${host}`;
    if (!used.has(ip)) return ip;
  }
  throw new Error('No free IPs in VPN subnet');
}

export async function addPeerToServer(clientPublicKey, assignedIP) {
  await addPeerRemote(clientPublicKey, assignedIP);
}

export async function removePeerFromServer(clientPublicKey) {
  await removePeerRemote(clientPublicKey);
}

export function generateClientConfig(clientPrivateKey, clientPublicKey, assignedIP) {
  const addr = assignedIP.includes('/') ? assignedIP : `${assignedIP}/32`;
  const lines = [
    '[Interface]',
    `PrivateKey = ${clientPrivateKey}`,
    `Address = ${addr}`,
    '',
    '[Peer]',
    `PublicKey = ${config.wgServerPublicKey}`,
    `Endpoint = ${config.wgEndpoint}`,
    'AllowedIPs = 0.0.0.0/0, ::/0',
    'PersistentKeepalive = 25',
  ];
  return lines.join('\n');
}
