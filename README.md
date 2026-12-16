# Platform owner frontend

Run npm ci and npm run dev in this directory. Open http://127.0.0.1:5174/login with a platform owner account. The school portal runs separately at http://localhost:5173/login. Keep the hostnames distinct so the two browser sessions use different host cookies.

The development server forwards /api and /health to http://localhost:3000. Set VITE_API_PROXY_TARGET in .env to change the target. Restart the shared backend after changing CORS_ORIGINS.

Run npm run build to produce dist. For deployment, serve dist on a dedicated origin, forward /api and /health to the ERP backend and serve index.html for application routes. Add the owner origin to backend CORS_ORIGINS and keep session cookies host-only. Keep backend credentials out of this app.
