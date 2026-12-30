const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const readConfigFile = require('../create/utils/read-config-file');

function tmpFile(name, content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f7-config-test-'));
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  return file;
}

test('missing file produces an error', () => {
  const { errors, options } = readConfigFile('/no/such/file.json');
  assert.ok(errors.length > 0);
  assert.equal(options, null);
});

test('invalid JSON syntax produces an error', () => {
  const file = tmpFile('config.json', '{ not valid json');
  const { errors, options } = readConfigFile(file);
  assert.ok(errors.length > 0);
  assert.equal(options, null);
});

test('valid minimal config returns options with filled-in theming/cssPreProcessor defaults', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.deepEqual(errors, []);
  assert.equal(options.cssPreProcessor, false);
  assert.deepEqual(options.theming, {
    customColor: false,
    color: '#007aff',
    iconFonts: true,
  });
});

test('theming.color without "#" is normalized to include it', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      theming: { color: '00ff00' },
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.deepEqual(errors, []);
  assert.equal(options.theming.color, '#00ff00');
});

test('explicit theming.color without customColor implies customColor: true', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      theming: { color: '#ff0000' },
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.deepEqual(errors, []);
  assert.equal(options.theming.customColor, true);
  assert.equal(options.theming.color, '#ff0000');
});

test('no theming at all defaults customColor to false', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.deepEqual(errors, []);
  assert.equal(options.theming.customColor, false);
});

test('explicit customColor is respected even without a color override', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      theming: { customColor: false, color: '#ff0000' },
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.deepEqual(errors, []);
  assert.equal(options.theming.customColor, false);
});

test('icon field is resolved relative to the config file and read into iconPath', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f7-config-test-'));
  const iconFile = path.join(dir, 'icon.png');
  fs.writeFileSync(iconFile, 'fake-png-bytes');
  const configFile = path.join(dir, 'config.json');
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      icon: './icon.png',
    }),
  );
  const { errors, iconPath } = readConfigFile(configFile);
  assert.deepEqual(errors, []);
  assert.equal(iconPath, iconFile);
});

test('icon field pointing to a missing file produces an error', () => {
  const file = tmpFile(
    'config.json',
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      icon: './does-not-exist.png',
    }),
  );
  const { errors, options } = readConfigFile(file);
  assert.ok(errors.some((e) => e.property === 'icon'));
  assert.equal(options, null);
});

test('splash is ignored with a warning when type does not include cordova', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f7-config-test-'));
  const splashFile = path.join(dir, 'splash.png');
  fs.writeFileSync(splashFile, 'fake-png-bytes');
  const configFile = path.join(dir, 'config.json');
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      name: 'My App',
      type: ['web'],
      framework: 'core',
      template: 'blank',
      splash: './splash.png',
    }),
  );
  const { errors, warnings, splashPath } = readConfigFile(configFile);
  assert.deepEqual(errors, []);
  assert.equal(splashPath, null);
  assert.ok(warnings.some((w) => w.property === 'splash'));
});

test('splash is accepted when type includes cordova', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f7-config-test-'));
  const splashFile = path.join(dir, 'splash.png');
  fs.writeFileSync(splashFile, 'fake-png-bytes');
  const configFile = path.join(dir, 'config.json');
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      name: 'My App',
      type: ['cordova'],
      framework: 'core',
      template: 'blank',
      pkg: 'io.framework7.myapp',
      cordova: { platforms: ['ios'] },
      splash: './splash.png',
    }),
  );
  const { errors, splashPath } = readConfigFile(configFile);
  assert.deepEqual(errors, []);
  assert.equal(splashPath, splashFile);
});

test('invalid schema produces errors and null options (nothing to pass to createApp)', () => {
  const file = tmpFile('config.json', JSON.stringify({ type: ['web'] }));
  const { errors, options } = readConfigFile(file);
  assert.ok(errors.length > 0);
  assert.equal(options, null);
});
