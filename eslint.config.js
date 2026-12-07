// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'public/*', 'plugins/*'],
  },
  {
    rules: {
      // These rules prepare code for the React Compiler, which this app does not use.
      // They also misread Reanimated shared values (`sv.value = …`) and game-loop refs as bugs.
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      // expo-notifications / expo-location export their enums with `export *` from .types files,
      // which this rule cannot follow (they do exist at runtime).
      'import/namespace': 'off',
    },
  },
]);
