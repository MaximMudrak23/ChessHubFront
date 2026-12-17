# ChessHub Frontend

Frontend for **ChessHub** — an online chess platform where players can compete against both humans and bots.

Bots have their own profiles and Elo ratings. Playing strength is configurable when supported by the engine. Matchmaking is handled by the ChessHub backend.

The project also includes player profile customization, an administration panel, a player search page, achievements, statistics, and real-time gameplay powered by WebSockets.

## Tech Stack

- React
- TypeScript
- Vite
- SCSS
- Socket.IO Client
- React Router
- Zustand
- Framer Motion
- Lottie React
- clsx

## How to run?

Run commands from root ChessHubFront directory.
Requires Node.js 24 LTS, npm, and a running ChessHub backend (`http://localhost:3000` by default).

### First time setup:

Install Node.js (includes npm). Install Git if you need to clone the repositories.

```bash
npm ci # First setup or after dependency/lockfile changes
```

**Start frontend** (each development session):

```bash
npm run dev
```

**After start**

- Browser: Open `http://localhost:5173` (or the URL displayed by Vite).

- Backend: API requests and Socket.IO connect directly to `VITE_API_URL` (`http://localhost:3000` by default). Set `VITE_API_URL` before starting Vite or building the frontend to use another address.

- Stop: Press `Ctrl+C` in the frontend terminal.

- Auto-restart: Changes in frontend source files are reflected automatically. No rebuild is needed during development.

**Warning:** Start ChessHubBack separately using its README instructions.

## Other
## Built image — no automatic restart

Build the frontend Docker image (adjust VITE_API_URL to the backend address reachable from your browser):

```bash
docker build --build-arg VITE_API_URL=http://localhost:3000 -t chesshub-front .
```

Run it (the backend must be reachable from your browser):

```bash
docker run --rm --name chesshub-front \
  -p 127.0.0.1:8080:80 chesshub-front
```

Open `http://localhost:8080`.

After code changes, rebuild the image and start a new container.

## Checks

```bash
npm run lint
npm run build
```

- lint — checks code for linting issues.
- build — checks and creates the production frontend bundle.

## Host on your Wi-Fi

Replace `<YOUR_LOCAL_IP>` with your computer's local IP address.

**macOS (terminal):**

```bash
VITE_API_URL=http://<YOUR_LOCAL_IP>:3000 npm run dev -- --host 0.0.0.0
```

**Windows (powershell):**

```powershell
$env:VITE_API_URL = "http://<YOUR_LOCAL_IP>:3000"
npm run dev -- --host 0.0.0.0
```

Start the backend using its Wi-Fi instructions. On another device connected to the same Wi-Fi, open `http://<YOUR_LOCAL_IP>:5173`.

### How to find `<YOUR_LOCAL_IP>` address

To find your local IP address, run in the terminal:

**Windows (PowerShell):**

Find **IPv4 Address** under your active Wi-Fi adapter.

```powershell
ipconfig
```

**macOS (terminal):**

```bash
ipconfig getifaddr en0
```

### Browser sessions

The browser sends the API's HttpOnly cookie with HTTP and Socket.IO requests. Set the backend's `CLIENT_URL` to the frontend origin you actually open. For local use, keep the same hostname or LAN IP on both URLs even when the ports differ. For production, use HTTPS and host the frontend and API on the same site, such as `app.example.com` and `api.example.com`. Users must sign in once after switching from Bearer JWTs.

### Production security headers

Set `VITE_API_URL` to the backend origin before building. The build generates `dist/_headers` for Cloudflare Pages. The Docker build turns the same file into Nginx configuration. Other static hosts need the equivalent response headers on the entry page and SPA routes.

The policy allows scripts from this frontend, API and Socket.IO connections to the configured backend, and media from this site, the backend, or `res.cloudinary.com`. It also allows the existing Google Fonts stylesheets and fonts. The 404 animations use keyframes with the SVG light Lottie player. Adding a third-party resource requires updating the appropriate directive and testing the production build.
