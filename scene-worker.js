// One shared renderer, no animation clock here. Only visible scenes request
// a frame, and the page waits for it before asking for the next one.
import { createRenderer, makeModel } from './models.js';

// Module downloads may finish mid-swipe. Wait for the page to confirm
// visibility again before allocating a GPU context.
self.postMessage({ loaded: true });
let renderer;
const scenes = new Map();
self.onmessage = ({ data }) => {
  try {
    if (!renderer) {
      renderer = createRenderer(data.economy);
      renderer.domElement.addEventListener('webglcontextlost', () => self.postMessage({ failed: true }));
    }
    const { name, args } = data;
    if (!scenes.has(name)) scenes.set(name, makeModel(renderer, name));
    const image = scenes.get(name).render(...args).transferToImageBitmap();
    self.postMessage({ name, image }, [image]);
  } catch {
    self.postMessage({ failed: true });
  }
};
