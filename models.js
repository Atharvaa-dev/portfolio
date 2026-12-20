import * as T from './assets/vendor/three.js';

const cream = 0xf8f0e1, sand = 0xcbbb9f, shell = 0xf7ebd7, ink = 0x2a3040;
const orange = 0xff6128, green = 0x8dbf46, darkGreen = 0x427447;
const pi = Math.PI;

function part(parent, shape, material, x, y, z) {
  const obj = new T.Mesh(shape, typeof material === 'number'
    ? new T.MeshStandardMaterial({ color: material }) : material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

function box(parent, color, w, h, d, x, y, z, r = .04, detail = 2) {
  const shape = r ? new T.RoundedBoxGeometry(w, h, d, detail, r) : new T.BoxGeometry(w, h, d);
  return part(parent, shape, color, x, y, z);
}

function cylinder(parent, color, top, bottom, h, x, y, z, sides = 40) {
  return part(parent, new T.CylinderGeometry(top, bottom, h, sides), color, x, y, z);
}

function oval(parent, color, w, h, d, x, y, z) {
  const o = part(parent, new T.SphereGeometry(1, 24, 16), color, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

function cable(parent, color, r, ...points) {
  const curve = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)));
  return part(parent, new T.TubeGeometry(curve, 64, r, 10, false), color, 0, 0, 0);
}

function surface(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

const shade = surface(256, 256, ctx => {
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, a] of [[0, .98], [.34, .84], [.6, .45], [.82, .12], [1, 0]]) {
    gradient.addColorStop(t, 'rgba(52,32,14,' + a + ')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
});

function shadow(parent, x, z, w, d, opacity, y = 0) {
  const m = shade.clone();
  m.opacity = opacity;
  part(parent, new T.PlaneGeometry(w, d), m, x, y, z).rotation.x = -pi / 2;
}

// Combine the stationary opaque parts into a single draw call per model.
function batch(scene) {
  const pieces = [];
  const meshes = [];
  scene.updateMatrixWorld();
  scene.traverse(obj => {
    if (!obj.isMesh || obj.userData.animated || !obj.material.isMeshStandardMaterial) return;
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    geo.applyMatrix4(obj.matrixWorld);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    const base = obj.material.color;
    for (let i = 0; i < colors.length; i += 3) base.toArray(colors, i);
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    pieces.push(geo);
    meshes.push(obj);
  });
  for (const obj of meshes) obj.removeFromParent();
  const solid = part(scene, T.mergeGeometries(pieces), new T.MeshStandardMaterial({
    vertexColors: true, roughness: .72
  }), 0, 0, 0);
  solid.castShadow = solid.receiveShadow = true;
}

function screenMaterial(expression) {
  return surface(900, 650, ctx => {
    const glow = ctx.createRadialGradient(430, 300, 20, 450, 325, 540);
    glow.addColorStop(0, '#203a37');
    glow.addColorStop(.65, '#152525');
    glow.addColorStop(1, '#0c1416');
    ctx.beginPath();
    ctx.roundRect(0, 0, 900, 650, 95);
    ctx.clip();
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 900, 650);
    ctx.shadowColor = '#8eff9e';
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#aeffaf';
    const pixel = (x, y, w, h) => ctx.fillRect(450 + x * 22, 314 + y * 22, w * 22, h * 22);
    for (const x of [-7, 4]) {
      if (expression === 'happy') {
        pixel(x, -6, 3, 2);
        pixel(x - 1, -4, 2, 2);
        pixel(x + 2, -4, 2, 2);
      } else if (expression === 'blink') pixel(x, -3, 3, 1);
      else pixel(x, -6, 3, 6);
    }
    pixel(-5, 3, 2, 2);
    pixel(3, 3, 2, 2);
    pixel(-3, 5, 6, 1.7);
    ctx.fillStyle = '#ffa08a';
    ctx.shadowColor = '#fa8877';
    pixel(-10, 1, 3, 1.5);
    pixel(7, 1, 3, 1.5);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0002';
    for (let y = 0; y < 650; y += 7) ctx.fillRect(0, y, 900, 2);
    const gloss = ctx.createLinearGradient(0, 0, 90, 330);
    gloss.addColorStop(0, '#fcfffe38');
    gloss.addColorStop(1, '#fcfffe00');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(900, 0);
    ctx.quadraticCurveTo(270, 50, 0, 390);
    ctx.fill();
  });
}

function plant(scene, x, z) {
  shadow(scene, x, z, 1.9, 1.8, .3);
  shadow(scene, x, z, 1.1, 1.1, .6);
  cylinder(scene, 0xc74c20, .49, .37, .72, x, .37, z);
  cylinder(scene, 0xf37338, .54, .53, .17, x, .7, z);
  cylinder(scene, 0x733a25, .46, .46, .015, x, .79, z);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const h = .64 + (i % 4) * .18;
    const tilt = .35 + (i % 3) * .42;
    const offset = .44 * Math.sin(tilt);
    const leaf = oval(scene, [darkGreen, 0x659832, 0xa9cb3c, 0x527b27, green][i % 5],
      .185, h / 2, .105, x + Math.sin(a) * offset, .83 + h / 2 * Math.cos(tilt), z + Math.cos(a) * offset);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.set(tilt, a, 0);
  }
}

