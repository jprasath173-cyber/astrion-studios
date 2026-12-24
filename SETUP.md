# ASTRION STUDIOS — Android-friendly setup

This is a custom-coded, responsive comic website with a public reader and a private episode-upload dashboard.

## What is included
- `index.html` — public ASTRION STUDIOS website
- `styles.css` — corporate dark visual identity and responsive layout
- `app.js` — public episode catalogue and comic reader
- `admin.html` + `admin.js` — private sign-in and episode uploader
- `config.js` — your Supabase connection settings
- `supabase_setup.sql` — database, access rules and public image bucket

## Part A — Create the backend (free tier is enough to start)
1. On your phone, open https://supabase.com/ and create an account.
2. Create a new project named `astrion-studios`. Save the database password somewhere safe.
3. Wait until the project finishes setting up.
4. Open **SQL Editor** in the Supabase dashboard.
5. Open `supabase_setup.sql` from this project, copy all its contents, paste them into SQL Editor and press **Run**.
6. Open **Authentication → Users → Add user**. Create your administrator email and password. If there is an option to confirm the user, confirm it.
7. Open **Project Settings → API** (sometimes shown as API Keys). Copy the Project URL and the `anon` / publishable public key. Never copy the `service_role` or secret key into this website.
8. Open `config.js` in a text editor. Replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_KEY` with the values you copied. Keep the quotation marks.
9. In Supabase, open **Authentication → Users**, tap your user and copy its UUID / User ID.
10. Return to **SQL Editor** and run this command, replacing the example UUID with yours:
   `insert into public.admin_users (user_id) values ('YOUR-USER-UUID-HERE');`
   This grants your account studio administrator access. Do not add public users to this table.

## Part B — Publish the website
1. Create a free account at https://www.netlify.com/ or https://pages.cloudflare.com/.
2. Extract the ZIP on your Android phone using your file manager or an archive app.
3. Upload the extracted website folder to your chosen static hosting provider using its dashboard's manual deploy / upload option, if available. If the provider requires Git, use its browser-based GitHub import workflow instead.
4. Your public site will be available at the hosting URL it gives you. Keep `index.html`, `styles.css`, `config.js`, `app.js`, `admin.html` and `admin.js` together in the same folder.
5. Visit the public URL. The homepage will show sample preview cards until you publish your own episodes.

## Part C — Upload your first comic
1. Open your website URL followed by `/admin.html`.
2. Sign in using the administrator email and password you created in Supabase.
3. Enter the episode number, title, saga and arc.
4. Select a cover image (optional).
5. Select comic page images in the correct reading order. On Android, use the file picker and select Page 1 first, Page 2 second, etc. If your picker does not preserve selection order, upload a smaller batch or rename files with clear numbered prefixes and select them in order.
6. Leave “Publish immediately” checked to make it public, or uncheck it to save a draft.
7. Press **Upload episode & publish**. Wait for the success message.
8. Open the public homepage and refresh. Your published episode should appear.

## Important safety and maintenance
- The Supabase anon / publishable key is designed to be visible in a public website. Database Row Level Security (RLS) protects the data. Never put a service-role key or database password in `config.js`.
- Keep your admin password private and enable strong account security.
- This starter currently uploads page images and stores their public URLs. The image files are public to anyone who has their URL; that is expected for a public comic site.
- The Delete button removes the episode record and its page records. It does not automatically delete the stored image files; remove those from Supabase Storage if you need to reclaim space.
- Large comic scans can use substantial storage and bandwidth. Resize/compress pages before upload and check the current free-tier limits of your hosting and backend providers.
- This is a first production-style starter, not a complete enterprise platform. Before a large public launch, add a custom domain, backups, privacy/contact pages, analytics only if desired, and test uploads from another device.
- Only publish artwork, characters, logos and other material you own or have permission to use. If using third-party game characters or assets, check the relevant rights and platform terms before commercializing or presenting it as an official partner.
