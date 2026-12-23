// Loads every model from src/data/assets.json once and hands out geometries. A missing or broken file becomes a placeholder.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import ASSETS from '../data/assets.json' with { type: 'json' };
import { modelParts, PARTS } from './modelParts.js';
import { placeholder } from './placeholders.js';

// The bundler lists the files that exist, so a missing model never causes a 404.
const FILES = import.meta.glob('../../assets/models/*.glb', { query: '?url', import: 'default', eager: true });
const URLS = new Map(Object.entries(FILES).map(([path, url]) => [path.split('/').pop(), url]));

/** @param list entries {id, category, size_m, file}; @param urls Map file name -> URL */
export function createAssets(list = ASSETS, urls = URLS) {
  const byId = new Map(list.map((a) => [a.id, a])), cache = new Map(), loader = new GLTFLoader();
  let pending = null;

  const assets = {
    missing: [],                                         // ids without a file
    failed: [],                                          // { id, message }: the file exists but cannot be used

    /** Loads everything once; later calls return the same promise. onProgress(0..1, id). Never rejects. */
    preload(onProgress) {
      if (pending) { pending.then(() => onProgress?.(1, '')); return pending; }
      let done = 0;
      const tick = (id) => { done++; onProgress?.(done / list.length, id); };
      pending = Promise.all(list.map(async (a) => {
        const url = urls.get(a.file);
        if (!url) { assets.missing.push(a.id); cache.set(a.id, placeholder(a)); tick(a.id); return; }
        try {
          cache.set(a.id, modelParts(await loader.loadAsync(url)));
        } catch (error) {
          assets.failed.push({ id: a.id, message: error.message });
          cache.set(a.id, placeholder(a));
          console.warn(`Modell ${a.file} nicht nutzbar (${error.message}), Platzhalter aktiv.`);
        }
        tick(a.id);
      })).then(() => assets);
      return pending;
    },

    /** Works before preload too (placeholder). Geometries are shared: do not modify or dispose them. */
    get(id) {
      let parts = cache.get(id);
      if (!parts) {
        const a = byId.get(id);
        if (!a) throw new Error(`unknown asset ${id}`);
        parts = placeholder(a);
        cache.set(id, parts);
      }
      return parts;
    },
    has: (id) => byId.has(id),
    dispose() { for (const p of cache.values()) for (const k of PARTS) p[k]?.dispose(); cache.clear(); pending = null; assets.missing.length = assets.failed.length = 0; },
  };
  return assets;
}
export const assets = createAssets();
