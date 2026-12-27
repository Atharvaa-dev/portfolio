import * as T from './assets/vendor/three.js';
import { batch, box, cylinder, oval, shadow, lightMeshes } from './parts.js';
import { editor } from './editor.js';
import { developer } from './developer.js';

const cream = 0xf8f0e1, sand = 0xcbbb9f, shell = 0xf7ebd7, ink = 0x2a3040;
const orange = 0xff6128;
const pi = Math.PI;

// Swing the arms from the shoulders and the opposite legs from the hips.
function student(scene, shirt, hair, skin, x, z, offset) {
  const body = new T.Group();
  const coat = new T.Group();
  cylinder(coat, shirt, .083, .105, .192, 0, .262, 0, 10);
  box(coat, ink, .16, .17, .09, 0, .27, -.094, .038, 1);
  cylinder(coat, skin, .107, .097, .15, 0, .421, 0, 12);
  cylinder(coat, hair, .084, .122, .086, 0, .501, -.012, 12);
  box(coat, hair, .18, .09, .09, 0, .438, -.071, .03, 1);
  batch(coat).castShadow = false;
  body.add(coat);
  const limbs = [-1, 1].map(sign => {
    const leg = new T.Group();
    cylinder(leg, ink, .041, .034, .165, sign*.05, -.077, 0, 8);
    box(leg, cream, .076, .047, .116, sign*.05, -.15, .016, .017, 1);
    const arm = new T.Group();
    cylinder(arm, shirt, .038, .032, .122, -sign*.106, -.045, 0, 8);
    cylinder(arm, skin, .03, .028, .06, -sign*.106, -.126, 0, 8);
    batch(arm).castShadow = batch(leg).castShadow = false;
    body.add(leg, arm);
    return stride => {
      leg.rotation.x = sign*.56*stride;
      leg.position.y = .174*Math.cos(leg.rotation.x);
      arm.rotation.x = sign*.42*stride;
      arm.position.y = .314 + coat.position.y;
    };
  });
  body.scale.setScalar(1.256);
  shadow(body, 0, 0, .67, .43, .45, .007);
  scene.add(body);
  return time => {
    const t = time + offset;
    const path = Math.sin(t*.69);
    const speed = Math.cos(t*.69);
    const stride = Math.sin(8*path) * Math.min(1, Math.abs(speed)*4);
    body.position.set(x + path*.83, .427, z);
    body.rotation.y = Math.atan(6*speed);
    coat.position.y = -.017*stride*stride;
    for (const swing of limbs) swing(stride);
  };
}

