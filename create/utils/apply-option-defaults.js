/* eslint no-param-reassign: ["off"] */
/*
Fields the CLI itself owns and must always compute the same way, regardless
of whether `options` came from the interactive prompts or from `--config`:
- `cordova.folder` / `cordova.plugins`
- `bundler` fallback to 'vite' for non-core frameworks
- `theming.darkMode` / `customBuild` (not exposed as a question yet)
- `type` auto-including 'web' when 'pwa' is selected

Kept as a single shared function so both `get-options.js` (interactive) and
`read-config-file.js` (`--config`) apply the exact same rules.
*/
module.exports = function applyOptionDefaults(options) {
  if (options.framework !== 'core' && !options.bundler) {
    options.bundler = 'vite';  }

  if (options.type.indexOf('cordova') >= 0) {
    options.cordova = options.cordova || {};    options.cordova.folder = 'cordova';
    if (options.cordova.platforms && options.cordova.platforms.length) {
      options.cordova.plugins = [
        'cordova-plugin-statusbar',
        'cordova-plugin-keyboard',
        'cordova-plugin-splashscreen',
      ];
    }
  }

  options.theming = options.theming || {};  options.theming.darkMode = false;
  options.customBuild = false;
  if (options.type.indexOf('pwa') >= 0 && options.type.indexOf('web') < 0) {
    options.type.push('web');
  }

  return options;
};
