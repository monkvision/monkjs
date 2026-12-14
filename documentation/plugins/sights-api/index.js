// @ts-check
const fs = require('fs');
const path = require('path');
const { labels, sights, vehicles } = require('@monkvision/sights');
const { version: sdkVersion } = require('@monkvision/sights/package.json');

/**
 * Only IDs matching this pattern are written to disk, so that no ID can escape the output directory.
 */
const SAFE_ID = /^[A-Za-z0-9_-]+$/;

/**
 * Writes the given value as pretty-printed JSON to the given path.
 *
 * @param {string} filePath The absolute path of the file to write.
 * @param {unknown} value The value to serialize.
 */
function writeJSON(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Builds the public JSON representation of a sight: the inline SVG overlay is replaced by a URL, and the label and
 * vehicle keys are expanded to their full details.
 *
 * @param {import('@monkvision/types').Sight} sight The sight to serialize.
 * @param {string} siteUrl The absolute URL of the documentation site, ending with a slash.
 */
function toPublicSight(sight, siteUrl) {
  const { overlay, label, vehicle, referencePicture, ...rest } = sight;
  return {
    ...rest,
    label: labels[label] ?? { key: label },
    vehicle: vehicles[/** @type {keyof typeof vehicles} */ (vehicle)] ?? { id: vehicle },
    referencePictureUrl: referencePicture ?? null,
    overlayUrl: overlay ? `${siteUrl}api/sights/${sight.id}.svg` : null,
    pageUrl: `${siteUrl}Sights?search=${encodeURIComponent(sight.id)}`,
    sdkVersion,
  };
}

/**
 * Writes every Sights API file into the given directory.
 *
 * @param {string} apiDir The absolute path of the `api` directory to write into.
 * @param {string} siteUrl The absolute URL of the documentation site, ending with a slash.
 * @returns {number} The number of sights written.
 */
function writeSightsApi(apiDir, siteUrl) {
  const sightsDir = path.join(apiDir, 'sights');
  fs.mkdirSync(sightsDir, { recursive: true });

  /** @type {Record<string, ReturnType<typeof toPublicSight>>} */
  const index = {};
  Object.values(sights).forEach((sight) => {
    if (!SAFE_ID.test(sight.id)) {
      console.warn(`[sights-api] Skipping sight with unsafe ID: ${JSON.stringify(sight.id)}`);
      return;
    }
    const publicSight = toPublicSight(sight, siteUrl);
    index[sight.id] = publicSight;
    writeJSON(path.join(sightsDir, `${sight.id}.json`), publicSight);
    if (sight.overlay) {
      fs.writeFileSync(path.join(sightsDir, `${sight.id}.svg`), sight.overlay);
    }
  });

  writeJSON(path.join(apiDir, 'sights.json'), {
    sdkVersion,
    count: Object.keys(index).length,
    sights: index,
  });
  writeJSON(path.join(apiDir, 'vehicles.json'), vehicles);
  writeJSON(path.join(apiDir, 'labels.json'), labels);

  return Object.keys(index).length;
}

/**
 * Docusaurus plugin that generates a static, read-only "Sights API". GitHub Pages serves these files as plain GET
 * endpoints:
 *
 * - `api/sights.json`: index of every sight
 * - `api/sights/<id>.json`: details of one sight
 * - `api/sights/<id>.svg`: overlay of one sight
 * - `api/vehicles.json` and `api/labels.json`: the vehicles and labels dictionaries
 *
 * On `docusaurus build`, the files are written to the build output. On `docusaurus start`, they are written to the
 * generated files directory and served by the dev server under the same URLs.
 *
 * @param {import('@docusaurus/types').LoadContext} context The Docusaurus load context.
 * @returns {import('@docusaurus/types').Plugin}
 */
module.exports = function sightsApiPlugin(context) {
  const { siteConfig, generatedFilesDir } = context;
  const siteUrl = `${siteConfig.url}${siteConfig.baseUrl}`;

  return {
    name: 'sights-api',
    configureWebpack(_config, isServer) {
      if (isServer || process.env['NODE_ENV'] !== 'development') {
        return undefined;
      }
      const devApiDir = path.join(generatedFilesDir, 'sights-api');
      const count = writeSightsApi(devApiDir, siteUrl);
      console.log(`[sights-api] Serving ${count} sight endpoints on the dev server.`);
      // `devServer` is merged into the Docusaurus dev server config, and `static` arrays are concatenated.
      return /** @type {import('webpack').Configuration} */ ({
        devServer: {
          static: [{ publicPath: `${siteConfig.baseUrl}api`, directory: devApiDir, watch: false }],
        },
      });
    },
    async postBuild({ outDir }) {
      const count = writeSightsApi(path.join(outDir, 'api'), siteUrl);
      console.log(`[sights-api] Generated ${count} sight endpoints.`);
    },
  };
};
