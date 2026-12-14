const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Prevent Metro from resolving ESM package exports that contain `import.meta.env`
// (such as Zustand v5), which causes a SyntaxError in non-module web bundles.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
