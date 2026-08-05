// @ts-check

/** @type {import('stylelint').Config} */
module.exports = {
  extends: ['stylelint-config-standard-scss'],
  ignoreFiles: ['coverage/**', 'dist/**', 'node_modules/**', 'out-tsc/**'],
  rules: {
    'color-no-hex': true,
    'custom-property-pattern': [
      '^app-[a-z0-9]+(?:-[a-z0-9]+)*$',
      { message: 'Prefix application tokens with --app-.' },
    ],
    'max-nesting-depth': 2,
    'selector-class-pattern': [
      '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__(?:[a-z0-9]+-?)+)?(?:--(?:[a-z0-9]+-?)+)?$',
      { message: 'Use kebab-case blocks with optional BEM elements and modifiers.' },
    ],
    'selector-max-id': 0,
  },
  overrides: [
    {
      files: ['src/styles.scss'],
      rules: {
        'color-no-hex': null,
      },
    },
  ],
};
