import * as T from './assets/vendor/three.js';
import { batch, box, cylinder, oval, part, shadow } from './parts.js';

const pi = Math.PI;
const skin = 0xe59a67, blush = 0xe28860, lip = 0x893e31;
const hair = 0x291c1e, navy = 0x294376, fabric = 0xbbbcc6, trim = 0x9698a5;
const pants = 0x30344a, sole = 0xf5eddf, ink = 0x252438, orange = 0xff6025;

// Build each moving part in its own coordinate system before attaching the joint.
function joint(parent, group, x, y, z) {
  batch(group);
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

// Swept, tapered forms for locks of hair, clothing and fingers.
// Each control point supplies its own radius in the fourth coordinate.
function sweep(parent, color, points, segments = 22, sides = 12) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const shape = new T.TubeGeometry(curve, segments, 1, sides);
  const { position, normal } = shape.attributes;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const f = curve.getUtoTmapping(t) * (points.length - 1);
    const j = Math.min(Math.floor(f), points.length - 2);
    const radius = points[j][3] + (points[j + 1][3] - points[j][3]) * (f - j);
    for (let k = i * (sides + 1); k < (i + 1) * (sides + 1); k++) {
      position.setXYZ(k, p.x + radius * normal.getX(k),
        p.y + radius * normal.getY(k), p.z + radius * normal.getZ(k));
    }
  }
  shape.computeVertexNormals();
  return part(parent, shape, color, 0, 0, 0);
}

function face(head) {
  // A broad forehead, narrower jaw and rounded chin. The mouth follows the same surface.
  const width = y => 1.025 + .055 * y - .17 * Math.min(0, y) ** 2;
  const depth = (x, y) => .99 * Math.sqrt(Math.max(0, 1 - (x / width(y)) ** 2 - (y / 1.105) ** 2))
    + .095 * Math.max(0, -y);
  const shape = new T.SphereGeometry(1, 64, 48);
  const vertices = shape.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i) * 1.105;
    vertices.setXYZ(i, vertices.getX(i) * width(y), y, vertices.getZ(i) * .99 + .095 * Math.max(0, -y));
  }
  shape.computeVertexNormals();
  part(head, shape, skin, 0, 0, 0);
  oval(head, skin, .116, .173, .126, 0, -.187, .956);
  oval(head, 0xe39564, .154, .123, .144, 0, -.25, 1.016);
  const eyes = [], irises = [];
  for (const s of [-1, 1]) {
    oval(head, skin, .213, .285, .147, s * .96, -.181, .018).rotation.z = -s * .32;
    oval(head, blush, .138, .196, .067, s * 1.002, -.178, .117).rotation.z = -s * .32;
    oval(head, skin, .068, .083, .079, s * .947, -.224, .166);
    oval(head, 0xb46345, .031, .018, .037, s * .078, -.341, 1.066);
    const eye = new T.Group();
    oval(eye, 0xfff7e9, .225, .239, .108, 0, 0, 0);
    sweep(eye, hair, [[-.235,0,0,.005],[-.163,.185,.03,.026],
      [0,.246,.026,.032],[.157,.185,.03,.026],[.235,.003,.008,.005]]);
    const iris = new T.Group();
    oval(iris, 0x382023, .148, .177, .065, 0, 0, 0);
    oval(iris, 0x79402a, .133, .148, .056, 0, -.018, .016);
    oval(iris, 0x19141a, .104, .127, .052, 0, .011, .046);
    oval(iris, 0xffffff, .042, .046, .022, -.04, .076, .09);
    oval(iris, 0xffffff, .017, .017, .014, .069, -.056, .086);
    irises.push(joint(eye, iris, -.04 * s, -.008, .091));
    eyes.push(joint(head, eye, s * .405, -.058, .878));
    eye.rotation.y = s * .386;
    sweep(head, hair, [[.176*s,.288,.95,.015],[.251*s,.345,.925,.057],
      [.412*s,.387,.845,.07],[.556*s,.372,.746,.055],[.699*s,.297,.657,.009]]);
    for (const [x,y] of [[.491,-.36],[.564,-.32],[.61,-.381]]) {
      oval(head, 0xc97850, .023, .022, .02, s * x, y, depth(x,y));
    }
  }
  function smile(color, half, top, bottom, offset) {
    const patch = new T.PlaneGeometry(1, 1, 32, 5);
    const { position } = patch.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i) * 2;
      const v = position.getY(i) + .5;
      const x = u * half, y = top(u) * v + bottom(u) * (1 - v);
      position.setXYZ(i, x, y, depth(x,y) + offset);
    }
    patch.computeVertexNormals();
    part(head, patch, color, 0, 0, 0);
  }
  smile(0x55242a, .366, u => -.529 + .087*u*u, u => -.719 + .279*u*u, .011);
  smile(0xfffaf0, .32, u => -.536 + .073*u*u, u => -.625 + .162*u*u, .018);
  smile(0xe5766d, .202, u => -.664 + .022*u*u, u => -.703 + .061*u*u, .019);
  for (const s of [-1,1]) oval(head, lip, .029, .03, .026, s*.354, -.456, depth(.354,-.456));
  return ({ blink = false, x = 0, y = 0 }) => {
    eyes.forEach((eye, i) => {
      eye.scale.y = blink ? .07 : .928;
      irises[i].position.set((i ? -.04 : .04) + .014 + .047*x, .023 + .044*y, .091);
    });
  };
}

