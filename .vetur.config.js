/**
 * Vetur configuration
 * This file helps resolve case sensitivity issues on Windows
 */
module.exports = {
  settings: {
    'vetur.useWorkspaceDependencies': true,
    'vetur.experimental.templateInterpolationService': false
  },
  projects: [
    {
      root: '.',
      package: './package.json',
      tsconfig: './jsconfig.json',
      globalComponents: ['src/components/**/*.vue']
    }
  ]
};