function computer(scene) {
  shadow(scene, .32, -.45, 7, 5.8, .23);
  shadow(scene, 0, -.35, 5.45, 4.1, .52);
  shadow(scene, 0, -.15, 4.25, 3, .68);
  // Rubber feet, recessed base and split injection-moulded case.
  box(scene, 0x817561, 3.13, .2, 2.17, 0, .1, -.35, .08);
  box(scene, sand, 3.44, .4, 2.54, 0, .29, -.35, .13);
  box(scene, 0xe7d8b8, 3.58, 3.62, 2.28, 0, 2.18, -.73, .23, 5);
  box(scene, 0x847764, 3.54, 3.53, .32, 0, 2.18, .41, .14, 4);
  box(scene, shell, 3.64, 3.68, .72, 0, 2.18, .796, .19, 6);
  // Inset CRT bezel, inner lip and a glowing, animated phosphor screen.
  box(scene, 0xe0cca9, 3.25, 2.51, .34, 0, 2.48, 1.061, .17, 6);
  box(scene, 0x786b5b, 3.09, 2.37, .45, 0, 2.48, 1.027, .22, 6);
  box(scene, 0x101819, 3.01, 2.263, .53, 0, 2.48, 1.013, .265, 6);
  const faces = ['normal', 'blink', 'happy'].map(screenMaterial);
  const display = part(scene, new T.PlaneGeometry(2.79, 2.093), faces[0], 0, 2.48, 1.28);
  display.renderOrder = 1;
  // Drive, square switch, power LED and air vents.
  box(scene, 0xb2a282, 1.53, .17, .04, .708, .86, 1.149, .02);
  box(scene, 0x292723, 1.46, .095, .04, .708, .85, 1.159, .018);
  box(scene, 0xb3a180, .39, .39, .035, -1.304, .847, 1.154, .016);
  box(scene, orange, .295, .29, .108, -1.304, .844, 1.18, .05, 4);
  box(scene, 0x475141, .2, .078, .04, -.86, .77, 1.158);
  box(scene, new T.MeshBasicMaterial({ color: 0xabff7c }), .138, .036, .015, -.86, .77, 1.18);
  for (let i = 0; i < 10; i++) {
    const z = -1.52 + i * .156;
    box(scene, 0x574b3d, .035, .67, .076, 1.789, 3.27, z, .016);
    box(scene, 0x756853, .035, .29, .072, 1.789, .86, z, .016);
  }
  for (let i = 0; i < 8; i++) {
    box(scene, 0x887a63, .85, .022, .061, .91, 3.99, -1.53 + i * .147, .009);
  }
  // Mechanical keyboard with staggered rows.
  const keys = new T.Group();
  keys.position.set(.03, 0, 2.14);
  keys.rotation.y = .038;
  scene.add(keys);
  shadow(keys, .08, 0, 5, 2.45, .39);
  shadow(keys, 0, 0, 4.39, 1.56, .52);
  box(keys, 0xb29c7c, 3.56, .155, 1.28, 0, .091, 0, .07);
  box(keys, shell, 3.61, .182, 1.32, 0, .18, 0, .086, 3);
  box(keys, 0x625747, 3.39, .047, 1.133, 0, .264, 0);
  const layout = [[1,1,1,1,1,1,1,1,1,1,1,2], [1.5,1,1,1,1,1,1,1,1,1,1,1.5],
    [2,1,1,1,1,1,1,1,1,1,2], [1.25,1.25,1,5,1,1,1,1.5]];
  layout.forEach((row, j) => {
    let left = -6.5;
    row.forEach((units, i) => {
      let color = units === 1 || units === 5 ? cream : sand;
      if ((!i && !j) || (i === row.length - 1 && j === 2)) color = orange;
      const x = (left + units / 2) * .256;
      const z = (j - 1.5) * .272;
      box(keys, color, units * .256 - .03, .144, .238, x, .348, z, .03, 1);
      left += units;
    });
  });
  cable(scene, 0x91836b, .038, [-.88,.16,1.58],[-1,.12,1.32],[-.81,.116,.86]);
  // A loop of cord behind the mouse.
  cable(scene, 0x756750, .036, [1.5,.16,-.89],[2.74,.055,-1.16],[3.18,.06,-.74],
    [3,.05,-.2],[2.18,.05,.43],[2.16,.06,.95],[2.52,.115,1.48]);
  const mouse = new T.Group();
  scene.add(mouse);
  mouse.position.set(2.55, 0, 1.97);
  mouse.rotation.y = .085;
  shadow(mouse, .06, 0, 1.46, 1.84, .34);
  shadow(mouse, 0, 0, .99, 1.32, .52);
  box(mouse, 0xb5a386, .74, .22, 1.025, 0, .136, 0, .11, 5);
  box(mouse, cream, .74, .32, 1.02, 0, .218, .015, .16, 6);
  box(mouse, sand, .573, .06, .286, 0, .376, -.216, .03);
  plant(scene, -2.89, -.03);
  return expression => { display.material = faces[expression]; };
}

