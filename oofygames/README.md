# Oofy Games website

A standalone site for oofygames.com. Everything it needs is inside this folder.

- `index.html`: homepage with a live demo, game list, skin picker, how to play and FAQ.
- `play.html?game=run|tower|dodge`: full-screen player for Oofy Run, Oofy Tower and Oofy Dodge.
- `engine.js`: the game engine. `games/`: copies of Blockverse 3D and Fish Tank.

## Put it on oofygames.com
1. Make sure you own oofygames.com (buy it from a registrar if it is free).
2. Deploy this folder on Vercel or Netlify with the root directory set to `oofygames`.
3. Add oofygames.com as a custom domain in that host and copy the DNS records it shows into your registrar.

`canonical`, Open Graph, `robots.txt` and `sitemap.xml` already point at https://oofygames.com/.
