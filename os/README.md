# Lenfoz OS

A web operating system that runs in one browser tab. Open `os/index.html` from a web server (not straight from the file system) so the service worker, camera and calls work.

## Built-in apps
Browser, Discord (WidgetBot embed), Weather (Open-Meteo), App Store, App Maker, Messages, Phone, Photos, Camera, Calculator, Notes, Clock, Calendar, Settings.

## App Store apps
Minigames (Snake, Tic-Tac-Toe, 2048, Memory), Oofy Games (Oofy Run, Oofy Tower, Blockverse 3D, Fish Tank), Wallpapers, Paint, Piano.

## Notes
- Lenfoz accounts live in the browser's local storage on each device. Passwords are salted and hashed with SHA-256.
- Phone and Messages connect Lenfoz OS users peer to peer with WebRTC (PeerJS, bundled in `vendor/`). Both people need Lenfoz OS open.
- Many sites, Roblox and discord.com included, refuse to load inside another page. The Browser shows those as blank.
- Languages: English, Română, Español, Français, Deutsch.
