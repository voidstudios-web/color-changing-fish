#!/usr/bin/env bash
# Removes a device from the VPN.
# Usage: sudo bash remove-client.sh <name>
set -euo pipefail

WG_DIR="/etc/wireguard"
NAME="${1:-}"

if [[ $EUID -ne 0 ]]; then
  echo "Run this as root: sudo bash $0 <name>" >&2
  exit 1
fi
if [[ ! -f "$WG_DIR/clients/$NAME.conf" ]]; then
  echo "No device called '$NAME'." >&2
  exit 1
fi

# shellcheck disable=SC1091
source "$WG_DIR/server.env"

# Delete the "# name" line and the [Peer] block after it.
awk -v name="# ${NAME}" '
  $0 == name { skip = 1; next }
  skip && /^\[Peer\]/ { next }
  skip && /^(PublicKey|PresharedKey|AllowedIPs)/ { next }
  { skip = 0; print }
' "$WG_DIR/$WG_IF.conf" > "$WG_DIR/$WG_IF.conf.new"
mv "$WG_DIR/$WG_IF.conf.new" "$WG_DIR/$WG_IF.conf"
chmod 600 "$WG_DIR/$WG_IF.conf"
rm -f "$WG_DIR/clients/$NAME.conf"

wg syncconf "$WG_IF" <(wg-quick strip "$WG_IF")
echo "Removed '$NAME'."
