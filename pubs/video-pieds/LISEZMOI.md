# Pub vidéo « Tes pieds te font mal ? » (motion design)

- `pub-bohflex-prevention-voix.mp4` (source `pub-v3-voix.html` + `voix-prevention.mp3`) : version prévention **avec voix off**, scènes et sous-titres calés sur la voix, 29,6 s.
- `pub-bohflex-prevention.mp4` (source `pub-v3.html`) : angle prévention « la coque de tes pieds », pour ceux qui n'ont pas encore mal, sans prix, 29 s.
- `pub-bohflex-resultats.mp4` (source `pub-v2.html`) : version 2 avec les vraies photos, centrée sur les bénéfices, **sans prix**, 28 s.
- `pub-bohflex-pieds.mp4` : version 1 (illustration, avec prix), vidéo finale, 1080×1920 (format TikTok / Reels / Stories), 27 s, **sans son**.
- `pub.html` : la source animée. Ouvrez-la dans Chrome pour la voir tourner en boucle. Les textes se modifient directement dans ce fichier.
- `render.js` : réexporte la vidéo après modification :
  `PAGE=pub-v2.html OUT=pub-bohflex-resultats.mp4 NODE_PATH=$(npm root -g) node render.js frames 30` (nécessite Node, Playwright et ffmpeg).

À ajouter au montage (CapCut, ou directement dans TikTok) : une voix off qui lit les sous-titres, et une musique tendance.
