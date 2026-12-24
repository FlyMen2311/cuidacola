const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);
const { resolveRequest } = config.resolver;

// Zod brings its messages in some fifty languages, and Metro does not leave out what nobody uses. The app has its
// own messages, so they stay out; English, its default, is imported apart.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  moduleName.endsWith('/locales/index.js') && /[\\/]zod[\\/]/.test(context.originModulePath)
    ? { type: 'empty' }
    : (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);

// withUniwindConfig must stay the outermost wrapper.
module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/global.css',
  dtsFile: './src/uniwind-types.d.ts',
});
