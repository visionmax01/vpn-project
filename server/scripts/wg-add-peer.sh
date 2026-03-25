#!/bin/bash
# Deployed to EC2 at /usr/local/bin/wg-add-peer.sh (see infra cloud-init)
set -euo pipefail
PUB="$1"
IP="$2"
[[ -n "$PUB" && -n "$IP" ]] || { echo "usage: wg-add-peer.sh <client_pubkey> <allowed_ip_no_mask>"; exit 1; }
wg set wg0 peer "$PUB" allowed-ips "${IP}/32"
