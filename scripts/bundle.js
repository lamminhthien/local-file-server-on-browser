const fs = require('fs');
const path = require('path');

/**
 * Bundle src/* modules and server.js into a single standalone file (dist/local-file-server.js)
 * that can be run locally with `node local-file-server.js` or deployed as a single file to Vercel.
 */
function buildSingleFile() {
  const root = path.resolve(__dirname, '..');
  const modules = [
    { id: './src/config', file: path.join(root, 'src/config.js') },
    { id: './src/security', file: path.join(root, 'src/security.js') },
    { id: './src/filesystem', file: path.join(root, 'src/filesystem.js') },
    { id: './src/git', file: path.join(root, 'src/git.js') },
    { id: './src/onlyoffice', file: path.join(root, 'src/onlyoffice.js') },
    { id: './src/viewerUtils', file: path.join(root, 'src/viewerUtils.js') },
    { id: './src/editorUtils', file: path.join(root, 'src/editorUtils.js') },
    { id: './src/gitUi', file: path.join(root, 'src/gitUi.js') },
    { id: './src/win11Assets', file: path.join(root, 'src/win11Assets.js') },
    { id: './src/htmlGenerator', file: path.join(root, 'src/htmlGenerator.js') },
    { id: './src/router', file: path.join(root, 'src/router.js') },
  ];

  const wrappedModules = modules.map(({ id, file }) => {
    const code = fs.readFileSync(file, 'utf8');
    return `  ${JSON.stringify(id)}: function(module, exports, require) {\n${code}\n  }`;
  });

  const serverCode = fs
    .readFileSync(path.join(root, 'server.js'), 'utf8')
    .replace(/require\(['"]\.\/src\/(config|router)['"]\)/g, "localRequire('./src/$1')");

  const zipLibrary = fs.readFileSync(require.resolve('jszip/dist/jszip.min.js'), 'utf8');
  const bundle = `// Standalone single-file build (local Node.js server + Vercel serverless handler)
const __OFFICE_JSZIP__ = ${JSON.stringify(zipLibrary)};
const __modules = {
${wrappedModules.join(',\n')}
};

const __cache = {};
function localRequire(id) {
  const normalized = id.startsWith('./') && !id.startsWith('./src/')
    ? './src/' + id.slice(2)
    : id;
  if (__cache[normalized]) return __cache[normalized].exports;
  if (!__modules[normalized]) return require(id);
  const mod = { exports: {} };
  __cache[normalized] = mod;
  __modules[normalized](mod, mod.exports, localRequire);
  return mod.exports;
}

${serverCode}
`;

  const distDir = path.join(root, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'local-file-server.js');
  fs.writeFileSync(outPath, bundle, 'utf8');
  console.log(`Built single-file bundle: ${outPath}`);
}

buildSingleFile();
