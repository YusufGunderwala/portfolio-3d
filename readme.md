# Yusuf Gundarwala — Interactive Portfolio

An interactive studio showcasing Yusuf’s development projects, creative work, social profiles and résumé. Contact: yusufgunderwala0@gmail.com. The original software license is retained in LICENSE.md.

Contact delivery uses the Gmail API. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN in the server environment after authorizing the owner account with the gmail.send scope. Never put credentials in static files or commit them. Without configuration, the form indicates that sending is unavailable. See tools/gmail-setup.md.

<br>

To setup a dev environment:

```bash
# Clone the repository

# Install dependencies 
npm i

# Run the local dev server
npm run dev
```

To serve a production build:

```bash
# Install dependencies if not already done - 'npi i'

# Build for production
npm run build

# Serve the build using express
npm start
```
## Publishing and search

Set `SITE_URL` to the final public HTTPS address before the production build. Include the path for a subdirectory deployment. For example, `https://example.com/` or `https://example.com/studio/`. Do not use the sample URL on a live deployment.

- Build with `npm run build` and publish `public/`. For Vercel, set `SITE_URL` in the Production environment and keep previews non-indexable. Builds without a final URL also use `noindex`.
- Verify the homepage and `/work/`, then run `node tools/check-seo.cjs` with the same `SITE_URL`. The build creates canonical URLs, robots directives and an XML sitemap for that address.
- Connect the domain and verify it in Google Search Console. Submit the final `sitemap.xml` once the HTTPS site is live. Set your production URL as canonical and redirect alternate domains where you control them.
- The static build works independently of Gmail. For live form delivery, deploy the contact endpoint with a trusted origin and abuse controls, configure the Gmail credentials as server secrets and verify a real test message. GitHub Pages serves static files only.
