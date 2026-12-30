#!/usr/bin/env node
/* eslint no-console: off */
const fs = require('fs');
const path = require('path');
const program = require('commander');
const logSymbols = require('log-symbols');
const checkUpdate = require('./utils/check-update');
const spinner = require('./utils/spinner');
const log = require('./utils/log');
const getCurrentProject = require('./utils/get-current-project');
const getOptions = require('./create/utils/get-options');
const readConfigFile = require('./create/utils/read-config-file');
const applyOptionDefaults = require('./create/utils/apply-option-defaults');
const createApp = require('./create/index');
const generateAssets = require('./assets/index');
const server = require('./ui/server');
const pkg = require('./package.json');

const cwd = process.cwd();
const logger = {
  statusStart: (text) => spinner.start(text),
  statusDone: (text) => spinner.done(text),
  statusError: (text) => spinner.error(text),
  text: (text) => log.text(text),
  error: (text) => log.error(text),
};
/* =============================================
Commands
============================================= */
function printConfigIssues(logSymbol, issues) {
  issues.forEach(({ property, reason }) => {
    log.text(`${logSymbol} Property: ${property}`);
    log.text(`  Reason: ${reason}`);
  });
}

program
  .version(pkg.version)
  .usage('<command> [options]')
  .command('create [name]')
  .option('--skipUpdate', 'Skip checking for update of framework7-cli')
  .option('--ui', 'Launch new app creation UI')
  .option('-P, --port <n>', 'Specify UI server port. By default it is 3001', parseInt)
  .option(
    '--config <file>',
    'Path to JSON configuration file for non-interactive project creation',
  )
  .option('--force', 'Allow creating a project in a non-empty directory')
  .description('Create a new Framework7 project')
  .action(async (name, options) => {
    // Check update
    if (options.skipUpdate === undefined) {
      await checkUpdate();
    }

    if (options.config && options.ui) {
      log.text(`${logSymbols.error} --config and --ui cannot be used together`);
      process.exit(1);
      return;
    }

    if (options.ui) {
      const currentProject = getCurrentProject(cwd);
      if (currentProject) {
        log.text(`${logSymbols.error} Framework7 project already set up in current directory`);
        process.exit(1);
        return;
      }
      spinner.start('Launching Framework7 UI server');
      server('/create/', options.port);
      spinner.end('Launching Framework7 UI server');
      return;
    }

    const targetCwd = name ? path.resolve(cwd, name) : cwd;
    const currentProject = getCurrentProject(targetCwd);
    if (currentProject) {
      log.text(`${logSymbols.error} Framework7 project already set up in "${targetCwd}"`);
      process.exit(1);
      return;
    }

    if (options.config) {
      const {
        errors,
        warnings,
        options: fileOptions,
        iconPath,
        splashPath,
      } = readConfigFile(path.resolve(cwd, options.config));

      if (warnings.length) {
        printConfigIssues(logSymbols.warning, warnings);
      }

      if (errors.length) {
        log.text(`\n${logSymbols.error} Invalid project configuration\n`);
        printConfigIssues(logSymbols.error, errors);
        process.exit(1);
        return;
      }

      if (fs.existsSync(targetCwd) && fs.readdirSync(targetCwd).length && !options.force) {
        log.text(
          `${logSymbols.error} Directory "${targetCwd}" is not empty. Use --force to create the project there anyway`,
        );
        process.exit(1);
        return;
      }

      const finalOptions = applyOptionDefaults({ cwd: targetCwd, ...fileOptions });
      const iconFile = iconPath ? fs.readFileSync(iconPath) : null;

      await createApp(finalOptions, logger, { iconFile });

      if (splashPath) {
        fs.copyFileSync(
          splashPath,
          path.resolve(targetCwd, 'assets-src', 'cordova-splash-screen.png'),
        );
        await generateAssets({}, getCurrentProject(targetCwd), logger);
      }

      process.exit(0);
      return;
    }

    const opts = await getOptions();
    await createApp(
      {
        cwd: targetCwd,
        ...opts,
      },
      logger,
    );
    process.exit(0);
  });

program
  .command('assets')
  .alias('generate-assets')
  .option('--skipUpdate', 'Skip checking for update of framework7-cli')
  .option('--ui', 'Launch assets generation UI')
  .option('-P, --port <n>', 'Specify UI server port. By default it is 3001', parseInt)
  .description('Generate Framework7 app icons and splash screens')
  .action(async (options) => {
    // Check update
    if (options.skipUpdate === undefined) {
      await checkUpdate();
    }

    const currentProject = getCurrentProject(cwd);
    if (!currentProject) {
      log.text(`${logSymbols.error} Framework7 project not found in current directory`);
      process.exit(1);
    }

    if (options.ui) {
      spinner.start('Launching Framework7 UI server');
      server('/assets/', options.port);
      spinner.end('Launching Framework7 UI server');
    } else {
      await generateAssets({}, currentProject, logger);
      process.exit(0);
    }
  });

program.on('command:*', (cmd) => {
  program.outputHelp();
  log.text(`\n Unknown command ${cmd}`);
});

program.parse(process.argv);

if (!program.args.length) {
  program.outputHelp();
}
