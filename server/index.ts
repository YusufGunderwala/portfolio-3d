const express = require('express');
const path = require('path');
const compression = require('compression');
const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
    res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
    });
    next();
});
app.use(compression());
require('./contact.cjs')(app);
app.use(express.static(path.resolve(__dirname, '../public')));
// Real 404 status, including deep links; never turn missing assets or API routes into HTML.
app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    const extension = path.extname(req.path);
    if (!['GET', 'HEAD'].includes(req.method) || !req.accepts('html') || (extension && extension !== '.html')) return next();
    res.status(404).set('Cache-Control', 'no-store').sendFile(path.resolve(__dirname, '../public/404.html'));
});
const port = Number(process.env.PORT || 8080);
const bind = process.env.STUDIO_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
app.listen(port, bind, () => console.log(`Portfolio server listening on ${port}`));
