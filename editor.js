import * as T from './assets/vendor/three.js';
import { batch, box, cylinder, part, shadow, surface } from './parts.js';

const ink = 0x272c40, cream = 0xfff7e9, orange = 0xff6128, purple = 0xa292f2;
const pi = Math.PI;

function trafficLights(parent, x, y, z, r) {
  for (const [i, color] of [orange, 0xffbe38, 0x8dbf46].entries()) {
    cylinder(parent, color, r, r, .08, x + 3.1*r*i, y, z, 16).rotation.x = pi/2;
  }
}

function codePanel(win) {
  const coral = '#ff9368', blue = '#9ee4fb', lilac = '#c8baff', mint = '#77efd0', sand = '#ffe299';
  const lines = [
    [coral, '<main>'],
    [lilac, '  <h1>', sand, 'Atharva.', lilac, '</h1>'],
    [blue, '  <p>', mint, 'Developer', blue, '</p>'],
    [lilac, '  <a ', blue, 'href=', sand, '"#work"', lilac, '>'],
    [mint, '    My projects'],
    [lilac, '  </a>'],
    [coral, '</main>']
  ];
  // One texture, painted once. A row of triangles is revealed per line
  // without repainting the texture or uploading new pixels every frame.
  const ends = [];
  const material = surface(896, lines.length*80, ctx => {
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 49px monospace';
    lines.forEach((row, i) => {
      const y = i*80 + 42;
      ctx.fillStyle = '#9299b3';
      ctx.fillText(i+1, 12, y);
      let x = 93;
      for (let j = 0; j < row.length; j += 2) {
        ctx.fillStyle = row[j];
        ctx.fillText(row[j+1], x, y);
        x += ctx.measureText(row[j+1]).width;
      }
      ends.push(x);
    });
  });
  const geo = new T.PlaneGeometry(4.6, 2.8, 1, lines.length);
  part(win, geo, material, 0, -.28, .361);
  const caret = box(win, new T.MeshBasicMaterial({ color: 0xffcd5e }), .049, .29, .02, 0, 0, .37, 0);
  return (linesVisible, time, running) => {
    const n = Math.min(lines.length, Math.max(1, Math.floor(linesVisible)));
    geo.setDrawRange(0, n*6);
    caret.position.set(-2.25 + ends[n-1]*4.6/896, .92 - (n-1)*.4, .37);
    caret.visible = !running && (n < lines.length || time%1.06 < .63);
  };
}

function keycap(scene, label, color, x, y, angle) {
  const key = new T.Group();
  const w = label === 'HTML' ? 1.61 : label === 'CSS' ? 1.32 : .99;
  box(key, color, w, .96, .39, 0, 0, 0, .16, 3);
  batch(key).castShadow = false;
  const text = surface(Math.round(w*200), 192, ctx => {
    ctx.fillStyle = label === 'JS' ? '#2a2535' : '#ffffff';
    ctx.font = '900 ' + (label === 'JS' ? 106 : 84) + 'px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, ctx.canvas.width/2, 104);
  });
  part(key, new T.PlaneGeometry(w, .96), text, 0, 0, .206);
  scene.add(key);
  return (time, run) => {
    const phase = 1.52*time + y*1.82;
    key.position.set(x + .07*Math.cos(phase), y + .117*Math.sin(phase) + .085*run, .85 + .12*Math.sin(phase));
    key.rotation.set(-.1 + .11*Math.sin(phase), -.29 + .21*Math.cos(phase), angle + .06*Math.cos(phase));
  };
}

