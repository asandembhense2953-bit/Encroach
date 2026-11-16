# Encroach website

React (Vite) front end for Encroach Business Solutions and Projects. Front end only: there is no backend yet. Sign in, sign up and the profile work in demo mode (see "Sign in and sign up" below), and search is a demo screen.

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
| Sign in (`/signin`), Sign up (`/signup`) | Built |
| Check your email (`/check-email`), Email confirmed (`/confirm-email`), Forgot password (`/forgot-password`) | Built |
| My profile (`/profile`) | Built. Only for signed-in users: name, surname, cellphone number, address (all editable) and email (read only) |
| Careers, Gallery | Show a "Coming soon" page on purpose |
| Any other address | Shows a "Page not found" page |

Every page gets the navbar and footer from `src/components/Layout.jsx`.

### Adding the next page

1. Create `src/pages/About.jsx` (one file per page; split big pages into `src/pages/about/`).
2. Add one line to `src/App.jsx`: `<Route path="about" element={<About />} />`
3. Put its text in `src/data/content.js`.

## Sign in and sign up
The Sign in and Sign up buttons are in the top bar and in the side menu. They open real pages, not pop-ups.

The steps are: Sign up, then Check your email, then the link in the email opens Email confirmed, then Sign in, then My profile.

**Demo mode.** All the code that would talk to the backend is in one file: `src/auth/authApi.js`. For now it saves to the browser (localStorage), no password is stored, no real email is sent, and any password works for a confirmed account. The Check your email page shows a "Confirm my email" button as a stand-in for the link in the email. Each function in that file has a note saying which backend endpoint replaces it. When the backend is ready, change those functions and set `DEMO` to `false`; the pages do not change.

Other auth files: `src/auth/AuthContext.jsx` (who is signed in), `src/auth/RequireAuth.jsx` (keeps signed-out visitors off My profile), `src/auth/validate.js` (the form checks), `src/pages/auth/` (the pages).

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
- Build the backend: sign up with a confirmation email, sign in, profile load and save. Then replace the stand-in in `src/auth/authApi.js`.
- Replace the sample news stories and Home page sample text with real content.
- Replace the `#` social links with the real company pages.
- Confirm which contact emails are correct (the footer, contact page and mentor file differ slightly).
