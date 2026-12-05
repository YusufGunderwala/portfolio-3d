// Serve the optimized build on localhost without the development watcher/client.
const express = require('express');
const compression = require('compression');
const path = require('path');
const app = express();
app.disable('x-powered-by');
app.use(compression());
require('./contact.cjs')(app);
app.use(express.static(path.resolve(__dirname, '../public'), { etag: true }));
const port = Number(process.env.PORT || 4192);
app.listen(port, '127.0.0.1', () => console.log(`Production preview: http://127.0.0.1:${port}`));
