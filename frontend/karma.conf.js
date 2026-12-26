const fs = require('fs');

// Any Chromium browser will do. Windows always has Edge, so use it when Chrome is not installed.
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!process.env.CHROME_BIN && process.platform === 'win32' && !fs.existsSync(chrome) && fs.existsSync(edge)) process.env.CHROME_BIN = edge;

module.exports = (config) => {
  config.set({
    basePath: '',
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
      require('@angular-devkit/build-angular/plugins/karma'),
    ],
    client: { clearContext: false },
    coverageReporter: { dir: require('path').join(__dirname, 'coverage'), subdir: '.', reporters: [{ type: 'html' }, { type: 'text-summary' }] },
    reporters: ['progress'],
    browsers: ['Headless'],
    customLaunchers: { Headless: { base: 'ChromeHeadless', flags: process.env.CI ? ['--no-sandbox'] : [] } },
    restartOnFileChange: true,
  });
};