function campus(scene) {
  const roof = 0x3e6084, brick = 0xe98057;
  shadow(scene, .15, 0, 9.2, 6.7, .29);
  shadow(scene, 0, 0, 7.4, 4.45, .34);
  box(scene, 0x538455, 6.45, .31, 3.47, 0, .17, 0, .15, 4);
  box(scene, 0x9ccc66, 6.51, .17, 3.54, 0, .33, 0, .08, 4);
  box(scene, cream, 1.35, .04, 1.7, 0, .42, .93);
  // Matching wings with two rows of recessed windows.
  for (const side of [-1, 1]) {
    const x = 1.48 * side;
    box(scene, brick, 1.96, 1.72, 1.58, x, 1.28, -.32, .06);
    box(scene, shell, 2.08, .16, 1.73, x, .5, -.32);
    box(scene, cream, 2.08, .12, 1.73, x, 2.09, -.32);
    box(scene, roof, 2.15, .25, 1.83, x, 2.238, -.32, .08);
    for (const y of [.9, 1.65]) {
      for (let i = 0; i < 3; i++) {
        const dx = (.98 + i * .565) * side;
        box(scene, cream, .39, .565, .11, dx, y, .486);
        box(scene, 0x365472, .27, .448, .103, dx, y, .512);
        box(scene, cream, .42, .077, .155, dx, y - .24, .47);
      }
      for (const z of [-.65, -.01]) {
        box(scene, cream, .12, .565, .4, 2.46 * side, y, z);
        box(scene, roof, .1, .451, .29, 2.495 * side, y, z);
      }
    }
    // Trees and low shrubs along the entrance.
    const tx = 2.69 * side;
    shadow(scene, tx, .89, 1.55, 1.1, .3, .417);
    cylinder(scene, 0x805337, .078, .1, .8, tx, .82, .86);
    oval(scene, side === 1 ? 0x559e50 : 0x7fb23f, .463, .742, .455, tx, 1.58, .86);
    for (let i = 0; i < 4; i++) {
      oval(scene, i % 2 ? 0x7ebd46 : 0x499552, .24, i % 2 ? .22 : .297, .24,
        (1.08 + i * .321) * side, .543, .93);
    }
  }
  // Clock tower and flag.
  box(scene, cream, 1.58, 2.984, 1.978, 0, 1.92, -.135, .09);
  box(scene, 0x35516c, .95, 1.32, .1, 0, 1.166, .87);
  box(scene, 0x814930, .81, 1.18, .1, 0, 1.129, .896);
  box(scene, sand, .044, 1.119, .04, 0, 1.124, .96);
  box(scene, cream, 1.76, .16, 2.15, 0, 1.96, -.11);
  box(scene, roof, 1.82, .21, 2.19, 0, 3.42, -.12);
  cylinder(scene, roof, .38, 1.23, .647, 0, 3.83, -.12, 4).rotation.y = pi / 4;
  cylinder(scene, ink, .575, .575, .15, 0, 2.692, .92).rotation.x = pi / 2;
  cylinder(scene, 0xffffff, .484, .484, .17, 0, 2.692, .941).rotation.x = pi / 2;
  const hand = new T.Group();
  hand.position.set(0, 2.692, 1.057);
  scene.add(hand);
  box(hand, ink, .061, .38, .07, 0, .145, 0).userData.animated = true;
  box(scene, ink, .28, .07, .073, .091, 2.638, 1.061).rotation.z = -.53;
  cylinder(scene, ink, .032, .032, .88, 0, 4.495, -.125);
  const flag = box(scene, orange, .732, .383, .09, .387, 4.714, -.125);
  flag.userData.animated = true;
  return (_, progress) => {
    hand.rotation.z = -progress * 2 * pi;
    flag.rotation.y = Math.sin(progress * 4 * pi) * .35;
  };
}

