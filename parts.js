import * as T from './assets/vendor/three.js';

const pi = Math.PI;
// Pick geometry once at construction. Turning a phone must not rebuild its meshes.
export const lightMeshes = typeof matchMedia !== 'function' ||
  matchMedia('(pointer: coarse), (max-width: 740px)').matches;

// The render worker also paints the laptop, project labels and soft shadows.
export function textureCanvas(width, height) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function part(parent, shape, material, x, y, z) {
  const obj = new T.Mesh(shape, typeof material === 'number'
    ? new T.MeshStandardMaterial({ color: material }) : material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

export function box(parent, color, w, h, d, x, y, z, r = .04, detail = 2) {
  if (lightMeshes) {
    if (r < .012) r = 0;
    detail = Math.min(detail, r <= .06 ? 1 : 2);
  }
  const shape = r ? new T.RoundedBoxGeometry(w, h, d, detail, r) : new T.BoxGeometry(w, h, d);
  return part(parent, shape, color, x, y, z);
}

export function cylinder(parent, color, top, bottom, h, x, y, z, sides = 40) {
  if (lightMeshes) sides = Math.min(sides, Math.max(top, bottom) < .2 ? 12 : 24);
  return part(parent, new T.CylinderGeometry(top, bottom, h, sides), color, x, y, z);
}

export function oval(parent, color, w, h, d, x, y, z) {
  const segments = lightMeshes ? (Math.max(w,h,d) < .4 ? 12 : 18) : 24;
  const o = part(parent, new T.SphereGeometry(1, segments, segments * 2/3), color, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

export function surface(w, h, paint) {
  const canvas = textureCanvas(w, h);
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

export function shadow(parent, x, z, w, d, opacity, y = 0) {
  const m = shade.clone();
  m.opacity = opacity;
  const plane = part(parent, new T.PlaneGeometry(w, d), m, x, y, z);
  plane.rotation.x = -pi / 2;
  return plane;
}

// Bake the static meshes inside each joint into one draw call.
// Batched children keep their own transforms when the parent is batched.
export function batch(scene) {
  const pieces = [];
  const meshes = [];
  scene.updateMatrixWorld();
  scene.traverse(obj => {
    if (!obj.isMesh || obj.userData.animated || !obj.material.isMeshStandardMaterial) return;
    const geo = obj.geometry;
    // All batched surfaces use vertex colors. Texture coordinates belong
    // to the separate screen, keycap labels and contact shadows.
    geo.deleteAttribute('uv');
    if (!geo.index) {
      const index = new Array(geo.attributes.position.count);
      for (let i = 0; i < index.length; i++) index[i] = i;
      geo.setIndex(index);
    }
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
  solid.userData.animated = true;
  solid.castShadow = solid.receiveShadow = true;
  return solid;
}
