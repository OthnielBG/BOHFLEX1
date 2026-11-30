# Pub vidéo « Tes pieds te font mal ? » (motion design)

- `pub-bohflex-pieds.mp4` : vidéo finale, 1080×1920 (format TikTok / Reels / Stories), 27 s, **sans son**.
- `pub.html` : la source animée. Ouvrez-la dans Chrome pour la voir tourner en boucle. Les textes se modifient directement dans ce fichier.
- `render.js` : réexporte la vidéo après modification :
  `NODE_PATH=$(npm root -g) node render.js frames 30` (nécessite Node, Playwright et ffmpeg).

À ajouter au montage (CapCut, ou directement dans TikTok) : une voix off qui lit les sous-titres, et une musique tendance.
