# Remote TTS

Remote TTS is a browser-only text-to-speech relay. A listener creates a short room code, senders join from any browser, and submitted text appears instantly on the listener page and is spoken aloud with the browser Speech Synthesis API.

## Features

- React + TypeScript frontend with Tailwind CSS and Framer Motion.
- Lightweight Node.js backend with Express and Socket.IO.
- Six-character room codes generated with cryptographic randomness.
- Multiple senders per listener room.
- Listener presence, typing indicators, active-room message history, and delivery receipts.
- Browser Speech Synthesis controls for voice, pitch, rate, and volume.
- Auto-speak, queue, interrupt, and optional notification sound toggles.
- QR code and copy button for joining rooms.
- Input sanitization, XSS-safe React rendering, and per-socket send rate limiting.
- Premium dark liquid-glass interface inspired by modern Apple media surfaces.

## Project Structure

```text
.
├── server/
│   └── index.ts              # Express + Socket.IO backend
├── src/
│   ├── components/           # Reusable glass UI components
│   ├── hooks/                # Speech queue and pointer glow hooks
│   ├── lib/                  # Socket and formatting helpers
│   ├── pages/                # Home, listener, and sender screens
│   ├── styles/index.css      # Tailwind and liquid-glass CSS
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── tsconfig.server.json
├── vercel.json
└── vite.config.ts
```

## Local Installation

```bash
npm install
cp .env.example .env
npm run dev
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The Socket.IO backend runs at [http://localhost:3001](http://localhost:3001).

## Environment Variables

```bash
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
VITE_SOCKET_URL=http://localhost:3001
```

- `PORT`: backend port.
- `CLIENT_ORIGIN`: comma-separated list of allowed frontend origins, or `*` for permissive local testing.
- `VITE_SOCKET_URL`: public URL of the Socket.IO backend used by the React frontend.

## Production Build

```bash
npm run build
npm start
```

The production server serves `dist/` and the Socket.IO backend from the same Node process.

## Deployment

### Replit full-stack deployment

Replit can run the persistent Node process needed by Socket.IO.

1. Import this repository into Replit.
2. Add environment variables:
   ```bash
   PORT=3001
   CLIENT_ORIGIN=https://your-repl-name.your-user.repl.co
   VITE_SOCKET_URL=https://your-repl-name.your-user.repl.co
   ```
3. Set the run command:
   ```bash
   npm install && npm run build && npm start
   ```
4. Open the Replit web URL and create a listener room.

### Vercel frontend + persistent backend

Vercel does not host long-lived Socket.IO WebSocket servers in ordinary serverless deployments. Use Vercel for the React frontend and host the Node backend on Replit, Render, Railway, Fly.io, or another persistent Node host.

1. Deploy the backend elsewhere with:
   ```bash
   npm install
   npm run build
   npm start
   ```
2. In Vercel, set:
   ```bash
   VITE_SOCKET_URL=https://your-backend.example.com
   ```
3. In the backend host, set `CLIENT_ORIGIN` to your Vercel frontend URL:
   ```bash
   CLIENT_ORIGIN=https://your-project.vercel.app
   ```
4. Deploy the frontend:
   ```bash
   npx vercel --prod
   ```

The included `vercel.json` builds the Vite app and rewrites all routes to `index.html`.

If `VITE_SOCKET_URL` is missing on a `*.vercel.app` deployment, the app shows a backend configuration error instead of sitting on “Reconnecting” forever. That error means the frontend deployed correctly, but the persistent Socket.IO server is not reachable from the browser.

## Security Notes

- Room codes use an alphabet without ambiguous characters and are generated with `crypto.randomInt`.
- The backend validates room codes and trims/sanitizes message text.
- Messages are rendered as React text, never injected as HTML.
- Message length is capped at 1000 characters.
- Each sender socket has a token-bucket rate limit of 8 messages per 10 seconds.
- No accounts, cookies, or persistent database are used.

## Usage

1. On the listener device, click **Listen** and share the room code or QR code.
2. On another device, open the join link or click **Send** and enter the code.
3. Type text and press **Enter** or **Send**.
4. The listener page displays and speaks the message immediately.
