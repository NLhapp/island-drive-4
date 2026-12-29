const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const page = path.join(__dirname, 'index.html');
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(page).pipe(res);
});
const wss = new WebSocketServer({ server, maxPayload: 256 });
const players = new Map();
let nextId = 1;
wss.on('connection', ws => {
  if (wss.clients.size > 30) return ws.close();
  const id = nextId++;
  ws.on('error', () => {});
  ws.on('message', raw => {
    let d; try { d = JSON.parse(raw); } catch { return; }
    if (!d || ![d.x, d.z, d.h, d.s].every(Number.isFinite) || ![0,1,2,3,4,5,6,7,8,9].includes(d.c)) return;
    players.set(ws, { id, x: d.x, z: d.z, h: d.h, c: d.c, s: d.s, n: String(d.n).slice(0, 16) });
  });
  ws.on('close', () => players.delete(ws));
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.readyState !== 1) continue;
    ws.send(JSON.stringify([...players].filter(([k]) => k !== ws).map(([, v]) => v)));
  }
}, 100);
server.listen(process.env.PORT || 3000, () => console.log('Island Drive running'));
