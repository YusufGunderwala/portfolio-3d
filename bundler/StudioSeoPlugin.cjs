const title = 'Yusuf Gundarwala | 3D Portfolio & Creative Studio';
const description = 'Explore Yusuf Gundarwala’s development projects, Android apps, video edits and thumbnail design in an interactive 3D studio.';
const workTitle = 'Development Projects & Creative Work | Yusuf Gundarwala';
const workDescription = 'Browse Yusuf Gundarwala’s websites, Android apps, Python projects, video edits and thumbnail designs, with project links and contact details.';
const socialImage = 'images/studio-share.jpg?v=2';
const profiles = [
    'https://github.com/YusufGunderwala',
    'https://www.linkedin.com/in/yusuf-gundarwala-617a06197/',
    'https://www.instagram.com/__yusuf.g__/',
    'https://codepen.io/Yusufgunderwala',
];

const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

function siteUrl(value) {
    if (!value) return null;
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
        throw new Error('SITE_URL must be a public HTTPS URL, without query parameters or fragments.');
    }
    url.pathname = url.pathname.replace(/\/*$/, '/');
    return url;
}

module.exports = class StudioSeoPlugin {
    apply(compiler) {
        const name = 'StudioSeoPlugin';
        const base = siteUrl(process.env.SITE_URL);
        const index = Boolean(base) && !['preview', 'development'].includes(process.env.VERCEL_ENV);
        compiler.hooks.thisCompilation.tap(name, compilation => {
            const { RawSource } = compiler.webpack.sources;
            const stage = compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT;
            compilation.hooks.processAssets.tap({ name, stage }, () => {
                const person = { '@type': 'Person', name: 'Yusuf Gundarwala', sameAs: profiles };
                if (base) {
                    person['@id'] = new URL('work/#yusuf', base).href;
                    person.url = new URL('work/', base).href;
                }

                for (const [file, route, pageTitle, summary] of [
                    ['index.html', '', title, description],
                    ['work/index.html', 'work/', workTitle, workDescription],
                ]) {
                    const asset = compilation.getAsset(file);
                    if (!asset) continue;
                    const url = base && new URL(route, base).href;
                    const image = base && new URL(socialImage, base).href;
                    const metadata = [
                        ['name', 'robots', index ? 'index, follow, max-image-preview:large' : 'noindex, follow'],
                        ['name', 'author', 'Yusuf Gundarwala'],
                        ['property', 'og:type', route ? 'profile' : 'website'],
                        ['property', 'og:site_name', 'Yusuf Gundarwala Studio'],
                        ['property', 'og:title', pageTitle],
                        ['property', 'og:description', summary],
                        ['property', 'og:locale', 'en_IN'],
                        ['name', 'twitter:card', 'summary_large_image'],
                        ['name', 'twitter:title', pageTitle],
                        ['name', 'twitter:description', summary],
                    ];
                    if (base) metadata.push(
                        ['property', 'og:url', url],
                        ['property', 'og:image', image],
                        ['property', 'og:image:secure_url', image],
                        ['property', 'og:image:type', 'image/jpeg'],
                        ['property', 'og:image:width', '1200'],
                        ['property', 'og:image:height', '630'],
                        ['property', 'og:image:alt', 'Yusuf Gundarwala’s interactive studio with a MacBook, Studio Display and iPad'],
                        ['name', 'twitter:image', image],
                    );
                    const schema = route
                        ? { '@type': 'ProfilePage', name: pageTitle, description: summary, mainEntity: person }
                        : { '@type': 'WebSite', name: 'Yusuf Gundarwala Studio', description: summary, author: person };
                    if (url) schema.url = url;

                    const head = [
                        ...(url ? ['<link rel="canonical" href="' + escape(url) + '">'] : []),
                        ...metadata.map(([attr, key, value]) => '<meta ' + attr + '="' + key + '" content="' + escape(value) + '">'),
                        '<script type="application/ld+json">' +
                            JSON.stringify({ '@context': 'https://schema.org', ...schema }).replace(/</g, '\\u003c') +
                        '</script>',
                    ].join('');
                    const html = asset.source.source().toString().replace(/<meta\s+charset=[^>]+>/i, charset => charset + head);
                    compilation.updateAsset(file, new RawSource(html));
                }

                const urls = index ? ['', 'work/'].map(route =>
                    '<url><loc>' + escape(new URL(route, base).href) + '</loc></url>') : [];
                const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
                    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>\n';
                compilation.emitAsset('sitemap.xml', new RawSource(sitemap));
                // Keep crawl access so preview noindex tags can be read.
                const robots = 'User-agent: *\nAllow: /\n' +
                    (index ? 'Sitemap: ' + new URL('sitemap.xml', base).href + '\n' : '');
                compilation.emitAsset('robots.txt', new RawSource(robots));
            });
        });
    }
};
