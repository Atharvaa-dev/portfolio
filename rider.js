// Source for the small 3D poses used by the scroll animation.
// Render once, then reuse the frames while the browser moves the rider.
import * as T from './assets/vendor/three.js';
import { batch, box, part } from './parts.js';
import { developer } from './developer.js';
import { makeModel, rocket } from './models.js';

function prop(group, name) {
  const ivory = 0xfff3e2, orange = 0xff6025, purple = 0x7860eb;
  if (name === 'projects') {
    box(group, orange, 2.084, 1.66, .406, 0, 0, 0, .202, 4);
    for (const s of [-1,1]) {
      for (const j of [-1,1]) {
        box(group, ivory, .546, .162, .109, s * .544, j * .134, .202).rotation.z = -.738 * s * j;
      }
    }
    box(group, ivory, .146, 1.065, .084, 0, 0, .21).rotation.z = -.289;
  } else if (name === 'skills') {
    for (let i = 0; i < 3; i++) {
      box(group, [purple, 0x45c89e, 0xffad38][i], 1.55, .446, 1.55, 0, (i-1) * .567, 0, .166)
        .rotation.y = -.47;
    }
  } else if (name === 'contact') {
    box(group, orange, 2.187, 1.606, .416, 0, 0, 0, .161);
    for (const s of [-1,1]) {
      box(group, ivory, 1.21, .173, .118, s*.456, .159, .215).rotation.z = .611*s;
    }
  } else if (name === 'night') {
    const crescent = new T.Shape();
    crescent.moveTo(-.32, .97);
    crescent.bezierCurveTo(-1.65, .27, -.56, -1.65, .76, -.47);
    crescent.bezierCurveTo(-.05, -.65, -.69, .35, -.32, .97);
    part(group, new T.ExtrudeGeometry(crescent, { depth: .22, bevelThickness: .073,
      bevelSize: .085, bevelSegments: 4 }), 0xffbd25, 0, 0, 0);
  } else if (name === 'sketch') {
    const palette = [0xffad38, 0x7b67e3, 0x52cbae, 0xfff1d8, orange, 0xfabe51, 0xfa6c38, 0x62ccce];
    for (let i = 0; i < 8; i++) {
      box(group, palette[i], .798,.798,.798, i&1 ? .41 : -.41, i&2 ? .41 : -.41, i&4 ? .41 : -.41, .134);
    }
  }
}

const frames = [
  { x: -.46, y: .31 }, { wave: .61 }, { wave: 1, swing: -1 }, { wave: 1 }, { wave: 1, swing: 1 },
  ...['projects', 'night', 'sketch', 'skills', 'contact'].map(item => ({ item, x: -.9, y: -.29 })),
  { x: -.8, blink: true }, { x: .78, y: .19 }
];

function rider(scene) {
  const animate = developer(scene, true);
  const fire = rocket(scene, true);
  const props = new Map();
  for (const { item } of frames) {
    if (!item) continue;
    const group = new T.Group();
    prop(group, item);
    batch(group);
    group.position.set(-.944, 4.262, 2.124);
    group.rotation.set(.252, 1.039, .186, 'YXZ');
    if (item === 'sketch') group.rotation.set(.465, .438, .084);
    scene.add(group);
    props.set(item, group);
  }
  return pose => {
    animate(pose);
    fire(pose, pose.wave ? .044 : -.04);
    for (const [item, group] of props) group.visible = item === pose.item;
  };
}

// Call renderPoses() from a local preview to regenerate assets/rider.webp.
export function renderPoses(renderer, size = 320) {
  const draw = makeModel(renderer, {
    make: rider, rider: true, height: 8.21, pitch: .142, yaw: 1.183, target: [0, 2.983, .047]
  });
  const cell = document.createElement('canvas');
  cell.width = cell.height = size;
  const sheet = document.createElement('canvas');
  sheet.width = 4 * size;
  sheet.height = 3 * size;
  const ctx = sheet.getContext('2d');
  frames.forEach((pose, i) => {
    draw(cell.getContext('2d'), 0, 0, pose);
    ctx.drawImage(cell, i%4 * size, Math.floor(i/4) * size);
  });
  return sheet;
}