function curls(head) {
  oval(head, hair, 1.105, 1.025, 1.018, 0, .262, -.184);
  oval(head, hair, 1.03, .611, .911, -.04, .98, 0);
  const browns = [0x332123, hair, 0x402924, 0x23181a, 0x372322];
  // Sweep the curls around the scalp in offset rows, leaving the fringe asymmetrical.
  for (const [count, radius, height, size, phase] of [
    [11, .44, 1.165, .274, .41], [17, .823, .91, .289, .24],
    [21, .939, .504, .22, .11], [20, .939, .197, .158, .07]
  ]) {
    for (let i = 0; i < count; i++) {
      const a = i * 2 * pi / count + phase;
      const x = Math.sin(a), z = Math.cos(a);
      if ((height < .4 && z > .43) || (height < .6 && z > .72)) continue;
      const r = size * (1 + .192 * Math.cos(31.7 * i));
      const lock = new T.Group();
      lock.position.set(radius*x, height + .08 * Math.sin(i*6.99) + .19*z, radius*z - .087);
      lock.rotation.set(-.71*(height-.3), a, .72*Math.sin(i*2.23), 'YXZ');
      head.add(lock);
      const c = browns[i % browns.length];
      oval(lock, c, r, r*1.18, r*.91, 0, 0, 0);
      const coil = [];
      for (let j = 0; j < 8; j++) {
        const t = j * .733 + i;
        coil.push([.87*r*Math.sin(t), .91*r*Math.cos(t), r * (.13 + j*.117),
          r * [.18,.35,.44,.46,.45,.38,.22,.009][j]]);
      }
      sweep(lock, browns[(i+2)%5], coil, 24, 9);
    }
  }
  for (const [x,y,a] of [[-.72,.69,-.26],[-.432,.712,.066],[-.136,.817,.535],[.32,.934,.795],[.745,.671,1.14]]) {
    const tuft = new T.Group();
    head.add(tuft);
    tuft.position.set(x,y,.929 - .47*x*x);
    tuft.rotation.z = a;
    sweep(tuft, 0x2e1d1c, [[.276,.207,-.207,.12],[.094,.182,.042,.222],
      [-.097,.095,.13,.194],[-.148,-.064,.155,.147],[-.054,-.18,.158,.079],[.076,-.13,.192,.005]]);
  }
}

