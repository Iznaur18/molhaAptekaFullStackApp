const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const contractRoot = path.resolve(projectRoot, "../contract");
const config = getDefaultConfig(projectRoot);

// contract не входит в root workspaces — без watch/alias Metro не резолвит пакет.
config.watchFolders = [...(config.watchFolders ?? []), contractRoot];
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  "@molha/api-contract": contractRoot,
};
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
