# YCC Admission Compliance Ledger

A UK student admission compliance & visa readiness checker. React + Vite frontend,
with a Netlify serverless function proxying the AI eligibility check to the
Anthropic API (so your API key never reaches the browser).

## 1. Get an Anthropic API key

Create one at https://console.anthropic.com/settings/keys — copy the key
(starts with `sk-ant-...`). This is separate from your claude.ai login.

## 2. Deploy to Netlify

### Option A — Git-connected (recommended, auto-redeploys on push)

1. Push this folder to a GitHub/GitLab/Bitbucket repo.
2. In Netlify: **Add new site → Import an existing project** → pick the repo.
3. Build settings are already set via `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
4. Before the first deploy (or right after), go to
   **Site configuration → Environment variables** and add:
   - `ANTHROPIC_API_KEY` = your key from step 1
5. Deploy. Netlify builds the frontend and deploys the function automatically.

### Option B — Netlify CLI (fastest for a one-off deploy)

```bash
npm install -g netlify-cli
cd ycc-compliance
npm install
netlify login
netlify init          # links/creates a Netlify site
netlify env:set ANTHROPIC_API_KEY sk-ant-xxxxxxxx
netlify deploy --prod
```

### Option C — Drag-and-drop (no function support — quickest but AI check won't work)

Dragging just the `dist` folder onto Netlify's dashboard deploys the static
site only; serverless functions need Option A or B to go live. Use this only
if you want to preview the form UI without a live AI check.

## 3. Test it

Open the deployed URL, fill in a case file, and run the compliance check.
If you see "Could not complete the compliance check," open
**Netlify → Functions → claude → logs** to see the underlying error
(usually a missing/incorrect `ANTHROPIC_API_KEY`).

## Local development

```bash
npm install
netlify dev    # runs Vite + the function together on one local port
```

Plain `npm run dev` also works for UI-only iteration, but the AI check
needs `netlify dev` (or a deployed site) since it relies on the function.

## Notes

- No database — each check is a one-time, in-memory session as requested.
  Nothing is persisted between page loads.
- Model used: `claude-sonnet-4-6`, called server-side from
  `netlify/functions/claude.js`.
- Styling: Tailwind CSS (config already included) + Google Fonts
  (Fraunces / Inter / IBM Plex Mono), matching the YCC navy/gold/teal identity.