function campus(scene) {
  const roof = 0x3e6084, brick = 0xe98057;
  shadow(scene, .15, .56, 9.2, 7.9, .29);
  shadow(scene, 0, .56, 7.4, 5.8, .34);
  box(scene, 0x538455, 6.45, .31, 4.63, 0, .17, .58, .15, 4);
  box(scene, 0x9ccc66, 6.51, .17, 4.7, 0, .33, .58, .08, 4);
  box(scene, cream, 1.51, .021, 2.23, 0, .418, 1.81, .01);
  box(scene, cream, 5.94, .017, .67, 0, .418, 1.57, .007);
  const windows = Array.from({ length: 6 }, () => new T.Group());
  const gates = [], trees = [];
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
        box(windows[side === 1 ? i+3 : 2-i], 0x365472, .27, .448, .103, dx, y, .512);
        box(scene, cream, .42, .077, .155, dx, y - .24, .47);
      }
      for (const z of [-.65, -.01]) {
        box(scene, cream, .12, .565, .4, 2.46 * side, y, z);
        box(windows[side === 1 ? 5 : 0], roof, .1, .451, .29, 2.495 * side, y, z);
      }
    }
    // Trees and low shrubs along the entrance.
    const tx = 2.69 * side;
    shadow(scene, tx, .89, 1.55, 1.1, .3, .417);
    const tree = new T.Group();
    cylinder(tree, 0x805337, .078, .1, .84, 0, .4, 0, 12);
    oval(tree, side === 1 ? 0x559e50 : 0x79af36, .463, .742, .455, 0, 1.16, 0);
    oval(tree, 0x93be37, .27, .416, .3, -.267 * side, .91, .134);
    batch(tree).castShadow = false;
    tree.position.set(tx, .42, .86);
    scene.add(tree);
    trees.push(tree);

    // Two hinged ironwork gates. Open toward the front edge of the path.
    const gate = new T.Group();
    for (let i = 0; i < 6; i++) {
      const h = .53 + i*.03;
      const dx = -side*(.051 + i*.124);
      box(gate, ink, .038, h, .041, dx, h/2, 0, 0);
      cylinder(gate, 0xffba38, .008, .046, .087, dx, h+.022, 0, 6);
    }
    for (const y of [.113, .445]) {
      box(gate, ink, .736, .048, .059, -.364*side, y, 0, .016, 1);
    }
    batch(gate).castShadow = false;
    gate.position.set(.743*side, .452, 2.182);
    scene.add(gate);
    gates.push(gate);
    box(scene, brick, .253, .817, .27, .86*side, .821, 2.182);
    box(scene, cream, .333, .118, .347, .86*side, 1.239, 2.182);
    oval(scene, 0xffbe38, .087, .087, .087, .86*side, 1.37, 2.182);
    box(scene, brick, 1.53, .282, .22, 1.747*side, .554, 2.182);
    box(scene, cream, 1.58, .078, .28, 1.757*side, .709, 2.182);
    oval(scene, 0x559d45, .4, .32, .32, 2.613*side, .597, 2.177);
    for (let i = 0; i < 4; i++) {
      oval(scene, i % 2 ? 0x7ebd46 : 0x499552, .24, i % 2 ? .22 : .297, .24,
        (1.08 + i * .321) * side, .543, .93);
    }
  }
  // Glazed entrance doors, brass handles and wall lights stay visible
  // when the camera moves from the gate toward the clock tower.
  for (const side of [-1, 1]) {
    const glass = windows[side === 1 ? 3 : 2];
    box(glass, 0x3f6083, .268, .462, .031, side*.204, 1.397, .954, .015, 1);
    box(scene, 0x9d583b, .269, .316, .031, side*.204, .745, .954, .016, 1);
    box(scene, 0xfcb73b, .04, .177, .054, side*.083, 1.016, .974, .019, 1);
    box(scene, ink, .167, .256, .092, side*.629, 1.466, .895, .03, 1);
    box(glass, 0xffda89, .104, .169, .103, side*.629, 1.466, .945, .028, 1);
  }
  const panes = windows.map(group => {
    const material = batch(group).material;
    material.emissive.set(0xffac35);
    scene.add(group);
    return material;
  });
  const walkers = [
    student(scene, orange, 0x322431, 0xc77d50, -1.84, 1.55, .36),
    student(scene, 0x775cd9, ink, 0xffb783, 1.84, 1.6, 3.8)
  ];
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
  for (let i = 0; i < 12; i++) {
    const a = i*pi/6;
    box(scene, roof, .031, .072, .015, -.413*Math.sin(a), 2.692+.413*Math.cos(a), 1.031, 0).rotation.z = a;
  }
  const hands = [.36, .24].map((length, i) => {
    const hand = new T.Group();
    box(hand, ink, .049+i*.018, length+.046, .034, 0, length/2-.023, 0).userData.animated = true;
    hand.position.set(0, 2.692, 1.06+i*.032);
    scene.add(hand);
    return hand;
  });
  oval(scene, orange, .058, .058, .046, 0, 2.692, 1.126);
  cylinder(scene, ink, .032, .032, .88, 0, 4.495, -.125);
  const flag = new T.Group();
  flag.position.set(0, 4.714, -.125);
  scene.add(flag);
  box(flag, orange, .732, .383, .09, .387, 0, 0).userData.animated = true;
  return ({ action = 0, time = 0, gate = 1, visit = 0 }) => {
    panes.forEach((pane, index) => {
      const t = Math.max(0, Math.min(1, (action - index*.135)*3.1));
      pane.emissiveIntensity = 1.85*t*t*(3-2*t);
    });
    const opening = Math.max(gate, visit);
    gates[0].rotation.y = -1.47*opening;
    gates[1].rotation.y = 1.47*opening;
    trees.forEach((tree, i) => { tree.rotation.z = .077*Math.sin(time*1.77 + i*1.48); });
    for (const walk of walkers) walk(time);
    hands[0].rotation.z = -1.05 - time*.49;
    hands[1].rotation.z = 1.05 - time*.49/12;
    flag.rotation.y = Math.sin(time*2.64)*.38;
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
  return (pose, progress) => {
    flame.visible = pose.item !== 'trophy';
    flame.scale.y = .815 + .207 * Math.sin(progress * pi * 10);
  };
}

