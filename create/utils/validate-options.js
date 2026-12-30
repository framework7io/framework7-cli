/*
Validates a project configuration object coming from `--config <file>.json`
(i.e. before `apply-option-defaults.js` runs) against the same rules the
interactive `inquirer` prompts in `get-options.js` already enforce, plus a
few that only matter for unattended/scripted usage (see README for details).

Does not mutate `options`. Returns `{ errors, warnings }`:
- `errors`: `{ property, reason }[]` — any entry means the config must be
  rejected (exit non-zero) before anything is written to disk.
- `warnings`: `{ property, reason }[]` — informational only, config is still
  used.
*/

const TYPE_VALUES = ['web', 'pwa', 'cordova', 'capacitor'];
const FRAMEWORK_VALUES = ['core', 'vue', 'react', 'svelte'];
const TEMPLATE_VALUES = ['blank', 'single-view', 'tabs', 'split-view'];
const PLATFORM_VALUES = ['ios', 'android'];
const CSS_PREPROCESSOR_VALUES = [false, 'less', 'scss'];

// Fields the CLI computes itself; present in a generated `framework7.json`
// (so it can be reused as `--config` input) but never taken from the user.
const IMMUTABLE_FIELDS = ['cwd', 'customBuild'];
const KNOWN_FIELDS = [
  'name',
  'pkg',
  'type',
  'framework',
  'template',
  'bundler',
  'cssPreProcessor',
  'cordova',
  'capacitor',
  'theming',
  ...IMMUTABLE_FIELDS,
];

// Reverse-domain application id, e.g. "io.framework7.myapp". Enforced
// strictly because `pkg` is interpolated into a shell command unescaped
// by create-cordova.js (`cordova create <folder> <pkg> ...`).
const PKG_REGEX = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
const COLOR_REGEX = /^#?[0-9a-fA-F]{3}$|^#?[0-9a-fA-F]{6}$/;

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

module.exports = function validateOptions(config) {
  const errors = [];
  const warnings = [];

  function fail(property, reason) {
    errors.push({ property, reason });
  }

  if (!isPlainObject(config)) {
    fail('<root>', 'Configuration must be a JSON object');
    return { errors, warnings };
  }

  Object.keys(config).forEach((key) => {
    if (KNOWN_FIELDS.indexOf(key) < 0) {
      warnings.push({ property: key, reason: 'Unknown property, it will be ignored' });
    }
  });

  // name
  if (typeof config.name !== 'string' || !config.name.trim()) {
    fail('name', 'App (project) name is required and must be a non-empty string');
  }

  // type
  const type = Array.isArray(config.type) ? config.type : [];
  if (!Array.isArray(config.type) || type.length === 0) {
    fail('type', 'At least one app type is required (web, pwa, cordova, capacitor)');
  } else {
    type.forEach((t) => {
      if (TYPE_VALUES.indexOf(t) < 0) {
        fail('type', `Invalid value "${t}", expected one of: ${TYPE_VALUES.join(', ')}`);
      }
    });
  }

  const wantsCordova = type.indexOf('cordova') >= 0;
  const wantsCapacitor = type.indexOf('capacitor') >= 0;

  // pkg
  if (wantsCordova || wantsCapacitor) {
    if (typeof config.pkg !== 'string' || !PKG_REGEX.test(config.pkg)) {
      fail(
        'pkg',
        'Invalid application ID format, expected reverse-domain notation (e.g. "io.framework7.myapp")',
      );
    }
  }

  // cordova.platforms / capacitor.platforms
  function validatePlatforms(property, value, required) {
    if (!required && value === undefined) return;
    const platforms = isPlainObject(value) ? value.platforms : undefined;
    if (!Array.isArray(platforms) || platforms.length === 0) {
      fail(property, 'At least one platform (ios or android) is required');
      return;
    }
    platforms.forEach((p) => {
      if (PLATFORM_VALUES.indexOf(p) < 0) {
        fail(property, `Invalid platform "${p}", expected one of: ${PLATFORM_VALUES.join(', ')}`);
      }
    });
  }
  if (wantsCordova) validatePlatforms('cordova.platforms', config.cordova, true);
  if (wantsCapacitor) validatePlatforms('capacitor.platforms', config.capacitor, true);

  // framework
  if (FRAMEWORK_VALUES.indexOf(config.framework) < 0) {
    fail('framework', `Invalid value, expected one of: ${FRAMEWORK_VALUES.join(', ')}`);
  }

  // template
  if (TEMPLATE_VALUES.indexOf(config.template) < 0) {
    fail('template', `Invalid value, expected one of: ${TEMPLATE_VALUES.join(', ')}`);
  }

  // bundler
  if (config.bundler !== undefined && config.bundler !== false && config.bundler !== 'vite') {
    fail('bundler', 'Invalid value, expected false or "vite"');
  } else if (
    config.framework !== 'core' &&
    Object.prototype.hasOwnProperty.call(config, 'bundler') &&
    config.bundler === false
  ) {
    // Unlike the interactive prompts (which never ask this question for
    // non-core frameworks), an explicit `false` here is rejected instead of
    // being silently overridden to 'vite', so a config author notices the
    // mismatch rather than getting a different result than what they wrote.
    fail('bundler', `"bundler: false" is not supported when framework is "${config.framework}"`);
  }

  // cssPreProcessor
  if (
    config.cssPreProcessor !== undefined &&
    CSS_PREPROCESSOR_VALUES.indexOf(config.cssPreProcessor) < 0
  ) {
    fail('cssPreProcessor', 'Invalid value, expected false, "less" or "scss"');
  }

  // theming.color
  if (isPlainObject(config.theming) && config.theming.color !== undefined) {
    if (typeof config.theming.color !== 'string' || !COLOR_REGEX.test(config.theming.color)) {
      fail('theming.color', 'Invalid HEX color, expected 3 or 6 hex digits (e.g. "#007aff")');
    }
  }
  if (config.theming !== undefined && !isPlainObject(config.theming)) {
    fail('theming', 'Must be an object');
  }
  if (
    isPlainObject(config.theming) &&
    config.theming.iconFonts !== undefined &&
    typeof config.theming.iconFonts !== 'boolean'
  ) {
    fail('theming.iconFonts', 'Must be a boolean');
  }

  return { errors, warnings };
};
