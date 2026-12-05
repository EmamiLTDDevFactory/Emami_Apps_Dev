// Expo's default Metro config plus one resolver redirect: see src/shims/decode-uri-component.js.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const decodeShim = path.resolve(__dirname, 'src/shims/decode-uri-component.js');
const upstreamResolve = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'decode-uri-component' && /[\\/]query-string[\\/]/.test(context.originModulePath)) {
    return { type: 'sourceFile', filePath: decodeShim };
  }
  return upstreamResolve ? upstreamResolve(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
