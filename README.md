# Framework7 CLI

Framework7 command line utility makes easier to create [Framework7](https://framework7.io) apps. Since Framework7 v4 release, CLI the most recommended way to start Framework7 app development.

## Install

First of all make sure you have globally installed cordova (may require "sudo"):

```
$ npm install -g cordova
```

Then install framework7-cli (may require "sudo"):

```
$ npm install -g framework7-cli
```

## Create Framework7 app

To create Framework7 app, run the following command in the directory where you want to create app:

```
$ framework7 create
```

Program will prompt for few questions about framework and template you want to start with.

## Create Framework7 app with user interface

Run the following command in the directory where you want to create app:

```
$ framework7 create --ui
```

It will launch UI where you will be able to configure the project. By default it launches server on `localhost:3001` address. If you want to change the port then use `--port <n>` argument:

```
$ framework7 create --ui --port 8080
```

## Create Framework7 app from a JSON configuration (non-interactive)

If you want to create a project without answering any prompts or opening a browser — for example in a script, in CI, or just to reuse the same settings every time — pass a JSON configuration file with `--config`:

```
$ framework7 create --config framework7.json
```

By default the project is created in the current directory. To scaffold it into a new subfolder instead, pass a name before `--config`:

```
$ framework7 create MyApp --config framework7.json
```

If the target directory already exists and is not empty, `create` refuses to run unless you also pass `--force`:

```
$ framework7 create MyApp --config framework7.json --force
```

### Configuration file format

The configuration uses **the same shape as the `framework7.json` file** that `create` writes into every generated project — the file can be named anything (`--config` accepts any path), but using `framework7.json` as the name makes the relationship explicit: a `framework7.json` produced by a previous `create` run can be passed back in with `--config` as-is, to reproduce the same project.

```json
{
  "name": "My App",
  "pkg": "io.framework7.myapp",
  "type": ["pwa", "capacitor"],
  "framework": "core",
  "template": "single-view",
  "bundler": "vite",
  "cssPreProcessor": false,
  "cordova": { "platforms": ["ios", "android"] },
  "capacitor": { "platforms": ["ios", "android"] },
  "theming": {
    "color": "#007aff",
    "iconFonts": true
  },
  "icon": "./assets/icon.png",
  "splash": "./assets/splash.png"
}
```

| Property | Required | Values | Default |
|---|---|---|---|
| `name` | yes | non-empty string | — |
| `pkg` | only if `type` includes `cordova`/`capacitor` | reverse-domain app id, e.g. `io.framework7.myapp` | — |
| `type` | yes | array of `web`, `pwa`, `cordova`, `capacitor` (at least one) | — |
| `framework` | yes | `core`, `vue`, `react`, `svelte` | — |
| `template` | yes | `blank`, `single-view`, `tabs`, `split-view` | — |
| `bundler` | no | `false` or `"vite"` — `false` is only allowed when `framework` is `"core"` | `"vite"` for non-`core` frameworks |
| `cssPreProcessor` | no | `false`, `"less"`, `"scss"` | `false` |
| `cordova.platforms` | only if `type` includes `cordova` | array of `ios`, `android` (at least one) | — |
| `capacitor.platforms` | only if `type` includes `capacitor` | array of `ios`, `android` (at least one) | — |
| `theming.color` | no | HEX color, 3 or 6 digits, with or without `#` | `#007aff` |
| `theming.iconFonts` | no | boolean — include Framework7 Icons + Material Icons fonts | `true` |
| `icon` | no | path to a source image (resolved relative to the config file), used for both web/PWA and Cordova icons | built-in default icon |
| `splash` | no | path to a source splash screen image, **only applied when `type` includes `cordova`** | built-in default splash |

Notes:
- `type: ["pwa"]` automatically includes `"web"` as well (same as the interactive prompts).
- Providing `theming.color` automatically turns on custom theming for that project — you don't need a separate flag for it.
- `cordova.folder`, `cordova.plugins`, `theming.darkMode` and `customBuild` are always computed by the CLI; any value for them in the config file is ignored. This means a `framework7.json` written by a previous `create` run can be passed back in as-is.
- `description` is not supported yet; the app name is used for it everywhere the generator needs one.

### Validation

The whole configuration is validated **before anything is written to disk**, so an invalid file never leaves a half-created project behind. All problems are reported together:

```
$ framework7 create --config framework7.json

✖ Invalid project configuration

✖ Property: pkg
  Reason: Invalid application ID format, expected reverse-domain notation (e.g. "io.framework7.myapp")
✖ Property: cordova.platforms
  Reason: At least one platform (ios or android) is required
```

The process exits with a non-zero status code in that case.

## Generate assets

In created project there is an `assets-src` directory. It contains required icons and splash screens source images. To generate your own icons and splash screen images, you will need to replace all assets in this directory with your own images (pay attention to image size and format), and run the following command in the project directory:

```
$ framework7 assets
```

That is all, script will generate all required sizes of icons and splash screens and place them automatically where they need to be.

## Generate assets with user interface

Run the following command in the directory with Framework7 project:

```
$ framework7 assets --ui
```

It will launch UI where you will be able to change icons and splash screens. By default it launches server on `localhost:3001` address. If you want to change the port then use `--port <n>` argument:

```
$ framework7 assets --ui --port 8080
```
