#!/usr/bin/env bash
# Adds a device to the VPN and shows a QR code to scan.
# Usage: sudo bash add-client.sh <name>
set -euo pipefail

WG_DIR="/etc/wireguard"
NAME="${1:-}"

if [[ $EUID -ne 0 ]]; then
  echo "Run this as root: sudo bash $0 <name>" >&2
  exit 1
fi
if [[ ! "$NAME" =~ ^[A-Za-z0-9_-]{1,32}$ ]]; then
  echo "Give the device a simple name, like: sudo bash $0 phone" >&2
  exit 1
fi
if [[ ! -f "$WG_DIR/server.env" ]]; then
  echo "Run setup-server.sh first." >&2
  exit 1
fi
if [[ -f "$WG_DIR/clients/$NAME.conf" ]]; then
  echo "A device called '$NAME' already exists." >&2
  exit 1
fi

# shellcheck disable=SC1091
source "$WG_DIR/server.env"

# Pick the next free address, 10.8.0.2 to 10.8.0.254.
USED="$(grep -ho "${WG_NET}\.[0-9]*" "$WG_DIR/$WG_IF.conf" || true)"
IP=""
for i in $(seq 2 254); do
  if ! grep -qx "${WG_NET}\.${i}" <<<"$USED"; then IP="${WG_NET}.${i}"; break; fi
done
if [[ -z "$IP" ]]; then
  echo "No free addresses left." >&2
  exit 1
fi

umask 077
PRIV="$(wg genkey)"
PUB="$(echo "$PRIV" | wg pubkey)"
PSK="$(wg genpsk)"

cat >> "$WG_DIR/$WG_IF.conf" <<CONF

# ${NAME}
[Peer]
PublicKey = ${PUB}
PresharedKey = ${PSK}
AllowedIPs = ${IP}/32
CONF

cat > "$WG_DIR/clients/$NAME.conf" <<CONF
[Interface]
PrivateKey = ${PRIV}
Address = ${IP}/24
DNS = 1.1.1.1, 9.9.9.9

[Peer]
PublicKey = $(cat "$WG_DIR/server.pub")
PresharedKey = ${PSK}
Endpoint = ${PUBLIC_IP}:${WG_PORT}
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25
CONF

# Load the new device without dropping anyone else.
wg syncconf "$WG_IF" <(wg-quick strip "$WG_IF")

echo "Added '$NAME' at $IP."
echo "Config file: $WG_DIR/clients/$NAME.conf"
echo
echo "Scan this in the WireGuard app:"
qrencode -t ansiutf8 < "$WG_DIR/clients/$NAME.conf"