function clothes(scene, riding) {
  // The open hoodie wraps around the shoulders and the sides of the T-shirt.
  oval(scene, navy, .755, 1.134, .579, 0, 2.662, -.369).rotation.x = .12;
  cylinder(scene, 0xd18a61, .356, .342, .808, 0, 3.841, -.233);
  oval(scene, 0x1d3158, .469, .173, .496, 0, 3.562, -.254);
  oval(scene, 0xd88a5c, .366, .147, .363, 0, 3.69, -.233);
  oval(scene, fabric, .897, .697, .55, 0, 3.114, -.707);
  oval(scene, trim, 1.011, .549, .653, 0, 3.527, -.747);
  for (const s of [-1,1]) {
    sweep(scene, fabric, [[0,3.672,-.98,.255],[.551*s,3.825,-.677,.277],
      [.739*s,3.74,-.341,.205],[.574*s,3.514,.024,.102],[.471*s,3.396,.067,.03]]);
    const side = oval(scene, fabric, .345, 1.111, .52, .631*s, 2.677, -.39);
    side.rotation.x = .124;
    side.rotation.z = -.095*s;
    sweep(scene, 0xe1e0df, [[.68*s,3.65,-.097,.02],[.47*s,3.421,.12,.05],
      [.411*s,2.872,.15,.041],[.398*s,2.321,.073,.041],[.417*s,1.985,-.019,.022]]);
    sweep(scene, sole, [[.569*s,3.572,.097,.026],[.537*s,3.462,.168,.028],
      [.576*s,3.171,.201,.024],[.57*s,2.966-.09*s,.189,.024]]);
    cylinder(scene, ink, .029, .029, .104, .57*s, 2.93-.09*s, .189, 10);
    // Shoulder and elbow
    sweep(scene, fabric, [[.637*s,3.461,-.379,.192],[.819*s,3.362,-.27,.32],
      [.956*s,3.066,-.142,.293],[1.017*s,2.82,.169,.27],[.954*s,2.796,.303,.217]]);
    oval(scene, fabric, .271, .262, .276, 1.015*s, 2.824, .17);
    oval(scene, 0xadafbb, .289, .124, .277, 1.002*s, 2.947, .052).rotation.x = -.723;

    // Cuffed trousers and low-top trainers.
    const leg = new T.Group();
    leg.position.x = riding ? .37*s : 0;
    scene.add(leg);
    sweep(leg, pants, [[.39*s,1.813,-.99,.24],[.455*s,1.845,-.68,.409],
      [.502*s,1.843,.284,.36],[.55*s,1.765,.764,.364],[.565*s,1.543,.904,.321],
      [.584*s,.783,1.011,.266],[.592*s,.455,1.019,.226]],36,20);
    oval(leg, pants, .339, .343, .331, .543*s, 1.764, .763);
    oval(leg, pants, .281, .118, .273, .587*s, .822, .996).rotation.z = -.208*s;
    cylinder(leg, ink, .255, .247, .14, .591*s, .617, 1.016);
    const shoe = new T.Group();
    leg.add(shoe);
    shoe.position.set(.595*s, 0, 1.016);
    shoe.rotation.y = .163*s;
    if (!riding) shadow(shoe, 0, .221, 1.062, 1.845, .58);
    box(shoe, sole, .612, .169, 1.193, 0, .112, .239, .082);
    box(shoe, 0x35364a, .589, .352, 1.108, 0, .289, .22, .17, 4);
    box(shoe, 0x323247, .563, .435, .639, 0, .387, -.018, .161);
    box(shoe, sole, .601, .242, .492, 0, .247, .617, .12);
    for (let i = 0; i < 3; i++) {
      box(shoe, sole, .341, .039, .048, 0, .476 + .053*i, .472 - .104*i, .018);
    }
    box(shoe, orange, .188, .05, .085, 0, .592, .095);
    for (const dx of [-1,1]) {
      box(shoe, sole, .039, .063, .329, dx*.285, .327, .111, .015).rotation.x = .36;
    }
  }
}

