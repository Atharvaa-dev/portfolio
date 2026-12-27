// Worker WebGL support varies even between browsers exposing OffscreenCanvas.
// Fall back to the same models in the page if the worker cannot draw them.
export function createGraphics(useWorker, economy, onLoss) {
  let worker, timer, local, loaded, notify;
  const pending = new Map();
  // Give the browser a chance to paint and dispatch an early touch scroll.
  const paint = () => new Promise(resolve => requestAnimationFrame(resolve));
  const initialDelay = useWorker ? new Promise(resolve => setTimeout(resolve, 360)) : Promise.resolve();

  function stopWorker() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    notify?.();
    for (const request of pending.values()) {
      clearTimeout(request.timeout);
      request.resolve(null);
    }
    pending.clear();
  }

  function connect() {
    if (!useWorker || !window.Worker || !window.OffscreenCanvas?.prototype.transferToImageBitmap) return;
    try {
      worker = new Worker('./scene-worker.js', { type: 'module' });
      timer = setTimeout(stopWorker, 15000);
      loaded = new Promise(resolve => { notify = resolve; });
      worker.onmessageerror = stopWorker;
      worker.onerror = event => {
        event.preventDefault();
        stopWorker();
      };
      worker.onmessage = ({ data }) => {
        if (data.failed) return stopWorker();
        if (data.loaded) {
          clearTimeout(timer);
          notify();
          return;
        }
        const request = pending.get(data.name);
        if (!request) return data.image?.close();
        clearTimeout(request.timeout);
        request.resolve(data.image);
        pending.delete(data.name);
      };
    } catch {
      stopWorker();
    }
  }

  function inPage({ createRenderer, makeModel }) {
    const renderer = createRenderer(economy);
    renderer.domElement.addEventListener('webglcontextlost', onLoss);
    const scenes = new Map();
    const draw = async (name, args, wanted) => {
      if (!scenes.has(name)) {
        await paint();
        if (!wanted()) return null;
        scenes.set(name, { model: makeModel(renderer, name), prepared: false });
      }
      const scene = scenes.get(name);
      if (!scene.prepared) {
        // Compile before the reveal, leaving the poster and controls available.
        await paint();
        if (!wanted()) return null;
        await scene.model.prepare();
        scene.prepared = true;
        await paint();
      }
      return wanted() ? scene.model.render(...args) : null;
    };
    draw.dispose = () => {
      renderer.domElement.removeEventListener('webglcontextlost', onLoss);
      scenes.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    };
    return draw;
  }

  let started = false, disposed = false;
  const render = async (name, args, wanted) => {
    if (!started) {
      started = true;
      connect();
    }
    if (worker && loaded) {
      await Promise.all([loaded, initialDelay]);
      await paint();
      if (!wanted()) return null;
      loaded = null;
    }
    if (worker) {
      const image = await new Promise(resolve => {
        pending.set(name, { resolve, timeout: setTimeout(stopWorker, 15000) });
        worker.postMessage({ name, args, economy });
      });
      if (image) return image;
    }
    if (disposed || !wanted()) return null;
    if (!local) {
      const [modules] = await Promise.all([import('./models.js'), initialDelay]);
      await paint();
      if (disposed || !wanted()) return null;
      local ??= inPage(modules);
    }
    return local(name, args, wanted);
  };
  render.dispose = () => {
    disposed = true;
    stopWorker();
    local?.dispose();
    local = null;
  };
  return render;
}
