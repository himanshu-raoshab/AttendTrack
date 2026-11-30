# Deploying AttendTrack

You need three things: a **MongoDB database**, a host for the **Express API**, and a host for the
**React client**. Option A deploys API and client together as one service (simplest). Option B uses
separate hosts (Render for the API, Vercel or Netlify for the client).

---

## 1. Create the database (MongoDB Atlas, free)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster.
2. **Database Access** → add a database user (username + strong password).
3. **Network Access** → add IP `0.0.0.0/0` (lets cloud hosts connect).
4. **Connect → Drivers** → copy the connection string and add the database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/attendtrack?retryWrites=true&w=majority`
5. (Optional) seed demo data from your machine:
   ```bash
   cd server && cp .env.example .env   # put the Atlas URI in MONGO_URI
   npm install && npm run seed
   ```

Generate two different JWT secrets:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 2. Push the code to GitHub

```bash
cd attendtrack
git init
git add .
git status                 # double-check: no .env files are listed
git commit -m "AttendTrack capstone"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
The root `.gitignore` excludes `.env`, `node_modules/` and build output.

---

## Option A – one service on Render (API + client together)

Express serves the built React app when `SERVE_CLIENT=true`, so you get one URL and no CORS setup.

**Blueprint (fastest):** Render dashboard → **New → Blueprint** → pick your repo. `render.yaml`
is detected. Enter `MONGO_URI` and `CLIENT_URL` (your Render URL, e.g. `https://attendtrack.onrender.com`)
when prompted. JWT secrets are generated for you.

**Manual:** **New → Web Service** → connect the repo, then:

| Setting | Value |
|---|---|
| Runtime | Node |
| Build command | `npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Environment variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `SERVE_CLIENT` | `true` |
| `MONGO_URI` | your Atlas URI |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | two different random strings |
| `JWT_ACCESS_EXPIRES` / `JWT_REFRESH_EXPIRES` | `15m` / `7d` |
| `CLIENT_URL` | `https://<your-service>.onrender.com` |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAMESITE` | `lax` |
| `APP_TIMEZONE` | e.g. `Asia/Kolkata` |

Deploy, then open `https://<your-service>.onrender.com`. Do not set `PORT`; Render sets it.
(Railway works the same way: same build/start commands and variables.)

---

## Option B – API on Render, client on Vercel or Netlify

### API (Render Web Service)
- Root directory: `server`
- Build: `npm install` · Start: `npm start`
- Variables: as in the table above, but `SERVE_CLIENT=false`,
  `CLIENT_URL=https://<your-app>.vercel.app` (comma-separate multiple origins),
  `COOKIE_SECURE=true`, **`COOKIE_SAMESITE=none`** (the refresh cookie must work cross-site).

### Client (Vercel)
- New Project → import the repo → **Root directory: `client`**, framework: Vite
- Build: `npm run build` · Output: `dist`
- Environment variable: `VITE_API_URL=https://<your-api>.onrender.com` (no trailing `/api`)
- `client/vercel.json` (included) rewrites deep links such as `/teacher` to the SPA:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```
- Netlify: base `client`, build `npm run build`, publish `client/dist`, same `VITE_API_URL`; the SPA rule is already included in
  `client/public/_redirects` (`/*  /index.html  200`).

---

## 3. Verify the deployment

```bash
curl https://<api-host>/api/health          # {"success":true,"status":"ok",...}
curl -X POST https://<api-host>/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"teacher@attendtrack.edu","password":"Teacher@123"}'
```
In Postman, set `baseUrl` to `https://<api-host>/api` and run the collection.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `MongoServerSelectionError` | Atlas Network Access must allow `0.0.0.0/0`; check the user/password in `MONGO_URI` (URL-encode special characters). |
| CORS error in the browser | `CLIENT_URL` must exactly match the client origin (scheme + host, no trailing slash). |
| Logged out on every refresh (Option B) | Set `COOKIE_SAMESITE=none` and `COOKIE_SECURE=true` on the API. |
| 404 on page reload (Vercel/Netlify) | Add the SPA rewrite shown above. |
| First request slow on Render free tier | The free service sleeps after inactivity, so the first request wakes it (~30 s). |
