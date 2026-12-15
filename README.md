# green

## Vercel deployment

Set the Vercel project root directory to `web`. Configure `VITE_API_URL` in the
Vercel Production environment to the deployed backend API base URL, including
`/api` (for example, `https://api.example.com/api`). Do not use localhost for a
production deployment. Redeploy after changing the environment variable.

The `vercel.json` rewrite serves the SPA entry point for client-side routes, so
refreshing or directly opening routes such as `/login` works.
