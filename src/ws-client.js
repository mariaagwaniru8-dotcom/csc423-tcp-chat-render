// ws-client.js - terminal chat client over WebSocket (which runs on TCP).
// ---------------------------------------------------------------------------
// Use this to chat from a terminal with the server deployed on Render,
// because Render only accepts web traffic (HTTP/WebSocket) on one port.
//
//   node src/ws-client.js --url wss://<your-app>.onrender.com --name ada
//   node src/ws-client.js --url ws://localhost:8080 --name ada      (local)
//
// Commands: text = group message, /msg <user> <text>, /users, /ping, /quit
// ---------------------------------------------------------------------------

const WebSocket = require('ws');
const readline = require('readline');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const URL = arg('url', 'ws://localhost:8080');
const NAME = arg('name', null);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function print(line) {
  readline.clearLine(process.stdout, 0);
  readline.cursorTo(process.stdout, 0);
  console.log(line);
  rl.prompt(true);
}
const time = (ts) => new Date(ts || Date.now()).toLocaleTimeString();

function start(username) {
  // The ws library opens a TCP connection (TLS on top for wss://), sends the
  // HTTP Upgrade request, and after "101 Switching Protocols" sends frames.
  const ws = new WebSocket(URL);
  const send = (obj) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(obj));

  ws.on('open', () => {
    print(`Connected to ${URL} (WebSocket over TCP)`);
    send({ type: 'join', username });
  });

  ws.on('message', (data) => {
    const m = JSON.parse(data.toString());
    switch (m.type) {
      case 'welcome': print(`*** Joined as ${m.username}. Online: ${m.users.join(', ')}. ${m.text}`); break;
      case 'chat':    print(`[${time(m.ts)}] ${m.from}: ${m.text}`); break;
      case 'dm':      print(`[${time(m.ts)}] (private) ${m.from} -> ${m.to}: ${m.text}`); break;
      case 'system':  print(`*** ${m.text}`); break;
      case 'users':   print(`*** Online: ${m.users.join(', ')}`); break;
      case 'error':   print(`!!! ${m.message}`); break;
      case 'pong':    print(`*** Round-trip time: ${Date.now() - m.t} ms`); break;
      default:        print(JSON.stringify(m));
    }
  });

  ws.on('close', (code) => { print(`*** Disconnected (code ${code}).`); process.exit(0); });
  ws.on('error', (err) => print(`!!! Connection error: ${err.message}`));

  rl.setPrompt('> ');
  rl.prompt();
  rl.on('line', (input) => {
    const text = input.trim();
    if (!text) return rl.prompt();
    if (text === '/quit') send({ type: 'leave' });
    else if (text === '/users') send({ type: 'list' });
    else if (text === '/ping') send({ type: 'ping', t: Date.now() });
    else if (text.startsWith('/msg ')) {
      const [, to, ...rest] = text.split(' ');
      send({ type: 'dm', to, text: rest.join(' ') });
    } else send({ type: 'chat', text });
    rl.prompt();
  });
  rl.on('close', () => ws.close());
}

if (NAME) start(NAME);
else rl.question('Choose a username: ', (n) => start(n.trim()));