function website(scene) {
  const page = new T.Group();
  box(page, cream, 4.64, 2.89, .28, 0, 0, 0, .131, 3);
  box(page, 0xf5e3cd, 4.62, .47, .23, 0, 1.2, .06, .11, 3);
  trafficLights(page, -1.99, 1.2, .184, .078);
  box(page, 0xfffcf3, 2.12, .14, .05, .16, 1.2, .181);
  batch(page).castShadow = false;
  const typography = surface(640, 475, ctx => {
    ctx.fillStyle = '#242031';
    ctx.font = '900 112px Arial, sans-serif';
    ctx.fillText('Atharva', 14, 137);
    ctx.fillStyle = '#ff6128';
    ctx.fillText('.', 14 + ctx.measureText('Atharva').width, 137);
    ctx.fillStyle = '#514a66';
    ctx.font = 'bold 66px Arial, sans-serif';
    ctx.fillText('Developer', 17, 224);
    ctx.fillStyle = '#ff6128';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(16, 287, 378, 115, 58);
    else ctx.rect(16, 287, 378, 115);
    ctx.fill();
    ctx.fillStyle = '#231d2d';
    ctx.font = 'bold 51px Arial, sans-serif';
    ctx.fillText('My projects', 63, 363);
  });
  part(page, new T.PlaneGeometry(2.66, 1.99), typography, -.74, -.265, .157);
  const sketch = new T.Group();
  const palette = [0xffb641, 0x9984f5, 0x54d7ac, 0xf5eddc, 0xff7144, 0xfabe51, 0xfc743c, 0x69d6cc];
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? .43 : -.43;
    const y = i & 2 ? .43 : -.43;
    const z = i & 4 ? .43 : -.43;
    box(sketch, palette[i], .824, .824, .824, x, y, z, .135, 3);
  }
  batch(sketch).castShadow = false;
  page.add(sketch);
  sketch.scale.setScalar(.706);
  sketch.position.set(1.12, -.166, .92);
  scene.add(page);
  return (run, time) => {
    page.visible = run > 0;
    const t = run-1;
    page.scale.setScalar(Math.max(.001, 1 + 2.32*t*t*t + 1.32*t*t));
    page.position.set(-.45, 1.57+.308*run, .94+.598*run);
    page.rotation.set(-.116, -.205, -.085 + .124*run);
    sketch.rotation.set(.35 + .14*Math.sin(time*2), .3 + time, .24);
  };
}

export function editor(scene) {
  shadow(scene, .18, 0, 8.2, 4.5, .32);
  shadow(scene, 0, .1, 6.7, 2.36, .32);
  const win = new T.Group();
  scene.add(win);
  win.position.y = 2.152;
  win.rotation.z = -.056;
  box(win, purple, 5.04, 3.89, .57, .49, .29, -.601, .24, 5);
  box(win, cream, 5.32, 4.02, .526, 0, 0, 0, .219, 5);
  box(win, ink, 5.044, 3.171, .2, 0, -.286, .242, .1, 4);
  trafficLights(win, -2.13, 1.594, .28, .122);
  box(win, 0xcbbb9f, 2.812, .167, .078, .658, 1.597, .272);

  const type = codePanel(win);
  const preview = website(scene);
  const float = [
    keycap(scene, 'HTML', 0xed5025, -3.54, 2.95, .16),
    keycap(scene, 'CSS', 0x3466db, 2.774, 3.876, -.164),
    keycap(scene, 'JS', 0xffc52c, -3.31, 1.26, -.198)
  ];
  const cursor = new T.Shape();
  cursor.moveTo(0, 1.98);
  for (const [x, y] of [[.028,.189],[.504,.572],[.869,-.04],[1.16,.13],[.811,.739],[1.47,.839],[0,1.98]]) {
    cursor.lineTo(x, y);
  }
  const pointer = part(scene, new T.ExtrudeGeometry(cursor, {
    depth: .25, bevelThickness: .069, bevelSize: .07, bevelSegments: 4
  }), 0x9d85ff, 1.655, .297, .893);
  pointer.userData.animated = true;
  return ({ action = 0, time = 0, lines = 7 }, progress) => {
    type(action ? 7 : lines, time, action > 0);
    preview(action, time);
    for (const move of float) move(time, action);
    pointer.scale.setScalar(.78 - .292*action);
    pointer.rotation.z = .075 + .22*Math.sin(progress*pi) + .092*Math.sin(time*1.51);
    pointer.position.set(1.58 - 2.73*action, .28 + .084*Math.sin(time*1.94) + .012*action, .894+1.38*action);
  };
}
