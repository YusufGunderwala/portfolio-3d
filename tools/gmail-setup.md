# Gmail connection - owner setup

The contact UI and Gmail sender are ready. Actual delivery requires owner authorization.

## Google Cloud setup
1. Sign in to Google Cloud Console using yusufgunderwala0@gmail.com. Open the project selector beside the Google Cloud logo, choose New project, and create Yusuf Portfolio.
2. Select the project. Under APIs & Services > Library, enable Gmail API.
3. Open Google Auth Platform. Configure the app name as Yusuf Portfolio, with the owner email for support/contact. For a personal Gmail account choose External audience. In Testing, add only yusufgunderwala0@gmail.com as a test user.
4. Under Clients, create a Web application OAuth client named Portfolio local setup. Set this exact Authorized redirect URI:
   http://127.0.0.1:4196/oauth2/callback
5. Download the client JSON into private/gmail-client.json in this project, outside static/ and public/. Never paste secrets into chat.
6. Run npm run gmail:connect. Open the local link printed by the command. Sign in as the owner and approve the email-sending permission yourself. The helper also requests basic email identity to verify the owner account; it does not request inbox access.
7. Successful authorization saves private/gmail-auth.json, ignored by Git. The server reads this file locally; deployed servers must instead use GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN secret environment variables. No setup endpoints are installed in the public server.
8. Reload Contact and submit one deliberate test to the owner email. Verify the enquiry and confirmation copy in Gmail before declaring live delivery complete.

## Before deployment
- Google External apps in Testing can have refresh tokens expire after seven days with Gmail scopes. Configure production status and complete any Google requirements before relying on permanent delivery.
- Store credentials in hosting secrets, never browser code. Local credentials are plain JSON kept outside served directories, not an encrypted vault.
- A Node server is required for /api/contact; static-only hosting cannot send these emails.
- Requests are same-origin and limited to five per IP per hour per process. Configure a trusted proxy and shared limiter according to the eventual hosting architecture.
- At most three PNG/JPEG/PDF reference files totaling 5 MB; signatures checked, attached to owner message only, never stored on disk.

References:
https://developers.google.com/identity/protocols/oauth2/web-server
https://developers.google.com/identity/protocols/oauth2#expiration
https://developers.google.com/workspace/gmail/api/guides/sending
