const test = require('node:test');
const assert = require('node:assert/strict');
const applyOptionDefaults = require('../create/utils/apply-option-defaults');

test('non-core framework without bundler defaults to vite', () => {
  const options = applyOptionDefaults({ framework: 'vue', type: ['web'] });
  assert.equal(options.bundler, 'vite');
});

test('core framework without bundler is left as-is (no bundler)', () => {
  const options = applyOptionDefaults({ framework: 'core', type: ['web'] });
  assert.equal(options.bundler, undefined);
});

test('explicit bundler is not overridden', () => {
  const options = applyOptionDefaults({ framework: 'vue', type: ['web'], bundler: 'vite' });
  assert.equal(options.bundler, 'vite');
});

test('cordova.folder is always forced to "cordova", regardless of input', () => {
  const options = applyOptionDefaults({
    framework: 'core',
    type: ['cordova'],
    cordova: { folder: 'something-else', platforms: ['ios'] },
  });
  assert.equal(options.cordova.folder, 'cordova');
});

test('cordova.plugins is filled in when at least one platform is set', () => {
  const options = applyOptionDefaults({
    framework: 'core',
    type: ['cordova'],
    cordova: { platforms: ['android'] },
  });
  assert.deepEqual(options.cordova.plugins, [
    'cordova-plugin-statusbar',
    'cordova-plugin-keyboard',
    'cordova-plugin-splashscreen',
  ]);
});

test('customBuild is always forced to false', () => {
  const options = applyOptionDefaults({ framework: 'core', type: ['web'], customBuild: true });
  assert.equal(options.customBuild, false);
});

test('theming.darkMode is always forced to false', () => {
  const options = applyOptionDefaults({
    framework: 'core',
    type: ['web'],
    theming: { darkMode: true, color: '#007aff' },
  });
  assert.equal(options.theming.darkMode, false);
  assert.equal(options.theming.color, '#007aff');
});

test('type "pwa" without "web" automatically adds "web"', () => {
  const options = applyOptionDefaults({ framework: 'core', type: ['pwa'] });
  assert.deepEqual(options.type, ['pwa', 'web']);
});

test('type "pwa" with "web" already present is not duplicated', () => {
  const options = applyOptionDefaults({ framework: 'core', type: ['web', 'pwa'] });
  assert.deepEqual(options.type, ['web', 'pwa']);
});