function arm(scene, s) {
  // +Z follows the forearm, with the palm down over the keyboard.
  const sleeve = new T.Group(), palm = new T.Group();
  sweep(sleeve, fabric, [[0,0,-.024,.236],[0,0,.193,.257],
    [0,0,.525,.223],[0,0,.764,.191]],16,20);
  for (const z of [.214,.581,.672]) {
    const r = .285 - .08*z;
    oval(sleeve, z === .581 ? 0xafb1bd : fabric, r, r, .093, 0, 0, z).rotation.y = .24*s;
  }
  cylinder(sleeve, trim, .192, .189, .178, 0, 0, .781).rotation.x = pi/2;
  oval(sleeve, skin, .14, .104, .187, 0, 0, .893);
  oval(palm, skin, .191, .099, .213, 0, 0, .13);
  sweep(palm, skin, [[-.097*s,0,.042,.068],[-.184*s,-.022,.149,.071],
    [-.215*s,-.046,.241,.053],[-.211*s,-.053,.272,.004]],12);
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const finger = new T.Group(), l = [.233,.26,.224,.184][i];
    sweep(finger, skin, [[0,0,-.05,.056],[0,.009,l*.43,.052],
      [0,-.017,l*.83,.046],[0,-.049,l,.035],[0,-.057,l+.021,.002]],13);
    fingers.push(joint(palm, finger, s*(i-1.5)*.09, 0, .264-.013*(i-1.72)**2));
  }
  joint(sleeve, palm, 0,0,.921);
  joint(scene, sleeve, 1.014*s, 2.82,.17);
  return (wave, swing, type, hold) => {
    const lift = s > 0 ? wave : 0;
    sleeve.rotation.set(.037 + type*.044 - lift*1.602, s*(-.517+.68*lift),
      lift * (-.421 + .134*swing), 'ZXY');
    palm.rotation.set(.104 - lift*.183, s*(.354 - lift*.42) - lift*.345*swing,
      s*.026 + lift*.562);
    if (hold) {
      sleeve.rotation.set(-.365, -.089, 0);
      palm.rotation.set(-.02, .11, Math.PI);
    }
    fingers.forEach((finger, i) => {
      finger.rotation.x = (1-lift)*(.128 + type*Math.cos(i*1.9)*.18) - lift*.145;
      finger.rotation.y = s * (i-1.5)*(.038 + lift*.198);
    });
  };
}

function chair(scene) {
  const charcoal = 0x333042;
  box(scene, charcoal, 1.962, .346, 1.714, 0, 1.484, -.501, .168, 4);
  box(scene, 0x5c5662, 1.964, .296, 1.731, 0, 1.573, -.482, .147, 4);
  box(scene, charcoal, 1.789, 1.99, .373, 0, 2.475, -1.277, .185, 4).rotation.x = -.184;
  box(scene, 0x605d69, 1.805, 1.896, .393, 0, 2.546, -1.221, .19, 4).rotation.x = -.184;
  cylinder(scene, charcoal, .153,.157,.77,0,.743,-.56);
  cylinder(scene, 0x98929b, .12,.12,.59,0,1.17,-.56);
  for (let i = 0; i < 5; i++) {
    const caster = new T.Group();
    caster.position.z = -.56;
    caster.rotation.y = 2*i*pi/5 + .414;
    scene.add(caster);
    box(caster, charcoal, .157, .126, 1.17, 0, .328, .51).rotation.x = .105;
    cylinder(caster, ink,.153,.153,.158,0,.157,1.048,24).rotation.z = pi/2;
    shadow(caster, 0, 1.048, .54, .59, .57);
  }
}

