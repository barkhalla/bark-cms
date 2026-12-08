# Quickstart: Access Control

```bash
npm run test:acceptance   # domain scenarios, content on disk
npm run test:github       # same scenarios + history, content in the fake GitHub
npm run test:ui           # browser: local mode + GitHub mode with sign-in (auth.feature)
```

Try GitHub mode against a real repository on your machine:

```bash
GITHUB_REPO=you/your-site GITHUB_CLIENT_ID=… GITHUB_CLIENT_SECRET=… \
SESSION_SECRET=$(openssl rand -base64 32) npm run dev
```

The GitHub App's callback URL must then be `http://localhost:5173/auth/callback`. Deployment: docs/deploying.md, "Netlify with GitHub sign-in".
