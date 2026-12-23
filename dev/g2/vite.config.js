// Build of the G2 test pages: npx vite build --config dev/g2/vite.config.js --outDir <folder outside the repository>
import base from '../../vite.config.js';
import { fileURLToPath } from 'node:url';
const at = (f) => fileURLToPath(new URL(f, import.meta.url));
export default { ...base, root: at('../../'),
  server: { hmr: false, watch: null },                   // the other agents save files while the tests run
  build: { ...base.build, target: 'esnext', emptyOutDir: true, rollupOptions: { input: { ui: at('./ui.html'), fx: at('./fx.html'), loader: at('./loader.html') } } } };