const views = {
  rocket: { make: rocket, height: 6.88, pitch: .21, yaw: .285, target: [0, 0, 0] },
  campus: { make: campus, height: 6.76, pitch: .32, yaw: .423, target: [0, 2.05, .36] },
  editor: { make: editor, height: 6.15, pitch: .26, yaw: -.41, target: [0, 2.14, 0] },
  developer: { make: developer, height: 7.42, pitch: .182, yaw: .686, target: [0, 3.01, .193] },
};

// One shared renderer. Each canvas keeps its last frame while offscreen or idle.
export function createRenderer(economy = false) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: !economy, alpha: true, powerPreference: 'low-power' });
  // Ground and contact shadows come from the meshes even without a shadow map.
  renderer.shadowMap.enabled = !economy;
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
  const resolution = lightMeshes || name === 'campus' || name === 'editor' ? 512 : 1024;
  key.shadow.mapSize.set(resolution, resolution);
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
  let display;
  if (name === 'developer') {
    // The cool spill from the screen falls off before it reaches the floor.
    display = new T.PointLight(0xa9caff, 1.6, 3.7, 2);
    display.position.set(.02,3.65,1.998);
    scene.add(display);
  }
  let first = true;
  function render(width, height, yaw = 0, pitch = 0, pose = {}, progress = 0) {
    const zoom = pose.screen || 0;
    const close = zoom*zoom*(3 - 2*zoom);
    const visit = pose.visit || 0;
    if (name === 'campus') target.set(0, view.target[1] - .52*visit, view.target[2] + .54*visit);
    const angle = (yaw*(1-close) + view.yaw + 1.529*close)*(1-visit);
    const elevation = (view.pitch + pitch + .245*close)*(1-.83*visit);
    const radius = 15 * Math.cos(elevation);
    camera.position.set(radius * Math.sin(angle), 15 * Math.sin(elevation), radius * Math.cos(angle)).add(target);
    if (display) {
      const night = pose.night || 0;
      key.intensity = 2.14 - night*.83;
      sky.intensity = 1.56 - night*.48;
      rim.color.setRGB(1-.45*night, .879-.364*night, .76+.24*night);
      display.intensity = 1.6 + night*2.52 + (pose.type || 0)*.41;
      // Dolly into the gap over the shoulder while keeping the keyboard in frame.
      target.set(view.target[0], view.target[1] + close*.30, view.target[2] + close*1.59);
    }
    camera.lookAt(target);
    camera.top = (view.height - close*4.29 - visit*4.37) / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    animate(pose, progress);
    if (name === 'campus') {
      const night = pose.action || 0;
      key.color.copy(daylight).lerp(moonlight, night);
      sky.intensity = 1.58 - night * 1.06;
      rim.intensity = 1.17 - night*.61;
    }
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
      renderer.setSize(width, height, false);
    }
    renderer.shadowMap.needsUpdate = first;
    renderer.render(scene, camera);
    first = false;
    return renderer.domElement;
  }

  // Keep a synchronous drawing entry point for the offline rider artwork.
  function draw(ctx, ...args) {
    const { width, height } = ctx.canvas;
    render(width, height, ...args);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(renderer.domElement, 0, 0);
  }
  draw.render = render;
  draw.prepare = () => renderer.compileAsync(scene, camera);
  return draw;
}
