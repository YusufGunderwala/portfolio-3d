const express = require('express');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Vercel's single public ingress overwrites forwarded headers.
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
require('../server/contact.cjs')(app);
app.use((_req, res) => res.status(404).json({message: 'Not found'}));
module.exports = app;
