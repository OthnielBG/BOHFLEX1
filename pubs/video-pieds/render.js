// Exporte pub.html en MP4 1080x1920 (30 i/s).
// Usage : NODE_PATH=$(npm root -g) node render.js [dossier_frames] [fps] [instants_de_test...]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || 'frames';
  const fps = +(process.argv[3] || 30);
  const only = process.argv.slice(4).map(Number);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.resolve(__dirname, process.env.PAGE || 'pub.html') + '?export', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  console.log('Barlow chargée :', await p.evaluate(() => document.fonts.check('900 40px "Barlow Condensed"')));
  const dur = await p.evaluate(() => window.DURATION);
  const times = only.length ? only : Array.from({ length: Math.round(dur * fps) }, (_, i) => i / fps);
  for (let i = 0; i < times.length; i++) {
    await p.evaluate(t => window.renderAt(t), times[i]);
    await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
  if (!only.length) {
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', `${out}/f%04d.jpg`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.resolve(__dirname, process.env.OUT || 'pub-bohflex-pieds.mp4')]);
    console.log('OK → ' + (process.env.OUT || 'pub-bohflex-pieds.mp4'));
  }
})();
