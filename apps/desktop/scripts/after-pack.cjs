const path = require('node:path');
const fs = require('node:fs');
const { writeUpdateConfig } = require('../update-config.cjs');

module.exports = async function afterPack(context) {
  const resources = context.packager.getResourcesDir(context.appOutDir);
  const config = path.join(resources, 'app-update.yml');
  if (!fs.existsSync(config)) writeUpdateConfig(config, context.packager.config.publish.channel);
};
