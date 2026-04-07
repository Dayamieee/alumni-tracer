# Lyceum of Alabang Alumni Tracer

A simple, client-side web app for managing alumni-related content. It provides a public landing page, user login/sign-up, a user home and profile, and an admin area for content and account management.

## Project Structure

- HTML files in project root
- CSS in `css/`
- JavaScript in `js/`
- Images in `images/`

## Tech Stack

- Bootstrap 5.3 (CDN)
- Bootstrap Icons (CDN)
- Vanilla JS and browser `localStorage`

## Getting Started

### Quick Start (no install)
1. Open `landingPage.html` directly in your browser.
2. Navigate via links to other pages (e.g., `login.html`, `userHome.html`).

### Recommended: Run a local static server
- VS Code Live Server extension, or
- Node:

```bash
npx serve .
```

- Python:

```bash
python -m http.server 5500
```
Then open `http://localhost:5500/landingPage.html`.

## Pages and Roles

- `landingPage.html` – Public landing page
- `login.html` – Sign up / Sign in
- `userHome.html` – User dashboard (requires login)
- `userProfile.html` – User profile
- `adminDashboard.html` – Admin overview
- `contentMn.html` – Manage announcements, jobs, surveys
- `alumniLib.html` – Alumni library
- `accountMn.html` – Manage accounts (admin-only)
- `settings.html` – System settings (admin-only)

Role guard is enforced client-side. Pages check the logged-in user’s role to allow/deny access.

## Data Storage

- Uses browser `localStorage` for users and content.
- To reset the app, clear the site’s local storage:
  - Open browser DevTools → Application/Storage → Clear Local Storage.

## Styling and Scripts

- Global/shared styles in `css/style.css`.
- Page-specific styles in `css/<page>.css`.
- Page scripts in `js/<page>.js`.
- Keep all custom CSS/JS inside `css/` and `js/` and reference with:

```html
<link rel="stylesheet" href="css/yourFile.css">
<script src="js/yourFile.js"></script>
```

## Dependencies

- Bootstrap CSS/JS and Icons are loaded via CDN for reliability:
  - `https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css`
  - `https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js`
  - `https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css`

### Optional offline usage
1. Install Node.js.
2. From the project root:
   ```bash
   npm install
   ```
3. Switch HTML links from CDN back to `./node_modules/...` if you prefer local assets.

## Common Tasks

- Add a new page:
  1. Create `newPage.html` in root.
  2. Add `css/newPage.css` and `js/newPage.js` as needed.
  3. Include references in the HTML head/body.

- Update branding/assets:
  - Replace files in `images/` and update paths in HTML/CSS.

## Troubleshooting

- Design not loading:
  - Ensure internet connection for CDN assets.
  - If offline, use the optional offline steps above.

- Icons not showing:
  - Verify the Bootstrap Icons CDN link in the page head.

- Buttons/carousel not working:
  - Ensure the Bootstrap bundle script is included at the end of the HTML and loads without errors.

- Access denied to admin pages:
  - The current user lacks the required role. Log in with an account that has `admin` or `superadmin`.

## Notes

- This is a frontend-only demo. All data is stored locally in the browser and will not persist across different browsers or devices.