function editor(scene) {
  const purple = 0xa292f2;
  shadow(scene, .18, 0, 8.2, 4.5, .32);
  shadow(scene, 0, .1, 6.7, 2.36, .32);
  const win = new T.Group();
  scene.add(win);
  win.position.y = 2.152;
  win.rotation.z = -.056;
  box(win, purple, 5.04, 3.89, .57, .49, .29, -.601, .24, 5);
  box(win, cream, 5.32, 4.02, .526, 0, 0, 0, .219, 5);
  box(win, ink, 5.044, 3.171, .2, 0, -.286, .242, .1, 4);
  for (let i = 0; i < 3; i++) {
    cylinder(win, [orange, 0xffbe38, green][i], .122, .122, .132, -2.13 + .372 * i, 1.594, .274)
      .rotation.x = pi / 2;
  }
  box(win, sand, 2.812, .167, .078, .658, 1.597, .272);
  const lines = [[.77, 1.09], [.569, 1.24], [1.34, .77], [.71], [.549, 1.513], [1.369, .425], [.88]];
  lines.forEach((line, i) => {
    let x = i % 3 === 0 ? -1.732 : -1.387;
    box(win, 0x6e7789, .183, .125, .087, -2.125, .8 - i * .354, .35);
    line.forEach((width, j) => {
      box(win, [0xff8052, 0xffda8e, 0x70d3b7, purple][(i + j) % 4], width, .141, .096,
        x + width / 2, .8 - i * .354, .353);
      x += width + .17;
    });
  });
  // Raised code glyph on a floating keycap.
  const key = new T.Group();
  scene.add(key);
  key.position.set(-2.46, 3.09, 1.01);
  key.rotation.z = .16;
  box(key, orange, 1.89, 1.48, .472, 0, 0, 0, .206, 5);
  for (const side of [-1, 1]) {
    for (const i of [-1, 1]) {
      box(key, cream, .446, .142, .131, .5 * side, i * .124, .27).rotation.z = -side * i * .754;
    }
  }
  box(key, cream, .132, .929, .154, 0, 0, .272).rotation.z = -.307;
  const cursor = new T.Shape();
  cursor.moveTo(0, 1.98);
  for (const [x, y] of [[.028,.189],[.504,.572],[.869,-.04],[1.16,.13],[.811,.739],[1.47,.839],[0,1.98]]) {
    cursor.lineTo(x, y);
  }
  const pointer = part(scene, new T.ExtrudeGeometry(cursor, {
    depth: .25, bevelThickness: .069, bevelSize: .07, bevelSegments: 4
  }), 0x9d85ff, 1.655, .297, .893);
  pointer.userData.animated = true;
  return (_, progress) => {
    pointer.rotation.z = .075 + .22 * Math.sin(progress * pi);
    pointer.position.x = 1.655 - 1.3 * Math.sin(progress * pi / 2);
    pointer.position.y = .297 + .82 * Math.sin(progress * pi / 2);
  };
}

