import { NodeSSH } from 'node-ssh';
import { config } from '../config/index.js';

let sshSingleton = null;

async function getConnection() {
  if (sshSingleton) return sshSingleton;
  const ssh = new NodeSSH();
  await ssh.connect({
    host: config.wgEc2Host,
    username: config.wgEc2User,
    privateKey: config.wgEc2PrivateKey,
    readyTimeout: 20000,
    ...(process.env.WG_EC2_SKIP_HOST_VERIFY === '1'
      ? { hostVerifier: (_key) => true }
      : {}),
  });
  sshSingleton = ssh;
  return ssh;
}

export async function execRemote(command) {
  const ssh = await getConnection();
  const result = await ssh.execCommand(command);
  if (result.code !== 0) {
    const err = new Error(result.stderr || result.stdout || 'Remote command failed');
    err.code = result.code;
    err.stdout = result.stdout;
    err.stderr = result.stderr;
    throw err;
  }
  return result.stdout;
}

export async function addPeerRemote(clientPublicKey, assignedIpHost) {
  const ip = assignedIpHost.replace(/\/32$/, '');
  return execRemote(
    `sudo /usr/local/bin/wg-add-peer.sh ${shellQuote(clientPublicKey)} ${shellQuote(ip)}`
  );
}

export async function removePeerRemote(clientPublicKey) {
  return execRemote(`sudo /usr/local/bin/wg-remove-peer.sh ${shellQuote(clientPublicKey)}`);
}

export async function dumpTransferRemote() {
  return execRemote('sudo /usr/local/bin/wg-transfer-dump.sh');
}

function shellQuote(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`;
}
