# Render Hosting Guide — CSC 423 TCP Multi-User Chat

This guide walks you through pushing this project to GitHub and deploying it on **Render** (free tier, no credit card required).

---

## 1. How the app runs on Render

Render Web Services expose **one public HTTPS/WSS port (`443`)** at `https://<your-app>.onrender.com`, which Render's edge proxy forwards internally to the port in `process.env.PORT`.

Because Render does not expose arbitrary raw TCP ports (like port `5000`):
- **On Render (`ENABLE_RAW_TCP=false`)**: Only the HTTP + WebSocket server runs, listening on `0.0.0.0:$PORT`. Browser users and `src/ws-client.js` connect over **`wss://`** (WebSocket over TLS over TCP).
- **Locally (`ENABLE_RAW_TCP=true`, default)**: Both the raw TCP server (`5000`) and HTTP/WebSocket server (`8080`) run, so you can demonstrate raw TCP sockets (`src/client.js`) and perform plain-text Wireshark captures.

The repository already includes [`render.yaml`](../render.yaml) and [`src/server.js`](../src/server.js) pre-configured for this.

---

## 2. Before you deploy: push the project to GitHub

> **Note:** Remember **not** to commit `node_modules/` or `.env` files. Your [`.gitignore`](../.gitignore) already excludes `node_modules/`, `.env`, `*.env`, `logs/`, `*.pem`, and `*.key`.

### Option A — Using Git in PowerShell (recommended)
If `git` is not yet installed on Windows (`git --version` fails), install Git for Windows from [git-scm.com](https://git-scm.com/), restart PowerShell, and configure your identity once:

```powershell
git config --global user.name "Obiwumma C Pascal"
git config --global user.email "your-email@example.com"
```

Create a new empty repository on GitHub (for example `csc423-tcp-chat`), then run these commands inside `csc423-tcp-chat-render`:

```powershell
git init
git add .
git commit -m "CSC 423 TCP multi-user chat"
git branch -M main
git remote add origin https://github.com/<your-username>/csc423-tcp-chat.git
git push -u origin main
```

### Option B — Using GitHub Web Upload (no Git CLI needed)
1. Create a new repository on GitHub (e.g., `csc423-tcp-chat`).
2. Click **Add file → Upload files**.
3. Upload the project files (`src/`, `public/`, `tests/`, `experiments/`, `docs/`, `package.json`, `package-lock.json`, `render.yaml`, `.gitignore`, `.env.example`, `README.md`), making sure **not** to upload `node_modules/`.
4. Click **Commit changes** to `main`.

---

## 3. Deploy to Render

You can deploy using **Blueprint (`render.yaml`)** or **Manual Web Service**. Both give the exact same result.

### Method 1 — Blueprint (fastest, uses `render.yaml`)
1. Sign up or log in at [render.com](https://render.com) using your **GitHub** account.
2. On the Render Dashboard, click **New → Blueprint**.
3. Authorize GitHub access if prompted, and select your `csc423-tcp-chat` repository.
4. Render automatically reads [`render.yaml`](../render.yaml):
   - **Name:** `csc423-tcp-chat`
   - **Runtime:** `node`
   - **Plan:** `free`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
   - **Environment Variable:** `ENABLE_RAW_TCP = false`
5. Click **Apply** to start the build and deployment.

### Method 2 — Manual Web Service
1. On the Render Dashboard, click **New → Web Service**.
2. Connect your GitHub account and select `csc423-tcp-chat`.
3. Fill in the settings:

| Setting | Value |
|---|---|
| **Name** | `csc423-tcp-chat` *(or another unique name; gives `https://<name>.onrender.com`)* |
| **Region** | `Frankfurt` *(or closest available region)* |
| **Branch** | `main` |
| **Language / Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | `Free` |

4. Under **Environment Variables**, add:
   - `ENABLE_RAW_TCP` = `false`
   - *(Do **not** set `PORT`; Render injects `PORT` automatically.)*
5. Under **Advanced → Health Check Path**, enter `/health`.
6. Click **Create Web Service**.

---

## 4. Verify the deployment

Watch the **Logs** tab on Render until you see:

```text
[INFO] Raw TCP port disabled (ENABLE_RAW_TCP=false)
[INFO] HTTP/WebSocket server listening on 0.0.0.0:10000
```
*(The port number may vary; Render picks it via `PORT`.)*

Once the status badge turns **Live**:

1. **Health check:** Open `https://<your-app>.onrender.com/health` in a browser.
   You should see:
   ```json
   {"ok":true,"users":0}
   ```
2. **Browser test (User 1):** Open `https://<your-app>.onrender.com` on your laptop, pick a username (e.g., `ada`), and join.
3. **Phone / second user test (User 2):** Open the same URL on your phone (or a second browser window), join as `tobi`, and exchange group messages, `/msg ada hello`, and `@bot help`.
4. **Terminal WebSocket client test (User 3, optional):**
   ```powershell
   node src/ws-client.js --url wss://<your-app>.onrender.com --name kemi
   ```
5. **Check Render Logs:** Open the Render Dashboard → **Logs** tab to see `CONNECT`, `JOIN`, and `DISCONNECT` lines with timestamps and IP:port pairs.

---

## 5. Evidence to capture for your CSC 423 report

Save screenshots in `docs/screenshots/` for:
- Render Dashboard showing the service status **Live** and public URL.
- Render **Logs** showing `CONNECT` / `JOIN` / `DISCONNECT`.
- Browser + phone chatting simultaneously on `https://<your-app>.onrender.com`.
- `https://<your-app>.onrender.com/health` returning `{"ok":true,"users":...}`.
- Optional Wireshark capture on Wi-Fi (`tcp.port == 443`) showing TLS handshake and encrypted **Application Data** when chatting on Render (contrasted with plain-text JSON on local port `5000`).

See [`docs/render-cloud-architecture.svg`](./render-cloud-architecture.svg) for the cloud architecture diagram.

---

## 6. Updating and troubleshooting

- **Updating the app:** Any new commit pushed to `main` on GitHub triggers an automatic redeploy on Render. Active users will briefly disconnect when Render restarts the container (`SIGTERM` triggers a graceful shutdown message).
- **Slow first load (~1 minute):** Free Render instances spin down after 15 minutes with no inbound HTTP/WebSocket traffic. Open your Render URL a few minutes before your live demo so it is awake.
- **"No open ports detected" during deploy:** Ensure `src/server.js` listens on `process.env.PORT` and `0.0.0.0` (already implemented).
- **WebSocket fails to connect in browser:** Ensure you opened `https://` (not `http://`), so `public/index.html` automatically connects using `wss://`.
- **In-memory state resets:** Chat users and messages are stored in memory (`ChatRoom`), so restarting or redeploying clears active sessions; users simply rejoin.
- **Cost:** `$0` on Render's Free plan (750 free instance hours/month per workspace, no card required).