function dashboard(scene) {
  shadow(scene, 0, .15, 8.25, 4.9, .34);
  shadow(scene, 0, 0, 6.47, 2.36, .44);
  box(scene, 0x37385e, 5.89, .38, 2.2, 0, .29, 0, .18, 4);
  box(scene, cream, 5.48, 3.94, .52, 0, 2.27, -.54, .24, 5);
  box(scene, 0x322e58, 5.02, 3.27, .24, 0, 2.34, -.277, .12, 5);
  for (let i = 0; i < 4; i++) {
    box(scene, 0x65648c, 4.58, .043, .058, 0, 1.18 + i * .703, -.15, .02);
  }
  const bars = [1.03,1.94,1.47,2.62,3.13].map((height, i) => {
    const color = [0xff8651, 0xad9aff, 0x7ed8c3, 0xffbe47, 0xff6633][i];
    const bar = box(scene, color, .678, height, .65, (i - 2) * .93, .49 + height / 2, .312, .117, 4);
    bar.userData.animated = true;
    return { bar, height };
  });

  // Raised doughnut chart with independent sectors.
  const chart = new T.Group();
  chart.rotation.set(.09, .02, .328);
  chart.position.set(-2.35, 3.2, .691);
  scene.add(chart);
  const sectors = [[0, .46, 0xff6939], [.46, .72, 0x9889f2], [.72, 1, 0x69d3b3]];
  for (const [start, end, color] of sectors) {
    const a = start * 2 * pi, b = end * 2 * pi - .12;
    const arc = new T.Shape();
    arc.absarc(0, 0, 1.218, a, b, false);
    arc.absarc(0, 0, .595, b, a, true);
    arc.closePath();
    part(chart, new T.ExtrudeGeometry(arc, {
      depth: .34, bevelThickness: .044, bevelSize: .03, bevelSegments: 4
    }), color, 0, 0, 0);
  }
  return (_, progress) => {
    bars.forEach(({ bar, height }, i) => {
      const t = Math.max(0, Math.min(1, 1 + progress * 1.8 - .05 * i));
      bar.scale.y = .24 + .76 * (1 - (1 - t) ** 3);
      bar.position.y = .49 + height * bar.scale.y / 2;
    });
  };
}

function rocket(scene) {
  const ship = new T.Group();
  ship.rotation.z = -.72;
  scene.add(ship);
  oval(ship, cream, 1.08, 1.97, 1.08, 0, .21, 0);
  cylinder(ship, orange, .79, .97, .44, 0, 1.46, 0);
  cylinder(ship, orange, .26, .79, .806, 0, 2.083, 0);
  oval(ship, orange, .263, .334, .263, 0, 2.42, 0);
  cylinder(ship, 0x34405a, .829, .61, .664, 0, -1.38, 0);
  cylinder(ship, orange, .65, .77, .303, 0, -1.742, 0);
  for (const side of [-1,1]) {
    oval(ship, orange, .5, 1.12, .52, side * .98, -1.025, 0).rotation.z = side * .437;
  }
  cylinder(ship, 0x26324c, .666, .666, .26, 0, .229, .974).rotation.x = pi / 2;
  cylinder(ship, 0x64c6df, .48, .48, .292, 0, .229, 1.004).rotation.x = pi / 2;
  oval(ship, 0xffffff, .127, .15, .055, -.119, .396, 1.15);
  const flame = oval(ship, 0xffac27, .419, .815, .39, 0, -2.265, 0);
  flame.userData.animated = true;
  return (_, progress) => {
    flame.scale.y = .815 + .207 * Math.sin(progress * pi * 10);
  };
}

const views = {
  rocket: { make: rocket, height: 6.88, pitch: .21, yaw: .285, target: [0, 0, 0] },
  dashboard: { make: dashboard, height: 6.32, pitch: .29, yaw: -.38, target: [0, 2.16, 0] },
  campus: { make: campus, height: 6.15, pitch: .324, yaw: .453, target: [0, 2.14, 0] },
  editor: { make: editor, height: 6.15, pitch: .26, yaw: -.41, target: [0, 2.14, 0] },
  computer: { make: computer, height: 6.27, pitch: .345, yaw: .48, target: [0, 1.84, .18] },
};

// One shared renderer. Each canvas keeps its last frame while offscreen or idle.
export function createRenderer() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

export function makeModel(renderer, name) {
  const view = views[name];
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 3, -3, .1, 60);
  const target = new T.Vector3(...view.target);
  const animate = view.make(scene);
  batch(scene);
  const key = new T.DirectionalLight(0xfff9ed, 2.08);
  key.position.set(-5, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
  key.shadow.normalBias = .017;
  key.shadow.bias = -.00035;
  const rim = new T.DirectionalLight(0xfff8f0, 1.17);
  rim.position.set(2, 5, -4);
  scene.add(key, rim, new T.HemisphereLight(0xf6f9ff, 0xffdec9, 1.58));
  let first = true;
  return (ctx, yaw = 0, pitch = 0, face = 0, progress = 0) => {
    const { width, height } = ctx.canvas;
    const angle = yaw + view.yaw;
    const elevation = view.pitch + pitch;
    const radius = 15 * Math.cos(elevation);
    camera.position.set(radius * Math.sin(angle), 15 * Math.sin(elevation), radius * Math.cos(angle)).add(target);
    camera.lookAt(target);
    camera.top = view.height / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    animate(face, progress);
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
      renderer.setSize(width, height, false);
    }
    renderer.shadowMap.needsUpdate = first;
    renderer.render(scene, camera);
    first = false;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(renderer.domElement, 0, 0);
  };
}
