# CSC 423 TCP Chat Project — Complete Guide (Render version)

**Student:** OBIWUMMA C PASCAL · **Matric:** VUG/CSC/24/12422
**Course:** CSC 423 – Computer Networks and Communication · **Lecturer:** Mr. Thomas Baidoo
**Institution:** Veritas University, Abuja

This guide explains the whole assignment from the beginning and how to build, test, deploy (on **Render**), investigate and defend it. It comes with a ready project folder (`csc423-tcp-chat-render.zip`). If you start a new chat, attach this file **and** the zip, then paste the prompt in Part 14.

---

## Contents

1. The assignment (what was asked)
2. The big decision: Render, and what it changes
3. TCP and networking basics you must understand
4. The design of the app
5. Tools to install
6. Building the app, step by step
7. Testing locally
8. Deploying on Render, step by step
9. Wireshark basics
10. The four TCP experiments, step by step
11. The TCP vs UDP comparison
12. Answers to all the report questions
13. The report and the deliverables
14. Defence preparation, troubleshooting, and the prompt for a new chat

---

# Part 1 — The assignment

## 1.1 The task in one sentence

Design, implement and deploy a **multi-user real-time chat application using TCP socket programming**, then show that you understand the **transport layer** (TCP, UDP, ports, sockets, connections, reliability) through packet captures, experiments and a report.

## 1.2 Application requirements (from Mr. Thomas)

- A server that accepts multiple client connections.
- TCP-based client–server communication.
- User identification using usernames or nicknames.
- Real-time messaging between at least two users.
- Group chat or one-to-one messaging.
- Proper connection and disconnection handling.
- JSON or another clear message format.
- Explanation of the transport-layer concepts used.

The assignment document also expects: message framing that copes with messages split or combined by TCP; input validation; server logs; testing with **at least three clients at once**, including one that disconnects and reconnects while others stay connected.

## 1.3 TCP and UDP analysis — questions the report must answer

1. Why is TCP suitable for (normal) chat messages?
2. What (transport-layer) guarantees does TCP provide?
3. What are the major differences between TCP and UDP?
4. Which parts of a chat application could reasonably use UDP?
5. What happens when UDP messages are lost or arrive out of order?
6. How do sockets and port numbers enable communication between client and server processes?
7. What happens when a TCP client disconnects?

**Also explain:** why TCP needs application-level message framing; what TCP cannot guarantee after connection failure; and how your packet captures support your conclusions.

## 1.4 Compulsory practical TCP investigations

- **Experiment 1 – Connection establishment:** use Wireshark to capture SYN, SYN-ACK and ACK. Identify the client/server IP addresses, port numbers and TCP sequence/acknowledgment information.
- **Experiment 2 – Packet loss and retransmission:** introduce controlled packet loss on a local test network (for example Linux `tc netem`). Capture and explain TCP retransmission and recovery.
- **Experiment 3 – Connection termination:** compare a normal disconnect with an abrupt client termination. Examine observable FIN/ACK or RST packets and explain server-side cleanup.
- **Experiment 4 – Flow control and performance:** measure message latency or round-trip time and throughput under two test conditions. Examine advertised TCP receive windows where observable and explain the results.

Each experiment needs a `.pcap` file and annotated screenshots.

## 1.5 TCP versus UDP practical comparison

Build a small **separate** UDP sender/receiver (not a replacement for the TCP chat). Send at least **100 numbered messages** with each protocol under comparable **baseline** and **controlled-loss** conditions. Record received-message counts, order, latency and observed recovery; discuss what your results do and do not prove.

## 1.6 Cloud deployment requirements

The brief says deploy on **AWS, Microsoft Azure or Google Cloud (GCP)**, and the deployment must include:
- a publicly accessible application URL or connection details;
- a cloud architecture diagram;
- deployment and execution instructions;
- evidence of at least two users communicating simultaneously;
- an explanation of the cloud services used.

Also: open only the ports you need, keep secrets out of GitHub, give a short cost estimate, and explain whether TLS is used and why.

## 1.7 Important rules

- Approved languages: Python, Java, JavaScript/Node.js, C/C++, Go. (We use **JavaScript/Node.js**.)
- Core messaging must demonstrate TCP socket communication.
- WebSockets are permitted for browser-based interfaces, **provided you explain their relationship with TCP**.
- UDP is optional and limited to supplementary features or comparison experiments.
- Do not expose API keys, passwords or credentials in your GitHub repository.
- You must be able to explain how the transport layer works in your implementation.

The lecturer's WhatsApp message also said: *"The assignment is to build a chatbot using WebSockets and deploy it on either AWS or Azure."* "Chatbot" here means a chat app; we add a small `@bot` responder anyway.

## 1.8 Deliverables

| Deliverable | Description |
|---|---|
| Source code | A Git repository containing complete, runnable source code |
| README | Instructions for installing, running, testing and deploying the application |
| Architecture diagram | A diagram showing clients, server, ports, database if used, and cloud services |
| Transport-layer report | A document explaining TCP/UDP, sockets, ports, connections, reliability and design decisions |
| Deployment evidence | Public URL, screenshots and deployment instructions |
| Demonstration | A live demonstration or recorded video showing two or more users chatting |
| Reflection | A short discussion of challenges faced and transport-layer concepts learned |

## 1.9 How the defence works (from a recorded session with another student)

