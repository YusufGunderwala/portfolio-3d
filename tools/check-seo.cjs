const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const directory = path.resolve(process.argv[2] || 'public');
const input = process.env.SITE_URL;
const base = input ? new URL(input.endsWith('/') ? input : input + '/') : null;
const indexable = Boolean(base) && !['preview', 'development'].includes(process.env.VERCEL_ENV);
const read = file => fs.readFileSync(path.join(directory, file), 'utf8');
const assertFile = file => assert(fs.statSync(path.join(directory, file)).isFile(), 'Missing ' + file);
const titles = new Set();
for (const [file, route, type] of [['index.html', '', 'WebSite'], ['work/index.html', 'work/', 'ProfilePage']]) {
    const url = new URL(route, base || 'https://preview.invalid/');
    const { document } = new JSDOM(read(file), { url }).window;
    assert(document.title.includes('Yusuf Gundarwala'));
    assert(document.querySelector('meta[name="description"]').content.length > 55);
    assert.equal(document.querySelector('meta[property="og:title"]').content, document.title);
    assert(read(file).indexOf('property="og:title"') < 1024, 'Share metadata must appear early in the HTML');
    assert.equal(document.querySelector('meta[name="twitter:card"]').content, 'summary_large_image');
    assert.equal(document.querySelector('link[rel="canonical"]')?.href, base ? url.href : undefined);
    assert.equal(document.querySelector('meta[name="robots"]').content.startsWith('index'), indexable);
    assert.equal(document.querySelector('meta[property="og:image"]')?.content, base ? new URL('images/studio-share.jpg?v=2', base).href : undefined);
    assert.equal(document.querySelector('meta[property="og:url"]')?.content, base ? url.href : undefined);
    assert.equal(document.querySelectorAll('link[rel="canonical"]').length, base ? 1 : 0);
    assert.equal(JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@type'], type);
    assert(document.querySelector('h1').textContent.includes('Yusuf Gundarwala'));
    for (const link of document.querySelectorAll('a[href],img[src],link[rel=icon],link[rel=apple-touch-icon]')) {
        const target = new URL(link.getAttribute('href') || link.getAttribute('src'), url);
        if (target.origin !== url.origin) continue;
        const prefix = base ? base.pathname : '/';
        assert(target.pathname.startsWith(prefix), 'Broken subdirectory route ' + target.href);
        let relative = decodeURIComponent(target.pathname.slice(prefix.length));
        if (!relative || relative.endsWith('/')) relative += 'index.html';
        assertFile(relative);
    }
    if (route) {
        for (const section of ['development', 'creative', 'contact']) assert(document.getElementById(section));
    } else assert(document.querySelector('a[href="./work/"]'));
    titles.add(document.title);
}
assert.equal(titles.size, 2);
const robots = read('robots.txt');
const xml = new JSDOM(read('sitemap.xml'), { contentType: 'text/xml' }).window.document;
const locs = [...xml.querySelectorAll('loc')].map(loc => loc.textContent);
assert.deepEqual(locs, indexable ? [base.href, new URL('work/', base).href] : []);
assert.equal(robots.includes('Sitemap:'), indexable);
if (indexable) assert(robots.includes(new URL('sitemap.xml', base).href));
assertFile('favicon.ico');
assertFile('images/studio-share.jpg');
assert(!fs.existsSync(path.join(directory, 'images/preview-new.jpg')));
assert(!fs.readdirSync(directory).some(file => file.endsWith('.map')));
assert(!fs.existsSync(path.join(directory, 'private')));
console.log('PASS: ' + (indexable ? 'production' : 'non-indexable preview') + ' metadata, crawlable links, structured data, icons, social image, robots and sitemap.');
