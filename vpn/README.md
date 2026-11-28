# Your own VPN (WireGuard)

This sets up a private VPN on a cheap cloud server. All your phone or laptop traffic goes through an encrypted tunnel to that server. You get:

- Safe browsing on public Wi-Fi
- Your home internet provider can't see which sites you visit
- Websites see the server's IP address, not yours

It uses [WireGuard](https://www.wireguard.com/), a fast, modern VPN that's built into Linux.

**Note:** A VPN changes your IP address only. Apps that use GPS, like Snap Map, still see your real location.

## What you need

- A server running Ubuntu 22.04/24.04 or Debian 12. Any cloud host works: DigitalOcean, Hetzner, Vultr, Linode, AWS Lightsail. The smallest plan (about $4 to $6 a month) is plenty.
- The free WireGuard app on your device: [iPhone](https://apps.apple.com/app/wireguard/id1441195209), [Android](https://play.google.com/store/apps/details?id=com.wireguard.android), [Windows/Mac/Linux](https://www.wireguard.com/install/).

## Setup

1. Create the server and log in over SSH:
   ```
   ssh root@YOUR_SERVER_IP
   ```
2. Copy these scripts onto it:
   ```
   git clone https://github.com/voidstudios-web/color-changing-fish.git
   cd color-changing-fish/vpn
   ```
3. Install the VPN:
   ```
   sudo bash setup-server.sh
   ```
4. Add your phone:
   ```
   sudo bash add-client.sh phone
   ```
   A QR code shows up in the terminal.
5. Open the WireGuard app, tap **+**, then **Create from QR code**, and scan it. Turn the tunnel on.

Check it works: visit https://ifconfig.me on your phone. It should show your server's IP.

## Managing devices

Give every device its own name:

```
sudo bash add-client.sh laptop
sudo bash remove-client.sh phone
sudo wg show                      # see who is connected
```

For a laptop, copy the config file instead of scanning:

```
scp root@YOUR_SERVER_IP:/etc/wireguard/clients/laptop.conf .
```

Then import `laptop.conf` in the WireGuard desktop app.

## Troubleshooting

- **Connects but no internet:** Your cloud host's firewall is blocking it. Allow UDP port 51820 in the host's control panel.
- **Different port:** Run `sudo WG_PORT=443 bash setup-server.sh` at install time.
- **Restart the VPN:** `sudo systemctl restart wg-quick@wg0`

## Security

- Each device gets its own key plus a preshared key. Removing a device cuts it off right away.
- Config files hold private keys. Don't share them or post them anywhere.
- Keep the server updated: `sudo apt update && sudo apt upgrade`.
