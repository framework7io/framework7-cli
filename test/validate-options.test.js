const test = require('node:test');
const assert = require('node:assert/strict');
const validateOptions = require('../create/utils/validate-options');

function validConfig(overrides = {}) {
  return {
    name: 'My App',
    type: ['web'],
    framework: 'core',
    template: 'blank',
    ...overrides,
  };
}

function hasErrorFor(errors, property) {
  return errors.some((e) => e.property === property);
}

test('valid minimal web config passes with no errors', () => {
  const { errors } = validateOptions(validConfig());
  assert.deepEqual(errors, []);
});

test('missing name fails', () => {
  const config = validConfig();
  delete config.name;
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'name'));
});

test('empty name fails', () => {
  const { errors } = validateOptions(validConfig({ name: '   ' }));
  assert.ok(hasErrorFor(errors, 'name'));
});

test('missing/empty type fails', () => {
  const config = validConfig();
  delete config.type;
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'type'));
});

test('invalid type value fails', () => {
  const { errors } = validateOptions(validConfig({ type: ['not-a-type'] }));
  assert.ok(hasErrorFor(errors, 'type'));
});

test('pkg is required when type includes cordova', () => {
  const config = validConfig({ type: ['cordova'], cordova: { platforms: ['ios'] } });
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'pkg'));
});

test('pkg is required when type includes capacitor', () => {
  const config = validConfig({ type: ['capacitor'], capacitor: { platforms: ['android'] } });
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'pkg'));
});

test('pkg must be a valid reverse-domain id', () => {
  const invalidPkgs = ['not a package', 'com', '; rm -rf /', 'com.my app', '../etc/passwd'];
  invalidPkgs.forEach((pkg) => {
    const config = validConfig({
      type: ['cordova'],
      pkg,
      cordova: { platforms: ['ios'] },
    });
    const { errors } = validateOptions(config);
    assert.ok(hasErrorFor(errors, 'pkg'), `expected "${pkg}" to be rejected`);
  });
});

test('valid reverse-domain pkg passes', () => {
  const config = validConfig({
    type: ['cordova'],
    pkg: 'io.framework7.myapp',
    cordova: { platforms: ['ios'] },
  });
  const { errors } = validateOptions(config);
  assert.deepEqual(errors, []);
});

test('cordova.platforms is required (and non-empty) when type includes cordova', () => {
  const config = validConfig({ type: ['cordova'], pkg: 'io.framework7.myapp' });
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'cordova.platforms'));
});

test('capacitor.platforms is required (and non-empty) when type includes capacitor', () => {
  const config = validConfig({
    type: ['capacitor'],
    pkg: 'io.framework7.myapp',
    capacitor: { platforms: [] },
  });
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'capacitor.platforms'));
});

test('invalid platform value fails', () => {
  const config = validConfig({
    type: ['cordova'],
    pkg: 'io.framework7.myapp',
    cordova: { platforms: ['windows-phone'] },
  });
  const { errors } = validateOptions(config);
  assert.ok(hasErrorFor(errors, 'cordova.platforms'));
});

test('invalid framework fails', () => {
  const { errors } = validateOptions(validConfig({ framework: 'angular' }));
  assert.ok(hasErrorFor(errors, 'framework'));
});

test('invalid template fails', () => {
  const { errors } = validateOptions(validConfig({ template: 'mega-view' }));
  assert.ok(hasErrorFor(errors, 'template'));
});

test('invalid bundler value fails', () => {
  const { errors } = validateOptions(validConfig({ bundler: 'webpack' }));
  assert.ok(hasErrorFor(errors, 'bundler'));
});

test('bundler: false is rejected for non-core frameworks', () => {
  const { errors } = validateOptions(
    validConfig({ framework: 'vue', bundler: false }),
  );
  assert.ok(hasErrorFor(errors, 'bundler'));
});

test('omitting bundler for non-core frameworks is allowed (default applies later)', () => {
  const { errors } = validateOptions(validConfig({ framework: 'vue' }));
  assert.deepEqual(errors, []);
});

test('invalid cssPreProcessor value fails', () => {
  const { errors } = validateOptions(validConfig({ cssPreProcessor: 'stylus' }));
  assert.ok(hasErrorFor(errors, 'cssPreProcessor'));
});

test('invalid theming.color fails', () => {
  const { errors } = validateOptions(validConfig({ theming: { color: 'not-a-color' } }));
  assert.ok(hasErrorFor(errors, 'theming.color'));
});

test('valid theming.color (3 or 6 hex digits, with or without #) passes', () => {
  ['#f00', 'f00', '#ff0000', 'ff0000'].forEach((color) => {
    const { errors } = validateOptions(validConfig({ theming: { color } }));
    assert.deepEqual(errors, [], `expected "${color}" to be valid`);
  });
});

test('unknown top-level property produces a warning, not an error', () => {
  const { errors, warnings } = validateOptions(validConfig({ description: 'Hello' }));
  assert.deepEqual(errors, []);
  assert.ok(warnings.some((w) => w.property === 'description'));
});
