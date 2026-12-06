const http = require('http');
const { DEFAULT_HOST, DEFAULT_PORT, ROOT_DIR } = require('./src/config');
const { handleRequest } = require('./src/router');

/**
 * Start the local HTTP server when executed directly (`node server.js`).
 */
function startServer(port = DEFAULT_PORT, host = DEFAULT_HOST, rootDir = ROOT_DIR) {
  const server = http.createServer((req, res) => {
    handleRequest(req, res, { rootDir });
  });

  server.listen(port, host, () => {
    console.log(`Local File Manager running at http://${host}:${port}`);
    console.log(`Serving root directory: ${rootDir}`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

/**
 * Export Vercel-compatible request handler as default export.
 */
module.exports = (req, res) => handleRequest(req, res);
module.exports.startServer = startServer;
module.exports.handleRequest = handleRequest;
