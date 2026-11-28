#!/usr/bin/env bash
# Sets up a WireGuard VPN server on Ubuntu or Debian.
# Run as root on a fresh cloud server: sudo bash setup-server.sh
set -euo pipefail

WG_IF="wg0"
WG_PORT="${WG_PORT:-51820}"
WG_NET="10.8.0"
WG_DIR="/etc/wireguard"

if [[ $EUID -ne 0 ]]; then
  echo "Run this as root: sudo bash $0" >&2
  exit 1
fi

if [[ -f "$WG_DIR/$WG_IF.conf" ]]; then
  echo "WireGuard is already set up. Use add-client.sh to add devices." >&2
  exit 1
fi

echo "Installing WireGuard..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y wireguard qrencode iptables curl

# Find the network card that reaches the internet.
NIC="$(ip -4 route show default | awk '{print $5; exit}')"
if [[ -z "$NIC" ]]; then
  echo "Could not find the default network interface." >&2
  exit 1
fi

# Find the server's public IP.
PUBLIC_IP="$(curl -4 -fsS https://api.ipify.org || true)"
if [[ -z "$PUBLIC_IP" ]]; then
  PUBLIC_IP="$(ip -4 addr show "$NIC" | awk '/inet /{print $2}' | cut -d/ -f1 | head -n1)"
fi

umask 077
mkdir -p "$WG_DIR/clients"
wg genkey | tee "$WG_DIR/server.key" | wg pubkey > "$WG_DIR/server.pub"

cat > "$WG_DIR/$WG_IF.conf" <<CONF
[Interface]
Address = ${WG_NET}.1/24
ListenPort = ${WG_PORT}
PrivateKey = $(cat "$WG_DIR/server.key")
PostUp = iptables -A FORWARD -i %i -j ACCEPT; iptables -A FORWARD -o %i -j ACCEPT; iptables -t nat -A POSTROUTING -o ${NIC} -j MASQUERADE
PostDown = iptables -D FORWARD -i %i -j ACCEPT; iptables -D FORWARD -o %i -j ACCEPT; iptables -t nat -D POSTROUTING -o ${NIC} -j MASQUERADE
CONF

# Save settings the client script needs.
cat > "$WG_DIR/server.env" <<ENV
PUBLIC_IP=${PUBLIC_IP}
WG_PORT=${WG_PORT}
WG_NET=${WG_NET}
WG_IF=${WG_IF}
ENV

# Let the server forward traffic.
echo "net.ipv4.ip_forward=1" > /etc/sysctl.d/99-wireguard.conf
sysctl --system >/dev/null

# Open the VPN port if ufw is on.
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow "${WG_PORT}/udp"
fi

systemctl enable --now "wg-quick@${WG_IF}"

echo
echo "VPN server is running on ${PUBLIC_IP}:${WG_PORT} (UDP)."
echo "Next step: sudo bash add-client.sh phone"
