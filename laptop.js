import * as T from './assets/vendor/three.js';
import { part } from './parts.js';

// Paint the editor once. The display is on the inside of the lid, facing the keys.
// A duplicate run of lines lets the texture coordinates wrap without a jump.
function panel(lid, width, height, y, pixels, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = pixels;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#171a32';
  ctx.fillRect(0, 0, canvas.width, pixels);
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  const screen = part(lid, new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }), 0, y, -.071);
  screen.rotation.y = Math.PI;
  return map;
}

export function laptop(lid) {
  panel(lid, 2.16, .162, 1.195, 48, ctx => {
    ctx.fillStyle = '#2d3257';
    ctx.fillRect(0, 0, 640, 48);
    ['#ff885b', '#ffce66', '#75e8ad'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(24 + i * 26, 24, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#e9e4ff';
    ctx.fillText('developer.js', 234, 32);
  });
  const lines = [
    '// Hello from Mumbai!',
    "const name = 'Atharva';",
    'const colors = [',
    "  'tangerine', 'lilac'",
    '];',
    'function wave(time) {',
    '  const angle = time * 4;',
    '  return Math.sin(angle);',
    '}',
    '// Animate the character',
    'function draw(time) {',
    '  const t = time / 1000;',
    '  hand.turn(wave(t));',
    '  scene.render();',
    '  requestAnimationFrame(draw);',
    '}'
  ];
  const row = 34;
  const code = panel(lid, 2.16, .938, .645, 2 * row * lines.length, ctx => {
    ctx.font = 'bold 26px monospace';
    for (let i = 0; i < lines.length * 2; i++) {
      const n = i % lines.length;
      const y = i * row + 26;
      ctx.fillStyle = '#878db9';
      ctx.fillText(String(n + 1).padStart(2, '0'), 14, y);
      let x = 68;
      for (const token of lines[n].split(/(\/\/.*|'[^']*'|\b(?:const|return|function)\b|\w+(?=\()|\d+)/)) {
        ctx.fillStyle = token.startsWith('//') ? '#88a6bd' : token.startsWith("'") ? '#83f4c3'
          : /^(const|function|return)$/.test(token) ? '#ff9b6a' : /^\w+$/.test(token) ? '#bfafff' : '#ceeaff';
        ctx.fillText(token, x, y);
        x += ctx.measureText(token).width;
      }
    }
  });
  code.repeat.y = 8 / (2 * lines.length);
  return line => {
    code.offset.y = 1 - code.repeat.y - (line % lines.length) / (2 * lines.length);
  };
}
