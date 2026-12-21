import * as T from './assets/vendor/three.js';
import { batch, box, cylinder, oval, part, shadow } from './parts.js';
import { developer } from './developer.js';

const cream = 0xf8f0e1, sand = 0xcbbb9f, shell = 0xf7ebd7, ink = 0x2a3040;
const orange = 0xff6128, green = 0x8dbf46;
const pi = Math.PI;

function campus(scene) {
  const roof = 0x3e6084, brick = 0xe98057;
  shadow(scene, .15, 0, 9.2, 6.7, .29);
  shadow(scene, 0, 0, 7.4, 4.45, .34);
  box(scene, 0x538455, 6.45, .31, 3.47, 0, .17, 0, .15, 4);
  box(scene, 0x9ccc66, 6.51, .17, 3.54, 0, .33, 0, .08, 4);
  box(scene, cream, 1.35, .04, 1.7, 0, .42, .93);
  const windows = new T.Group();
  scene.add(windows);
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
        box(windows, 0x365472, .27, .448, .103, dx, y, .512);
        box(scene, cream, .42, .077, .155, dx, y - .24, .47);
      }
      for (const z of [-.65, -.01]) {
        box(scene, cream, .12, .565, .4, 2.46 * side, y, z);
        box(windows, roof, .1, .451, .29, 2.495 * side, y, z);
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
  // One emissive material lets the whole building light up together.
  const panes = batch(windows).material;
  panes.emissive.set(0xffb648);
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
  return ({ action = 0 }, progress) => {
    panes.emissiveIntensity = action * 1.54;
    hand.rotation.z = -(progress + action * 1.5) * 2 * pi;
    flag.rotation.y = Math.sin((progress + action) * 4 * pi) * .35;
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
  const code = new T.Group();
  win.add(code);
  const lines = [[.77, 1.09], [.569, 1.24], [1.34, .77], [.71], [.549, 1.513], [1.369, .425], [.88]];
  lines.forEach((line, i) => {
    let x = i % 3 === 0 ? -1.732 : -1.387;
    box(code, 0x6e7789, .183, .125, .087, -2.125, .8 - i * .354, .35);
    line.forEach((width, j) => {
      box(code, [0xff8052, 0xffda8e, 0x70d3b7, purple][(i + j) % 4], width, .141, .096,
        x + width / 2, .8 - i * .354, .353);
      x += width + .17;
    });
  });
  batch(code);
  // The sketch grows out of the editor when the visitor presses Run.
  const sketch = new T.Group();
  const palette = [0xffb641, 0x9984f5, 0x54d7ac, 0xf5eddc, 0xff7144, 0xfabe51, 0xfc743c, 0x69d6cc];
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? .43 : -.43;
    const y = i & 2 ? .43 : -.43;
    const z = i & 4 ? .43 : -.43;
    box(sketch, palette[i], .824, .824, .824, x, y, z, .135, 3);
  }
  batch(sketch);
  win.add(sketch);
  sketch.position.set(-.265, .018, 1.86);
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
  return ({ action = 0, time = 0 }, progress) => {
    code.visible = action < .5;
    code.scale.x = Math.max(.001, 1 - action * 2);
    sketch.visible = action > .36;
    sketch.scale.setScalar(Math.max(.001, (action - .36) / .71));
    sketch.rotation.set(.35 + .14 * Math.sin(time * 2), .3 + time, .24);
    pointer.scale.setScalar(1 - .4 * action);
    progress *= 1 - action;
    pointer.rotation.z = .075 + .22 * Math.sin(progress * pi);
    pointer.position.x = 1.655 - 1.3 * Math.sin(progress * pi / 2);
    pointer.position.y = .297 + .82 * Math.sin(progress * pi / 2);
  };
}

export function rocket(scene, riding = false) {
  const ship = new T.Group();
  if (riding) {
    ship.rotation.set(1.42, pi/2, 0);
    ship.position.set(0, .738, .106);
    ship.scale.set(.796, 1.198, .796);
  } else ship.rotation.z = -.72;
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
  campus: { make: campus, height: 6.15, pitch: .324, yaw: .453, target: [0, 2.14, 0] },
  editor: { make: editor, height: 6.15, pitch: .26, yaw: -.41, target: [0, 2.14, 0] },
  developer: { make: developer, height: 7.42, pitch: .182, yaw: .686, target: [0, 3.01, .193] },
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
  const view = typeof name === 'string' ? views[name] : name;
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
  const sky = new T.HemisphereLight(0xf6f9ff, 0xffdec9, 1.58);
  scene.add(key, rim, sky);
  const daylight = key.color.clone();
  const moonlight = new T.Color(0x9796ff);
  if (name === 'developer' || view.rider) {
    key.position.set(-3, 7, 8);
    const fill = new T.DirectionalLight(0xfff0ec, 1.03);
    fill.position.set(5, 3, 3);
    scene.add(fill);
    rim.position.set(1, 4, -6);
    rim.intensity = 2.77;
  }
  let first = true;
  return (ctx, yaw = 0, pitch = 0, pose = {}, progress = 0) => {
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
    animate(pose, progress);
    if (name === 'campus') {
      const night = pose.action || 0;
      key.color.copy(daylight).lerp(moonlight, night);
      sky.intensity = 1.58 - night * 1.06;
    }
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
