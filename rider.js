// Source for the small 3D poses used by the scroll animation.
// Render once, then reuse the frames while the browser moves the rider.
import * as T from './assets/vendor/three.js';
import { batch, box, cylinder, oval, part } from './parts.js';
import { developer } from './developer.js';
import { makeModel, rocket } from './models.js';

function prop(group, name) {
  const ivory = 0xfff3e2, orange = 0xff6025, purple = 0x7860eb;
  if (name === 'web') {
    box(group, 0x383450, 2.24, 1.7, .42, 0, 0, 0, .19);
    box(group, ivory, 2.02, 1.12, .16, 0, -.171, .2, .07);
    for (let i = 0; i < 3; i++) {
      oval(group, [orange, 0xffbd36, 0x65e694][i], .09, .09, .058, -.817+i*.264, .589, .222);
    }
    box(group, purple, .672, .793, .12, -.505, -.17, .32, .07);
    for (const [i, w] of [.78, .64, .4].entries()) {
      box(group, i === 2 ? orange : 0x524167, w, .132, .08, .053 + w/2, .092-i*.249, .31);
    }
  } else if (name === 'chat') {
    box(group, purple, 2.23, 1.45, .56, 0, .16, 0, .272, 4);
    box(group, purple, .604, .604, .38, -.454, -.47, .025, .077).rotation.z = .785;
    for (let i = -1; i <= 1; i++) oval(group, ivory, .162, .162, .113, i*.53, .165, .26);
  } else if (name === 'trophy') {
    const gold = 0xffb328;
    cylinder(group, gold, .748, .452, .868, 0, .471, 0);
    cylinder(group, 0xffd652, .801, .798, .146, 0, .927, 0);
    oval(group, gold, .46, .322, .46, 0, .102, 0);
    cylinder(group, gold, .125, .179, .538, 0, -.348, 0);
    cylinder(group, 0xffc842, .288, .52, .211, 0, -.607, 0);
    box(group, 0x383450, 1.24, .33, .848, 0, -.862, 0, .086);
    box(group, gold, .609, .155, .08, 0, -.843, .418, .035);
    for (const side of [-1,1]) {
      const points = [[.635,.735],[1.014,.71],[.966,.308],[.469,.123]];
      const line = new T.CatmullRomCurve3(points.map(([x,y]) => new T.Vector3(x*side,y,0)));
      part(group, new T.TubeGeometry(line, 18, .092, 8), gold, 0, 0, 0);
    }
  } else if (name === 'projects') {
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
  { x: -.8, blink: true }, { x: .78, y: .19 },
  ...['web', 'chat', 'trophy'].map(item => ({ item, x: -.82, y: -.27 })),
  { x: -.6, y: -.91, blink: true }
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
  sheet.height = 4 * size;
  const ctx = sheet.getContext('2d');
  frames.forEach((pose, i) => {
    draw(cell.getContext('2d'), 0, 0, pose);
    ctx.drawImage(cell, i%4 * size, Math.floor(i/4) * size);
  });
  return sheet;
}
