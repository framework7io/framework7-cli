const fs = require('fs');
const path = require('path');
const validateOptions = require('./validate-options');

function readJsonFile(filePath) {
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    return { error: { property: filePath, reason: 'File not found or not readable' } };
  }
  try {
    return { parsed: JSON.parse(raw) };
  } catch (err) {
    return { error: { property: filePath, reason: `Invalid JSON syntax: ${err.message}` } };
  }
}

function resolveAssetPath(configFilePath, assetPath) {
  return path.isAbsolute(assetPath)
    ? assetPath
    : path.resolve(path.dirname(configFilePath), assetPath);
}

/*
Reads and validates a `--config <file>.json` project configuration.

Returns `{ errors, warnings, options, iconPath, splashPath }`:
- on failure, `errors` is non-empty and `options`/`iconPath`/`splashPath` are `null`.
- on success, `errors` is empty and `options` is ready to be merged with `cwd`
  and passed through `apply-option-defaults.js` before calling `createApp()`.

`icon`/`splash` are config-only convenience fields (resolved to absolute
paths here) — they are not part of the `options` object and never get
written back into the project's `framework7.json`.
*/
module.exports = function readConfigFile(filePath) {
  const { parsed, error } = readJsonFile(filePath);
  if (error) {
    return { errors: [error], warnings: [], options: null, iconPath: null, splashPath: null };
  }

  const { icon, splash, ...config } = parsed || {};

  const { errors, warnings } = validateOptions(config);

  let iconPath = null;
  if (icon !== undefined) {
    if (typeof icon !== 'string') {
      errors.push({ property: 'icon', reason: 'Must be a string path' });
    } else {
      iconPath = resolveAssetPath(filePath, icon);
      if (!fs.existsSync(iconPath)) {
        errors.push({ property: 'icon', reason: `File not found: ${iconPath}` });
      }
    }
  }

  let splashPath = null;
  if (splash !== undefined) {
    if (typeof splash !== 'string') {
      errors.push({ property: 'splash', reason: 'Must be a string path' });
    } else {
      splashPath = resolveAssetPath(filePath, splash);
      if (!fs.existsSync(splashPath)) {
        errors.push({ property: 'splash', reason: `File not found: ${splashPath}` });
      } else if (!Array.isArray(config.type) || config.type.indexOf('cordova') < 0) {
        warnings.push({
          property: 'splash',
          reason: 'Only supported when "type" includes "cordova", it will be ignored',
        });
        splashPath = null;
      }
    }
  }

  if (errors.length) {
    return { errors, warnings, options: null, iconPath: null, splashPath: null };
  }

  // Optional-but-user-settable fields: fill in the same defaults the
  // interactive prompts use when a question is skipped/left at default.
  // (Fields the CLI forces regardless of input are handled later by
  // apply-option-defaults.js, shared with the interactive flow.)
  const options = { ...config };
  if (options.cssPreProcessor === undefined) options.cssPreProcessor = false;
  const userTheming = options.theming || {};
  // An explicit `color` with no explicit `customColor` clearly means "use my
  // color" — defaulting `customColor` to `false` in that case would make
  // generate-manifest.js/app-parameters.js silently ignore the color the
  // user just asked for.
  const impliedCustomColor = Object.prototype.hasOwnProperty.call(userTheming, 'color');
  options.theming = {
    customColor: impliedCustomColor,
    color: '#007aff',
    iconFonts: true,
    ...userTheming,
  };
  options.theming.color = `#${options.theming.color.replace(/^#/, '')}`;

  return { errors: [], warnings, options, iconPath, splashPath };
};
