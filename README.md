# CSC 423 – Multi-User Real-Time Chat over TCP (Render version)

A multi-user chat application that demonstrates the TCP/IP transport layer.

| Where | Port | Protocol | Client |
|---|---|---|---|
| Local (your laptop) | 5000 | Raw TCP sockets, newline-delimited JSON | `src/client.js` (terminal) |
| Local (your laptop) | 8080 | HTTP + WebSocket (over TCP) | browser `http://localhost:8080`, or `src/ws-client.js` |
| Render (public) | 443 (HTTPS/WSS) → app's `PORT` | WebSocket over TLS over TCP | browser `https://<app>.onrender.com`, or `src/ws-client.js --url wss://<app>.onrender.com` |

Render only exposes one public port for web traffic (HTTP/WebSocket), so the raw TCP port is used locally (and for the Wireshark experiments) and switched off on Render with `ENABLE_RAW_TCP=false`.

## Run locally
```bash
npm install
npm start                                             # TCP :5000 and web :8080
node src/client.js --host 127.0.0.1 --port 5000 --name ada   # raw TCP terminal client
node src/ws-client.js --url ws://localhost:8080 --name tobi  # WebSocket terminal client
# or open http://localhost:8080 in a browser
npm test                                              # 16 automated tests
```

## Client commands
`text` group message · `/msg <user> <text>` private · `/users` · `/ping` · `/quit` · `/crash` (raw TCP client only: abrupt RST) · `@bot help`

## Deploy to Render
1. Push this repo to GitHub.
2. Render dashboard → **New → Web Service** → connect the repo.
3. Runtime **Node**, Build command `npm install`, Start command `npm start`, Instance type **Free**.
4. Environment variable: `ENABLE_RAW_TCP` = `false`. Health check path: `/health`.
5. Deploy. Your app is at `https://<name>.onrender.com`.

(Or use **New → Blueprint** and select this repo: `render.yaml` contains the same settings.)

## Message format
Each message is one JSON object. On the raw TCP port each ends with `\n` (TCP is a byte stream); over WebSocket the frames mark message boundaries.

| Client → server | Server → client |
|---|---|
| `join {username}`, `chat {text}`, `dm {to,text}`, `list`, `ping {t}`, `leave` | `welcome`, `chat {from,text,ts}`, `dm`, `system`, `users`, `pong`, `error {message}` |

## Experiments
- `experiments/compare.js`: TCP vs UDP, 100 numbered messages (`npm run compare:udp`, `npm run compare:tcp`)
- `experiments/perf.js`: round-trip time (`rtt`), throughput (`sink` + `bulk`), slow receiver (`--pause-ms`)
- `experiments/scripted-client.js`: scripted client closing with FIN or RST
- `experiments/run-experiments.sh`: all experiments automatically on Linux (needs root, tcpdump, tshark, iptables)