function desk(scene) {
  shadow(scene, .17, .31, 7.48, 5.43, .242);
  shadow(scene, 0, -.43, 4.026, 3.644, .397);
  box(scene, 0xc5814d, 5.63,.183,1.931,0,2.468,1.416,.073);
  box(scene, 0xedaf73, 5.65,.131,1.949,0,2.524,1.416,.06);
  for (const s of [-1,1]) {
    for (const z of [.651,2.179]) {
      const x = s*2.56;
      box(scene,0xb2714a,.183,2.436,.195,x,1.222,z,.032);
      box(scene,0x85553e,.189,.087,.201,x,.045,z,.027);
      shadow(scene,x,z,.764,.665,.31);
    }
    box(scene,0xab704a,.149,.197,1.612,s*2.56,2.301,1.415);
  }
  const top = new T.Group();
  scene.add(top);
  top.position.y = 2.592;
  shadow(top,0,1.49,3.727,2.162,.443);
  box(top, 0x87818a, 2.37,.087,1.399,-.09,.051,1.45);
  box(top, 0x353449, 2.061,.024,.576,0,.096,1.569);
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 4; j++) {
      box(top, 0x545368,.121,.019,.112,(i-6.5)*.145,.112,1.36+.139*j,0);
    }
  }
  const lid = new T.Group();
  top.add(lid);
  lid.position.set(-.09,.081,2.102);
  lid.rotation.x = .27;
  box(lid, 0x676574,2.398,1.335,.102,0,.664,0,.051,4);
  box(lid, ink,2.26,1.225,.036,0,.714,-.048,.016);
  // A code sticker on the lid.
  cylinder(lid, orange,.327,.327,.019,0,.664,.056).rotation.x = pi/2;
  for (const s of [-1,1]) {
    for (const j of [-1,1]) {
      box(lid,sole,.145,.049,.023,s*.149,.664+j*.045,.073,.009,1).rotation.z = -j*s*.764;
    }
  }
  box(lid,sole,.044,.312,.024,0,.664,.071,.009).rotation.z = -.297;

  const pot = new T.Group();
  top.add(pot);
  pot.position.set(-2.268,0,1.825);
  shadow(pot,0,0,1.194,1.018,.36);
  cylinder(pot,0xc4542c,.315,.229,.425,0,.218,0);
  cylinder(pot,0xf07840,.334,.327,.101,0,.413,0);
  cylinder(pot,0x693723,.29,.29,.03,0,.457,0);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const leaf = oval(pot,[0x71983e,0x4b853b,0x96b741][i%3],.118,.375-i*.015,.083,
      .15*Math.sin(a),.714-i*.018,.15*Math.cos(a));
    leaf.rotation.set(.09+i*.109,a,.15,'YXZ');
  }
  const mug = new T.Group();
  top.add(mug);
  mug.position.set(2.147,0,1.212);
  shadow(mug,0,0,1.079,1.091,.382);
  cylinder(mug,sole,.264,.231,.526,0,.274,0);
  cylinder(mug,0x663924,.227,.226,.014,0,.536,0);
  sweep(mug,sole,[[.203,.429,0,.043],[.395,.437,0,.046],[.453,.312,0,.046],
    [.391,.19,0,.046],[.208,.154,0,.046]]);
  const pad = new T.Group();
  top.add(pad);
  pad.position.set(1.828,.008,1.945);
  pad.rotation.y = -.13;
  shadow(pad,0,0,1.518,.848,.325);
  box(pad,navy,.923,.077,.559,0,.044,0,.026);
  box(pad,sole,.88,.061,.553,0,.082,0,.016);
  box(pad,orange,.921,.029,.565,0,.126,0,.013);
  box(pad,ink,.048,.045,.581,.294,.126,0);
  cylinder(pad,ink,.023,.023,.726,-.069,.163,.031).rotation.z = pi/2;
}

export function developer(scene, riding = false) {
  if (!riding) {
    desk(scene);
    chair(scene);
  }
  clothes(scene, riding);
  const head = new T.Group();
  const look = face(head);
  curls(head);
  joint(scene, head, 0,4.822,-.116);
  head.scale.setScalar(riding ? 1.12 : .926);
  const left = arm(scene,1), right = arm(scene,-1);
  return (pose) => {
    const { x = 0, y = 0, wave = 0, swing = 0, type = 0 } = pose;
    if (riding) {
      head.position.y = 4.932;
      head.rotation.set(-.12 - y*.2, .795 + x*.32, .062 - wave*.116, 'YXZ');
    } else head.rotation.set(-.129 - .154*y, .393 + .29*x + .231*wave, -.047 + .073*x + .11*wave, 'YXZ');
    look(pose);
    left(wave, swing, type);
    right(0, 0, -type, pose.item);
  };
}