Mr. Thomas reads your report while asking questions, and makes you work live:
- "How do you get your own IP address?" → `ipconfig /all`.
- "Open Wireshark, start capturing, go to your app and send a message."
- He expands the TCP header and asks: what is SYN, what is PSH, what are these flags ("they are all what?" → control flags in the TCP header).
- He clicks **[Conversation completeness]** in Wireshark.
- He asks whether the connection is secured and whether we should be able to see the message.
- He checks the handshake is complete (the other student filtered only SYN and it looked "incomplete").
- The brief also warns he may ask you to change the port live, fix a broken connection, or explain a capture.

---

# Part 2 — The big decision: Render, and what it changes

## 2.1 What Render is

Render is a hosting platform. You connect your GitHub repository, click deploy, and Render builds and runs your Node.js app and gives you a public link like `https://csc423-tcp-chat.onrender.com`. No servers, firewalls or SSH to manage.

Facts to know (checked December 2026, from Render's own pages):
- No credit card is required for the free tier. Render grants 750 free instance hours per workspace per month.
- Free web services spin down after 15 minutes without inbound traffic and take about a minute to spin back up.
- All public traffic to a web service goes to a **single port** — this includes WebSocket connections.
- Render's edge proxy accepts HTTPS from the internet, terminates TLS, and forwards plain HTTP to your app on the port Render gives it (the `PORT` environment variable).

## 2.2 The three consequences for this assignment

1. **No public raw TCP port.** Only web traffic (HTTP/WebSocket) can reach a Render app. So:
   - Browser users (and a terminal WebSocket client) use the Render link.
   - The raw TCP socket server (port 5000) is still built and demonstrated **locally** on your laptop, and is used for the Wireshark experiments.
   - In the report you say: "Core messaging runs over TCP; on Render it is carried as WebSocket over TCP (permitted by the brief); the raw TCP socket implementation is demonstrated locally."
2. **Encrypted traffic.** Render serves HTTPS/WSS, so a Wireshark capture of your laptop talking to Render shows **TLS "Application Data"** — you cannot read the chat text. To show readable JSON, capture the app running **locally** (plain TCP). This is actually a useful contrast to explain.
3. **Render is not on the approved cloud list.** The brief names AWS, Azure or GCP, and the WhatsApp message said AWS or Azure. Other students used Render, but **ask Mr. Thomas (or the class rep) whether Render is acceptable before you rely on it.** Mention it in the report's design decisions honestly.

## 2.3 The resulting design

```
                         LOCAL (your laptop)                         CLOUD (Render)
 Terminal client ──raw TCP :5000, newline JSON──┐
 Terminal client ──raw TCP :5000────────────────┤                 Browser ──HTTPS/WSS (443)──┐
                                                ├─► server.js      Phone   ──HTTPS/WSS (443)──┤
 Browser ──HTTP + WebSocket :8080───────────────┤   (one room)     ws-client ─WSS (443)───────┤
 ws-client ──WebSocket :8080────────────────────┘                                            ▼
                                                         Render edge (TLS ends) ─HTTP/WS─► server.js on $PORT
                                                                                           (ENABLE_RAW_TCP=false)
```

Same code in both places. Locally it opens two ports; on Render it opens only the web port that Render assigns.

---

# Part 3 — TCP and networking basics you must understand

Read this slowly. Every later part uses it.

## 3.1 The post-office picture

- **IP address** = the building (which computer).
- **Port** = the flat number (which program on that computer). 0–65535.
- **Packet** = an envelope.
- **TCP** = registered mail: pages numbered, receipts for each, lost pages re-sent.
- **UDP** = postcards: fast, no numbers, no receipts, nobody tells you if one is lost.

## 3.2 Transport layer

The transport layer delivers data **process to process** (program to program) using port numbers. IP alone only gets packets computer to computer.

## 3.3 Ports and sockets

- The server **listens** on a fixed port (5000 for raw TCP, 8080 for web locally; Render's `PORT` in the cloud).
- The client's operating system picks a temporary **ephemeral port** for its side.
- A **socket** is one endpoint: IP + port.
- A **TCP connection** is identified by four values: (client IP, client port, server IP, server port). That is how one server port serves many users: each connection's four values differ. The kernel uses them to **demultiplex** incoming data to the right socket.
- Port ranges: 0–1023 well-known, 1024–49151 registered, 49152–65535 dynamic.

## 3.4 The TCP header (what you click in Wireshark)

| Field | Plain meaning |
|---|---|
| Source / destination port | Which programs |
| Sequence number (Seq) | Number of the first data byte in this segment |
| Acknowledgment number (Ack) | The next byte I expect from you |
| Flags | SYN, ACK, PSH, FIN, RST, URG — on/off control bits |
| Window (Win) | How much free receive buffer I have |
| Checksum | Detects corruption |
| Options | MSS, window scale, SACK, timestamps (agreed in the SYN) |

**Flags:**
- **SYN** (synchronize): "let's start; here's my starting number".
- **ACK**: "I received everything up to this number".
- **PSH** (push): "this packet has data; hand it to the app now".
- **FIN** (finish): "I have nothing more to send" — polite close.
- **RST** (reset): "abort now" — abrupt close.

**Two formulas:** next Seq = Seq + Len. Ack sent back = the other side's Seq + Len. SYN and FIN each use one sequence number; a plain ACK uses none.

## 3.5 The connection life cycle

1. **Handshake:** SYN → SYN-ACK → ACK. (The third packet is ACK only.)
2. **Data:** `[PSH, ACK]` segments carry data; the other side ACKs.
3. **Close:** FIN, FIN+ACK, ACK (three packets when the middle ACK and FIN are combined — this is how the lecture notes draw it). Or a single **RST** for an abrupt close.
4. Silent failure (power cut): nothing is sent; only keep-alive or a timeout detects it.

## 3.6 Reliability, flow control, congestion control

- **Retransmission:** no ACK in time → resend. Three duplicate ACKs → **fast retransmit**. Out-of-order data waits; the app always gets bytes in order.
- **Flow control:** the receiver advertises a **window** (free buffer). Window 0 = sender must wait.
- **Congestion control:** slow start (window grows fast) then congestion avoidance (grows slowly); on loss it backs off. Timeout → slow start again; 3 duplicate ACKs → congestion avoidance.

## 3.7 TCP is a stream → message framing

TCP delivers a continuous stream of bytes and does **not** keep message boundaries. Two messages can arrive glued together, or one message in pieces. So the app defines a rule: **every JSON message ends with a newline `\n`**. The receiver buffers bytes until it sees `\n`. This is called **framing**.

## 3.8 WebSocket and its relationship with TCP

Browsers cannot open raw TCP sockets. A browser opens a TCP connection, sends an HTTP request with `Upgrade: websocket`, the server replies `101 Switching Protocols`, and from then on **the same TCP connection** carries WebSocket frames in both directions. WebSocket sits **on top of** TCP; TCP still provides reliability, ordering, flow control. WebSocket adds its own framing, so no `\n` is needed there. On Render, TLS sits between them: WebSocket → TLS → TCP (that's `wss://`).

## 3.9 UDP in one paragraph

UDP has no handshake, no sequence numbers, no ACKs, no resending, no ordering. Each datagram is one message, whole or lost. Good for voice/video, games, typing indicators, DNS. Bad for chat text.

---

# Part 4 — The design of the app

## 4.1 Files and what they do

| File | Job |
|---|---|
| `src/protocol.js` | Message rules: `LineFramer` (newline framing), `encode`/`decode` JSON, username/text validation |
| `src/room.js` | Chat logic: user list, join, group chat, private messages, leave, errors — doesn't care how a user connected |
| `src/bot.js` | `@bot help / time / users / echo / tcp` replies |
| `src/logger.js` | Timestamped logs |
| `src/server.js` | Raw TCP server (port 5000) + HTTP/WebSocket server (port 8080 locally, `PORT` on Render) + heartbeat + shutdown |
| `src/client.js` | Terminal client over **raw TCP** (local) — includes `/crash` (sends RST) |
| `src/ws-client.js` | Terminal client over **WebSocket** — works with Render (`wss://`) |
| `public/index.html` | Browser client |
| `tests/run-tests.js` | 16 automated tests |
| `experiments/compare.js` | TCP vs UDP, 100 numbered messages |
| `experiments/perf.js` | RTT, throughput, slow receiver (flow control) |
| `experiments/scripted-client.js` | Scripted client that closes with FIN or RST |
| `experiments/run-experiments.sh` | All experiments automatically (Linux only) |
| `render.yaml` | Render settings (optional Blueprint) |

## 4.2 Message format

| Client → server | Example |
|---|---|
| join | `{"type":"join","username":"ada"}` |
| chat | `{"type":"chat","text":"hello"}` |
| dm (private) | `{"type":"dm","to":"tobi","text":"hi"}` |
| list / ping / leave | `{"type":"list"}`, `{"type":"ping","t":1733000000000}`, `{"type":"leave"}` |

| Server → client | Example |
|---|---|
| welcome | `{"type":"welcome","username":"ada","users":["ada"],"text":"..."}` |
| chat / dm | `{"type":"chat","from":"ada","text":"hello","ts":1733000000123}` |
| system | `{"type":"system","event":"join","username":"tobi","text":"tobi joined the chat"}` |
| users / pong / error | `{"type":"error","message":"Username already taken"}` |

Rules: username 2–16 letters/digits/_, unique (case-insensitive), not `bot/server/system/admin`; text 1–500 characters; must join first; bad input → `error` reply and the connection stays open; a line over 8 KB with no newline closes that connection.

## 4.3 Disconnection handling (server)

| Node event | TCP meaning | Action |
|---|---|---|
| `end` | Client sent FIN (polite) | Log, send our FIN |
| `error` (ECONNRESET) | Client sent RST (abrupt) | Log |
| `timeout` / keep-alive failure | Client silent or vanished | Destroy socket |
| `close` | Always last | **One cleanup:** remove user, broadcast "left", update list |

For WebSocket users, a **heartbeat** pings every browser every 20 s; no pong back = dead connection removed. It also stops networks dropping "idle" connections.

## 4.4 Concurrency

Node.js uses a single-threaded **event loop**: the operating system tells Node when any socket has a connection, data or a close, and Node runs the matching callback. One process serves many users; each connection has its own socket object and framing buffer.

---

# Part 5 — Tools to install (Windows 10)

1. **Node.js LTS** (22.x) from nodejs.org. Check: `node -v` and `npm -v` in PowerShell.
2. **Git** from git-scm.com. Check: `git --version`. Set your identity once:
   `git config --global user.name "Obiwumma C Pascal"` and `git config --global user.email "<your email>"`.
3. **VS Code** from code.visualstudio.com.
4. **GitHub account** (you have one).
5. **Render account**: render.com → Sign up with GitHub (free, no card).
6. **Wireshark** from wireshark.org — during install, tick **Install Npcap** and the Npcap option **"Support loopback traffic"** (so you get "Adapter for loopback traffic capture" for local captures).
7. **clumsy** (for Experiment 2 on Windows): jagt.github.io/clumsy — a small tool that drops packets on purpose. Run as administrator. Antivirus may warn because it uses a network driver.

**Opening PowerShell in your project folder:** open the folder in File Explorer, click the address bar, type `powershell`, press Enter.

---

# Part 6 — Building the app, step by step

You can unzip `csc423-tcp-chat-render.zip` and read along, or build file by file. Order matters: protocol → room → server → clients → tests → experiments.

## Step 1: Create the project

```powershell
mkdir csc423-tcp-chat
cd csc423-tcp-chat
npm init -y
npm install ws
mkdir src, public, tests, experiments, docs
```
Add to `package.json`:
```json
"scripts": {
  "start": "node src/server.js",
  "client": "node src/client.js",
  "client:ws": "node src/ws-client.js",
  "test": "node tests/run-tests.js",
  "compare:udp": "node experiments/compare.js local --proto udp --count 100",
  "compare:tcp": "node experiments/compare.js local --proto tcp --count 100"
},
"engines": { "node": ">=18" }
```
Create `.gitignore`:
```
node_modules/
.env
*.env
!.env.example
logs/
*.pem
*.key
```

## Step 2: `src/protocol.js` — framing and validation

The heart of the TCP part. Key class:
```js
class LineFramer {
  constructor(maxLineBytes = 8 * 1024) {
    this.decoder = new StringDecoder('utf8');   // keeps split multi-byte characters intact
    this.buffer = '';
    this.maxLineBytes = maxLineBytes;
  }
  push(chunk) {
    this.buffer += this.decoder.write(chunk);
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop();                  // incomplete tail waits for more bytes
    if (Buffer.byteLength(this.buffer) > this.maxLineBytes) { this.buffer = ''; throw new Error('LINE_TOO_LONG'); }
    return lines.map((l) => l.replace(/\r$/, '')).filter((l) => l.trim().length > 0);
  }
}
const encode = (obj) => JSON.stringify(obj) + '\n';
```
Plus `decode(line)` (JSON.parse with errors → `{ok:false,error}`), `validateUsername`, `validateText`.
**Explain it as:** "TCP gives me bytes; `push` keeps the unfinished part in a buffer and returns only complete lines. A message split across reads is reassembled; several messages in one read are separated."

## Step 3: `src/room.js` — chat logic

A `ChatRoom` class with a `Map` of clients. Each client object has `id`, `transport` (`'tcp'` or `'websocket'`), `remote` (IP:port), `username`, `send(obj)`, `close()`. Methods: `addClient`, `removeClient` (broadcast "left"), `broadcast`, `handleMessage` with cases `join`, `chat`, `dm`, `list`, `ping`, `leave`, default → error. Because every client has the same `send()`, TCP and WebSocket users share one room.

## Step 4: `src/server.js` — the two listeners

Configuration (Render sets `PORT`):
```js
const HOST = process.env.HOST || '0.0.0.0';
const TCP_PORT = Number(process.env.TCP_PORT || 5000);
const WEB_PORT = Number(process.env.PORT || process.env.WEB_PORT || 8080);
const ENABLE_RAW_TCP = process.env.ENABLE_RAW_TCP !== 'false';
```
**Raw TCP part:**
```js
const tcpServer = net.createServer((socket) => {          // runs after SYN, SYN-ACK, ACK
  const client = { id: nextId++, transport: 'tcp',
    remote: `${socket.remoteAddress}:${socket.remotePort}`, username: null,
    send(obj) { if (!socket.destroyed && socket.writable) socket.write(encode(obj)); },
    close() { socket.end(); } };                          // end() sends FIN
  room.addClient(client);
  socket.setNoDelay(true);          // no Nagle delay for small messages
  socket.setKeepAlive(true, 30000); // detect vanished peers
  socket.setTimeout(IDLE_TIMEOUT_MS);
  const framer = new LineFramer();
  socket.on('data', (chunk) => { /* framer.push → decode → room.handleMessage */ });
  socket.on('end', () => socket.end());                   // FIN received
  socket.on('error', (err) => log.warn(err.code));        // e.g. ECONNRESET = RST
  socket.on('close', (hadError) => room.removeClient(client, hadError ? 'error/reset' : 'closed'));
});
```
**Web part:** an `http.createServer` that serves `public/index.html` and `/health`, plus `new WebSocketServer({ server: httpServer, maxPayload: 8*1024 })`. On `connection`, build the same kind of client object with `send(obj){ ws.send(JSON.stringify(obj)) }`. **Heartbeat:**
```js
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
}, 20000);
// in 'connection':  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
```
**Start:** `httpServer.listen(WEB_PORT, HOST)`; `if (ENABLE_RAW_TCP) tcpServer.listen(TCP_PORT, HOST)`. Handle SIGTERM (Render sends it on redeploy) by notifying clients and closing.

## Step 5: Clients

- `src/client.js`: `net.connect({host, port})`, prints `local IP:port -> server IP:port`, same `LineFramer`, `readline` for typing. Commands `/msg`, `/users`, `/ping`, `/quit` (FIN), `/crash` (`socket.resetAndDestroy()` = RST).
- `src/ws-client.js`: same commands over `new WebSocket(url)`; use `--url wss://<app>.onrender.com`.
- `public/index.html`: join box, messages, online list. It connects with
  `new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`)` — so it automatically uses `wss://` on Render and `ws://` locally.

## Step 6: Tests and experiments
Copy `tests/run-tests.js` and the `experiments/` files from the zip (explained in Parts 7, 10, 11).

---

# Part 7 — Testing locally

1. `npm start` → you should see `TCP chat server listening on 0.0.0.0:5000` and `HTTP/WebSocket server listening on 0.0.0.0:8080`.
2. Second PowerShell: `node src/client.js --host 127.0.0.1 --port 5000 --name ada`
3. Third PowerShell: `node src/client.js --host 127.0.0.1 --port 5000 --name tobi`
4. Browser: `http://localhost:8080`, join as `kemi`. Chat between all three. Try `/msg tobi hi`, `@bot help`, `/users`, `/ping`.
5. Close one client, keep the others chatting, reopen it with the same name (reconnect test).
6. `npm test` → **16/16 tests passed**. Tests cover: framing (split, combined, split UTF-8, 1 byte per write over TCP), malformed input, username/text rules, oversized line, three clients, private messages, reconnect, RST cleanup, WebSocket↔TCP in one room, bot, web page.

Screenshot the three-client chat and the test output for your evidence.

---

# Part 8 — Deploying on Render, step by step

## 8.1 Push to GitHub
```powershell
git init
git add .
git commit -m "CSC 423 TCP multi-user chat"
git branch -M main
git remote add origin https://github.com/<your-username>/csc423-tcp-chat.git
git push -u origin main
```
Public or private both work with Render (it asks for GitHub access); public is easier for the lecturer.

## 8.2 Create the web service
1. render.com → **Dashboard → New → Web Service**.
2. **Connect a repository** → authorise GitHub → choose `csc423-tcp-chat`.
3. Fill in:
   | Setting | Value |
   |---|---|
   | Name | `csc423-tcp-chat` (becomes `https://csc423-tcp-chat.onrender.com` if free) |
   | Region | Frankfurt (closest to Nigeria among the usual options) |
   | Branch | `main` |
   | Runtime / Language | Node |
   | Build command | `npm install` |
   | Start command | `npm start` |
   | Instance type | **Free** |
4. **Environment variables** → add `ENABLE_RAW_TCP` = `false`. (Do **not** set `PORT`; Render sets it.)
5. **Advanced → Health check path** → `/health`.
6. Click **Create Web Service**. Watch the log: `npm install` … then `HTTP/WebSocket server listening on 0.0.0.0:10000` (or another port) and "Your service is live".

Alternative: **New → Blueprint**, pick the repo; Render reads `render.yaml` with the same settings.

## 8.3 Test it
- Browser: open `https://<name>.onrender.com`, join, chat.
- Phone on mobile data: same link, second user. **That's your two-users evidence.**
- Terminal: `node src/ws-client.js --url wss://<name>.onrender.com --name pas`
- Health: `https://<name>.onrender.com/health` shows `{"ok":true,"users":N}`.
- Render dashboard → **Logs**: shows CONNECT / JOIN / DISCONNECT lines with IP:port (screenshot for evidence).

## 8.4 Updating
Every `git push` to `main` redeploys automatically. Redeploys disconnect current users (Render restarts the app) — expected.

## 8.5 Things to know
- First visit after 15 idle minutes takes ~1 minute (spin-up). Open the link a few minutes before your demo.
- The free service can be restarted by Render at any time; in-memory users are lost — the app is designed to handle that (users just rejoin).
- Render handles TLS (HTTPS/WSS) for you, so the deployed traffic **is encrypted**.
- Cost: $0 (free instance, no card).

## 8.6 Cloud services to explain in the report
| Service | Role |
|---|---|
| Render Web Service (Free instance) | Runs the Node.js server; builds from GitHub on every push |
| Render edge / load balancer | Public HTTPS endpoint, terminates TLS, forwards HTTP/WebSocket to the app's `PORT` |
| Managed TLS certificate | Encrypts browser traffic (HTTPS/WSS) on the `onrender.com` domain |
| GitHub | Source of the deployment |
| Render logs and health check | Show connections; restart the app if `/health` fails |

Cloud architecture diagram to draw: Users (laptop browser, phone, ws-client) → Internet → **Render edge (HTTPS/WSS :443, TLS ends)** → **Web service container** (Node.js `server.js` listening on `$PORT`, chat room in memory) ← GitHub (auto-deploy). Note: raw TCP 5000 not exposed on Render.

---

# Part 9 — Wireshark basics

- Start screen lists adapters: **Wi-Fi** (traffic leaving your laptop) and **Adapter for loopback traffic capture** (traffic inside your laptop, `127.0.0.1`).
- Double-click an adapter to capture. Red square = stop. Blue fin = start again.
- **Filter bar:** type a display filter, press Enter (green = valid).
- Panels: packet list (top), packet details (middle — expand **Transmission Control Protocol**), bytes (bottom — your JSON is readable here for plain TCP).
- **Follow → TCP Stream** (right-click a packet): shows the conversation as text — one JSON message per line on port 5000.
- **Statistics → Flow Graph**: draws the handshake/data/close as arrows.
- **Conversation completeness** (in the TCP details): SYN=1, SYN-ACK=2, ACK=4, DATA=8, FIN=16, RST=32. "Complete, WITH_DATA (31)" = handshake + data + FIN; 47 = with RST instead of FIN.
- Save: **File → Save As** → `.pcapng`.
- Annotated screenshot: `Win + Shift + S`, click the notification, draw with the pen, save.

Filters you'll use:
| Filter | Shows |
|---|---|
| `tcp.port == 5000` | Raw TCP chat (local) |
| `tcp.port == 8080` | Local web + WebSocket |
| `tcp.port == 443` | Traffic to Render (HTTPS/WSS) |
| `tcp.flags.syn == 1` | Handshake packets |
| `tcp.flags.fin == 1 \|\| tcp.flags.reset == 1` | Closes |
| `tcp.analysis.retransmission \|\| tcp.analysis.duplicate_ack` | Loss recovery |
| `tcp.analysis.zero_window` | Flow control |
| `websocket` | WebSocket frames |
| `udp` | UDP packets |

**Plain vs encrypted:** capture local port 5000/8080 → readable JSON. Capture Render (port 443) → TLS handshake ("Client Hello", "Server Hello") then "Application Data" — unreadable. Explain: "Locally my TCP is plaintext so you can see my messages; on Render, TLS encrypts them."

---

# Part 10 — The four TCP experiments, step by step (Windows)

Run the server locally (`npm start`) unless stated. Use two or three PowerShell windows.

## Experiment 1 — Connection establishment
1. `ipconfig /all` → note your Wi-Fi IPv4 address (for the report/defence).
2. Wireshark → **Adapter for loopback traffic capture** → filter `tcp.port == 5000`.
3. `node src/client.js --host 127.0.0.1 --port 5000 --name pas` → send `hello` → `/quit`.
4. Stop, save `exp1-handshake.pcapng`.
5. Read: row 1 SYN (Seq 0), row 2 SYN-ACK (Seq 0, Ack 1), row 3 ACK (Seq 1, Ack 1); then `[PSH, ACK]` with your JSON; then FIN. Note ports (client ephemeral → 5000), the SYN options (MSS, window scale, SACK).
6. Optional contrast: capture **Wi-Fi** with `tcp.port == 443` while opening your Render link → handshake + TLS, encrypted data.

**Explain:** each side picks a random starting number; the server acknowledges the client's number + 1 because SYN uses one number; after the ACK the connection is established and `net.createServer`'s callback runs.

## Experiment 2 — Packet loss and retransmission (clumsy)
1. Run clumsy as administrator. Filter (for traffic on your own laptop, loopback packets count as "outbound"): `outbound and (tcp.DstPort == 5000 or tcp.SrcPort == 5000)`. Tick **Drop**, chance **20**. Start. If no retransmissions appear, run the server on a second PC on the same Wi-Fi (connect with `--host <that PC's IP>`, capture on Wi-Fi, filter without `outbound and`), or use the Linux route below.
2. Wireshark capture on the matching adapter, filter `tcp.port == 5000`.
3. Client: send ~15 messages, `/quit`. Stop clumsy and Wireshark.
4. Filter `tcp.analysis.retransmission || tcp.analysis.duplicate_ack` → retransmissions and dup ACKs. All messages still arrived.
5. Save `exp2-loss.pcapng`. Also `Analyze → Expert Information`.

**Linux route (equivalent to `tc netem`):** on any Linux machine (WSL2, a lab PC, or a free cloud VM) run `sudo bash experiments/run-experiments.sh` — it uses iptables to drop 20% of packets and saves all captures in `captures/`.

**Explain:** lost segment → receiver repeats the same Ack (duplicate ACKs) → after three, fast retransmit; otherwise the retransmission timer fires; same sequence number resent; app sees a complete ordered stream, only later.

## Experiment 3 — Normal vs abrupt termination
1. Capture loopback, filter `tcp.port == 5000`.
2. Client → `hello` → `/quit` (normal).
3. Client again → `hello` → `/crash` (abrupt).
4. Stop. Filter `tcp.flags.fin == 1 || tcp.flags.reset == 1`. Normal: FIN,ACK → FIN,ACK → ACK. Abrupt: one RST.
5. Server window shows `FIN ... closed its side gracefully` vs `SOCKET-ERR ... ECONNRESET`, then `DISCONNECT`. Screenshot both.
6. Save `exp3-termination.pcapng`.

**Explain:** FIN polite, RST abort; both end in the `close` event, which removes the user and notifies others; power loss sends nothing, which is why keep-alive and the idle timeout exist.

## Experiment 4 — Flow control and performance
**RTT, two conditions:**
- Local: `node experiments/perf.js rtt --host 127.0.0.1 --port 5000 --count 50` (server running locally).
- Over the internet to Render: RTT via the browser `/ping` command repeated ~10 times, or `node src/ws-client.js --url wss://<app>.onrender.com --name rtt` then `/ping` several times. Record min/avg/max.
**Throughput and window:**
1. Capture loopback, filter `tcp.port == 6004`.
2. Window 1: `node experiments/perf.js sink --port 6004 --pause-ms 3000` (receiver stops reading for 3 s).
3. Window 2: `node experiments/perf.js bulk --port 6004 --mb 50`.
4. Filter `tcp.analysis.zero_window` → **TCP ZeroWindow** rows. Sink prints MB/s. `Statistics → TCP Stream Graphs → Window Scaling` shows the window dropping to 0.
5. Repeat without `--pause-ms` → faster, no zero window. That's your two conditions.
6. Save `exp4-flowcontrol.pcapng`.

**Explain:** distance adds delay (Render round trip ≫ local); when the receiver stops reading, its buffer fills, it advertises window 0, the sender waits (sender's `write()` returns false until `drain`) — flow control. With loss, throughput drops because congestion control shrinks the window.

---

# Part 11 — The TCP vs UDP comparison

**Code:** `experiments/compare.js` (separate from the chat).
- UDP receiver: `dgram.createSocket('udp4')` + `on('message')` — each datagram is one message.
- TCP receiver: `net.createServer` + `LineFramer` — TCP is a stream.
- UDP sender: `sock.send(JSON.stringify({seq, sent}), PORT, HOST)` every 10 ms, no connection.
- TCP sender: `net.connect` (handshake) then `sock.write(encode({seq, sent}))`.
- `record()`: stores each number and its delay (now − sent).
- `summarize()`: received, missing numbers, duplicates, out-of-order, delay min/avg/p95/max.

**Run baseline (Windows):** `npm run compare:udp` and `npm run compare:tcp` → 100/100 each.
**Run with loss:** clumsy dropping 10% (`udp.DstPort == 6001` for UDP, `tcp.DstPort == 6002 or tcp.SrcPort == 6002` for TCP), or the Linux script. Expected pattern (earlier Linux run): TCP 100/100, average delay ~47 ms with ~200 ms spikes; UDP ~90/100, ~10 missing, delay unchanged. Use **your own** numbers.

**What it proves:** TCP trades delay for completeness (resends; later messages wait — head-of-line blocking); UDP trades completeness for low delay. **What it doesn't prove:** real internet behaviour — loopback never reorders packets, random drops aren't bursty like real loss, 100 messages is a small sample.

---

# Part 12 — Answers to all the report questions

**Q1. Why TCP suits chat:** messages must arrive complete, once and in order; TCP guarantees that; the small delay doesn't matter for typing. Evidence: 100/100 under 10% loss.

**Q2. TCP guarantees:** connection set-up and teardown; reliable delivery (ACKs, retransmission); in-order delivery; no duplicates; checksum error detection; flow control (window); congestion control. Not guaranteed: message boundaries, delivery time.

**Q3. TCP vs UDP:** connection vs none; reliable vs not; ordered vs not; stream vs datagrams; flow/congestion control vs none; header 20–60 vs 8 bytes; web/SSH/email/chat vs DNS/voice/video/games; Node `net` vs `dgram`.

**Q4. UDP-suitable parts of chat:** typing indicators, presence/online status, live location, voice/video calls. Chat text stays on TCP.

**Q5. Lost/out-of-order UDP:** nothing happens at the transport layer — lost stays lost, no notice, delivered in arrival order, duplicates possible; the app must add its own numbering/ACKs/resending if needed. Evidence: ~10/100 missing.

**Q6. Sockets and ports:** IP finds the computer, port finds the program; socket = IP + port; each client has an ephemeral port so each connection's 4-tuple is unique; the kernel demultiplexes by it. Locally: `127.0.0.1:5000`. On Render: clients connect to `<app>.onrender.com:443`; Render's edge forwards to the app's `PORT`.

**Q7. Client disconnect:** polite = FIN/FIN-ACK/ACK, server's `end` then `close` → cleanup; abrupt = RST → `ECONNRESET` then `close` → same cleanup; silent = nothing → keep-alive / idle timeout / WebSocket heartbeat.

**Framing:** TCP is a byte stream; writes can merge or split; newline marks message ends; `LineFramer` buffers until `\n`; tests prove split/combined cases.

**After failure:** an ACK means the peer's OS got the bytes, not that the app showed them; unsent data is discarded; TCP doesn't reconnect; no app-level history or receipts (limitation).

**Captures support conclusions:** Exp 1 handshake numbers; Exp 2 retransmissions yet complete delivery; Exp 3 FIN vs RST matching logs; Exp 4 zero window; Follow TCP Stream shows newline framing; Render capture shows TLS encryption.

---

# Part 13 — The report and the deliverables

## 13.1 Report structure (follow the class guide document; max ~9 pages)
- **Cover:** Veritas logo; VERITAS UNIVERSITY, ABUJA; DEPARTMENT OF COMPUTER AND INFORMATION TECHNOLOGY (check your department); CSC 423: COMPUTER NETWORKS AND COMMUNICATION; LECTURER: MR. THOMAS BAIDOO; TCP-BASED MULTI-USER REAL-TIME CHAT APPLICATION; BY; NAME: OBIWUMMA C PASCAL; MATRIC NUMBER: VUG/CSC/24/12422.
- **Abstract** (what, how, Render URL, GitHub URL).
- **1. Introduction and System Requirements:** 1.1 Background, 1.2 Problem statement, 1.3 Aim and objectives, 1.4 Functional requirements table, 1.5 Non-functional requirements.
- **2. Architecture and Design:** application diagram; 2.1 components table; 2.2 connection lifecycle.
- **3. Implementation:** 3.1 server side table; 3.2 client side; 3.3 design choices (incl. why Render, why raw TCP is local); 3.4 pseudocode.
- **4. Message Format and Transport:** 4.1 JSON + framing; 4.2 TCP and WebSocket (and TLS on Render); 4.3 transport concepts table.
- **5. TCP versus UDP:** comparison table; 5.1 why TCP; 5.2 where UDP; 5.3 lost/out-of-order UDP + after-failure; 5.4 experiments table; 5.5 measured comparison.
- **6. Testing and Results:** test table (T01…); 6.1 evidence screenshots.
- **7. Cloud Deployment, Limitations and Conclusion:** 7.1 Render procedure; 7.2 cloud architecture diagram + services; security (TLS by Render, no secrets, only web port public) and cost ($0); 7.3 limitations (free tier sleeps; in-memory state; no auth; raw TCP not public on Render; Render not on the approved list — confirmed with lecturer?); 7.4 conclusion; references; reflection (can be a short paragraph in 7.4).

## 13.2 Deliverables checklist
- [ ] GitHub repo with all code, README, `.gitignore`, no secrets
- [ ] README (install, run, test, deploy on Render)
- [ ] Application architecture diagram + Render cloud diagram
- [ ] Report (≤ 9 pages, structure above)
- [ ] Public Render URL + screenshots (Render dashboard "Live", logs, two users chatting, phone)
- [ ] `.pcapng` files + annotated screenshots for Experiments 1–4 and the UDP comparison
- [ ] Demo video (2 min, Xbox Game Bar `Win + G`): two or more users chatting, one leaving and rejoining, server log
- [ ] Reflection paragraph

---

# Part 14 — Defence preparation, troubleshooting, and the new-chat prompt

## 14.1 Live playbook
1. `ipconfig /all` → "This is my laptop's IP; it's the source of the first SYN because the client starts the connection."
2. Wireshark: for readable messages use the **local** server — loopback adapter, filter `tcp.port == 5000` (or `8080` for the browser). Start capture **before** connecting.
3. Send a message, `/quit`, stop. Explain SYN / SYN-ACK / ACK, then `[PSH, ACK]` ("PSH = there's data, push it to the app"), then FIN.
4. Expand TCP: ports, Seq, Ack, flags ("control flags in the TCP header"), window; click **Conversation completeness** (31 = complete with data and FIN).
5. "Is it secured?" → "Locally, no — plain TCP, so you can read the JSON. On Render, yes — HTTPS/WSS with TLS, so a capture of the Render link only shows encrypted Application Data." (Show both if asked.)
6. `/crash` → RST. Follow TCP Stream → one JSON per line = framing.

## 14.2 Rapid answers
| Question | Answer |
|---|---|
| Third handshake packet? | ACK (not SYN-ACK) |
| Where is TCP in your code? | `net.createServer` (server.js), `net.connect` (client.js) |
| Why two ports locally? | 5000 raw TCP for the terminal; 8080 web + WebSocket for browsers |
| Why only one port on Render? | Render routes all public traffic to one web port; raw TCP can't be exposed there |
| Is WebSocket TCP? | It runs on top of TCP (HTTP Upgrade, then frames on the same TCP connection); on Render with TLS in between |
| Why the newline? | TCP is a stream with no message boundaries |
| Change the port? | Locally: `$env:TCP_PORT=6000; npm start`, connect with `--port 6000`. On Render the port is chosen by Render (`PORT`) |
| Timeout vs refused? | Timeout = no reply (firewall dropped it); refused = RST came back (nothing listening) |
| Why Render? | Simplest deployment with free HTTPS; trade-off: no raw TCP port, encrypted captures, sleeps when idle |

## 14.3 Troubleshooting
| Problem | Fix |
|---|---|
| Render deploy fails "No open ports detected" | Server must listen on `process.env.PORT` and `0.0.0.0` |
| Browser shows "WebSocket connection failed" on Render | Page must use `wss://` on HTTPS (index.html does this automatically) |
| First load very slow | Free service was asleep; wait ~1 minute |
| Users disconnected randomly | Heartbeat (20 s ping) is in server.js; redeploys and Render restarts also disconnect |
| `EADDRINUSE` locally | Another program uses the port; close it or change `TCP_PORT`/`WEB_PORT` |
| Wireshark shows nothing locally | Use **Adapter for loopback traffic capture** for 127.0.0.1 |
| Pasted commands run twice / errors like `...shcd` | Paste once; check the line before Enter |

## 14.4 Prompt to paste into a new chat

> I'm doing my CSC 423 (Computer Networks and Communication, Veritas University Abuja, lecturer Mr. Thomas Baidoo) assignment: a multi-user real-time chat application using TCP socket programming in Node.js, deployed on **Render**. I've attached `GUIDE-START-HERE.md` (the full assignment, design, build steps, Render deployment, Wireshark experiments, TCP/UDP comparison and answers) and `csc423-tcp-chat-render.zip` (the working code: raw TCP server on port 5000 for local use and experiments, HTTP/WebSocket on Render's PORT, heartbeat, terminal clients for raw TCP and WebSocket, 16 automated tests, experiment tools). My name is OBIWUMMA C PASCAL, matric VUG/CSC/24/12422. I'm a beginner and need full understanding for a live defence where the lecturer opens Wireshark and asks about TCP headers. Please read the guide first, then help me step by step, starting with: ______.
