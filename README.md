# Encroach website

React (Vite) front end for Encroach Business Solutions and Projects. The backend (Node, Express, MySQL) is in the `server/` folder. See "Run the whole system" below. Search is a demo screen.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Needs Node 18 or newer. When you host the build, set the host to send every URL to `index.html` (a "single page app" fallback), so a refresh on `/about` still works.

## Pages

| Page | Status |
| --- | --- |
| Home (`/`) | Built: hero, intro, services, how we work, news, call to action |
| About, Services, Delivered Projects, News, Contact | Built |
| Sign in, Sign up, Verify OTP, Forgot password, Change password | Built, connected to the backend |
| My profile (`/profile`) | Students only. Tabs: My details, Institutions, Programmes for me, My applications (with progress, admin comments and document upload) |
| Admin (`/admin`) | Admins and the super admin. Dashboard, Internships and learnerships, Applications (review, accept, reject), Admins (super admin only) |
| Careers, Gallery | Show a "Coming soon" page on purpose |
| Any other address | Shows a "Page not found" page |

Every page gets the navbar and footer from `src/components/Layout.jsx`.

### Adding the next page

1. Create `src/pages/About.jsx` (one file per page; split big pages into `src/pages/about/`).
2. Add one line to `src/App.jsx`: `<Route path="about" element={<About />} />`
3. Put its text in `src/data/content.js`.

## Run the whole system

1. Start XAMPP and turn on MySQL (and Apache if you want phpMyAdmin).
2. Backend: `cd server`, `npm install`, copy `.env.example` to `.env` and fill it in (database password, JWT_SECRET, OTP_SECRET, super admin email and password). Then:
   ```bash
   npm run db:setup       # creates the database, tables and indexes
   npm run db:seed        # roles, institutions, the one super admin  (use db:seed:demo to also add test data)
   npm start              # http://localhost:4000/api
   ```
3. Front end (in the main folder): `npm install`, `npm run dev`. It talks to `http://localhost:4000/api`. For the live site, build with `VITE_API_URL=https://your-api-host/api npm run build`, and add the website address to `CORS_ORIGINS` in `server/.env`.

**Email.** In `server/.env`, `MAIL_MODE=file` saves each email as a file in `server/outbox/` (good for testing, the OTP code is inside). `MAIL_MODE=smtp` sends real email through your SMTP settings.

**Important:** keep the quotes around `SUPERADMIN_PASSWORD="..."` in `.env`, otherwise a `#` in the password is cut off.

**Hosting.** GitHub Pages can only host the React front end. The `server/` backend and MySQL need a separate host.

Tests: `cd server && npm run db:setup && npm run db:seed:demo && npm test`.

Front end auth files: `src/auth/api.js` (all calls to the backend), `AuthContext.jsx`, `RequireAuth.jsx`, `validate.js`.

## Edit the content

All text, menu items, footer links and social links are in `src/data/content.js`.
Home sections, dropdown items and the PARTNER and GROW slides are sample copy. The LEARN slide matches the approved design.
Social links are `#` for now. Replace them with the real company pages.

## What is where

- `src/App.jsx` the list of pages (routes)
- `src/components/` parts used on every page: Navbar, Footer, Layout, Drawer, SearchPanel, Icons
- `src/pages/Home.jsx` the Home page, built from `src/pages/home/` sections
- `src/styles.css` design tokens, navbar, hero, panels; `src/styles/` Home, footer and placeholder page styles
- `public/hero.webp` hero photo (cut-out, the left person is softened to match the design)
- `docs/` the designs this was built from

## Next steps

- Replace the sample logo in `src/components/Icons.jsx` and `public/favicon.svg` with the official file if it differs.
- Qualification check is a stand-in: it reads the `qualification_records` table. Replace it with the real source once we know how Encroach holds this data.
- Encrypt ID numbers at rest (POPIA).
- Replace the sample news stories and Home page sample text with real content.
- Replace the `#` social links with the real company pages.
- Confirm which contact emails are correct (the footer, contact page and mentor file differ slightly).
