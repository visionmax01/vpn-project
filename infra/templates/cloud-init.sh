#!/bin/bash
set -euo pipefail
exec > >(tee /var/log/wireguard-bootstrap.log | logger -t wg-bootstrap -s 2>/dev/console) 2>&1

export DEBIAN_FRONTEND=noninteractive
REGION="${aws_region}"
WG_PORT="${wireguard_port}"
VPN_SUBNET="${vpn_subnet_cidr}"

apt-get update -y
apt-get install -y wireguard wireguard-tools awscli curl

cat >/etc/sysctl.d/99-wireguard-forward.conf <<EOF
net.ipv4.ip_forward=1
net.ipv6.conf.all.forwarding=1
EOF
sysctl --system

WG_DIR="/etc/wireguard"
umask 077
if [[ ! -f "$WG_DIR/server_private.key" ]]; then
  wg genkey | tee "$WG_DIR/server_private.key" | wg pubkey > "$WG_DIR/server_public.key"
fi
SERVER_PRIVATE="$(cat $WG_DIR/server_private.key)"
SERVER_PUBLIC="$(cat $WG_DIR/server_public.key)"

cat >"$WG_DIR/wg0.conf" <<WGCFG
[Interface]
Address = ${vpn_server_ip}/24
ListenPort = ${wireguard_port}
PrivateKey = $${SERVER_PRIVATE}
SaveConfig = false
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o $$(ip -4 route show default | awk '{print $$5}') -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o $$(ip -4 route show default | awk '{print $$5}') -j MASQUERADE
WGCFG

chmod 600 "$WG_DIR/wg0.conf"
systemctl enable wg-quick@wg0
systemctl restart wg-quick@wg0 || systemctl start wg-quick@wg0

install -m 0755 /dev/stdin /usr/local/bin/wg-add-peer.sh <<'EOS'
#!/bin/bash
set -euo pipefail
PUB="$1"
IP="$2"
[[ -n "$PUB" && -n "$IP" ]] || { echo "usage: wg-add-peer.sh <client_pubkey> <allowed_ip>"; exit 1; }
wg set wg0 peer "$PUB" allowed-ips "$${IP}/32"
EOS

install -m 0755 /dev/stdin /usr/local/bin/wg-remove-peer.sh <<'EOS'
#!/bin/bash
set -euo pipefail
PUB="$1"
[[ -n "$PUB" ]] || { echo "usage: wg-remove-peer.sh <client_pubkey>"; exit 1; }
wg set wg0 peer "$PUB" remove
EOS

install -m 0755 /dev/stdin /usr/local/bin/wg-transfer-dump.sh <<'EOS'
#!/bin/bash
wg show wg0 transfer
EOS

cat >/etc/sudoers.d/wireguard-scripts <<'SUDO'
ubuntu ALL=(root) NOPASSWD: /usr/local/bin/wg-add-peer.sh, /usr/local/bin/wg-remove-peer.sh, /usr/local/bin/wg-transfer-dump.sh
SUDO
chmod 440 /etc/sudoers.d/wireguard-scripts

for i in $(seq 1 20); do
  TOKEN=$(curl -sS -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600" || true)
  if [[ -n "$${TOKEN:-}" ]]; then
    PUB_IP=$(curl -sS -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/public-ipv4 || true)
    [[ -n "$${PUB_IP:-}" && "$PUB_IP" != "null" ]] && break
  fi
  sleep 3
done
PUB_IP="$${PUB_IP:-unknown}"
ENDPOINT="$${PUB_IP}:$${WG_PORT}"

export AWS_DEFAULT_REGION="$REGION"
aws ssm put-parameter --name /vpn/server_public_key --type String --value "$SERVER_PUBLIC" --overwrite --region "$REGION" || true
aws ssm put-parameter --name /vpn/endpoint --type String --value "$ENDPOINT" --overwrite --region "$REGION" || true
aws ssm put-parameter --name /vpn/server_private_subnet --type String --value "$VPN_SUBNET" --overwrite --region "$REGION" || true
aws ssm put-parameter --name /vpn/listen_port --type String --value "$WG_PORT" --overwrite --region "$REGION" || true

echo "WireGuard bootstrap complete. Endpoint=$ENDPOINT"
