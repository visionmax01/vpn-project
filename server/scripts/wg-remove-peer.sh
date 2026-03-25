#!/bin/bash
set -euo pipefail
PUB="$1"
[[ -n "$PUB" ]] || { echo "usage: wg-remove-peer.sh <client_pubkey>"; exit 1; }
wg set wg0 peer "$PUB" remove
