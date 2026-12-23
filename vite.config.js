export default {
  base: './',
  publicDir: false,                    // models and fonts are imported by URL; a public folder would ship them twice
  appType: 'mpa',                      // missing files answer 404 instead of index.html
  build: { assetsInlineLimit: 0, target: 'es2022' },
};
