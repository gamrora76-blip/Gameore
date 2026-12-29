# Gameora venue manager

Run these commands from the venue-manager directory.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use `/#login`, `/#signup`, or `/#reset` to open a form directly.
Run `npm run build` to generate the production files in `dist/`.

The React frontend uses Tailwind CSS through the Vite plugin. Shared controls live in
`src/components`. The authentication views share `src/pages/AuthPage.jsx`.
Its submit handler displays a local notice. It sends no credentials and creates no session.
