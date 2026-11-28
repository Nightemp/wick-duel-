import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import fs from 'fs';
import { newBody, isDead, canShoot, hit, COOLDOWN } from './public/rules.js';

const app = express();
app.use(express.static('public'));

let played = 0;
try { played = JSON.parse(fs.readFileSync('stats.json')).played || 0; } catch {}
const save = () => { try { fs.writeFileSync('stats.json', JSON.stringify({ played })); } catch {} };

const server = createServer(app);
const wss = new WebSocketServer({ server });
const send = (w, m) => w.readyState === 1 && w.send(JSON.stringify(m));
const broadcast = () => {
  const m = { t: 'stats', online: wss.clients.size, played };
  wss.clients.forEach(c => send(c, m));
};

app.get('/stats', (q, s) => s.json({ online: wss.clients.size, played }));
app.post('/played', (q, s) => { played++; save(); broadcast(); s.json({ played }); });

let waiting = null;

function startRoom(a, b) {
  const r = { p: [a, b], body: [newBody(), newBody()], last: [0, 0], over: false, go: Date.now() + 4000 };
  a.room = b.room = r;
  r.p.forEach((w, i) => send(w, { t: 'start', you: i, go: 4000 }));
}

function finish(r, winner) {
  if (r.over) return;
  r.over = true; played++; save();
  r.p.forEach(w => { send(w, { t: 'end', winner }); w.room = null; });
  broadcast();
}

function shoot(ws, part) {
  const r = ws.room, now = Date.now();
  if (!r || r.over || now < r.go) return;
  const i = r.p.indexOf(ws), j = 1 - i;
  if (now - r.last[i] < COOLDOWN - 60 || !canShoot(r.body[i])) return;
  r.last[i] = now;
  const ok = typeof part === 'string' && part in r.body[j];
  if (ok) hit(r.body[j], part);
  r.p.forEach(w => send(w, { t: 'shot', by: i, part: ok ? part : null, body: r.body }));
  if (isDead(r.body[j])) finish(r, i);
  else if (!canShoot(r.body[0]) && !canShoot(r.body[1])) finish(r, -1);
}

wss.on('connection', ws => {
  broadcast();
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'find' && !ws.room) {
      if (waiting && waiting !== ws && waiting.readyState === 1) { const o = waiting; waiting = null; startRoom(o, ws); }
      else waiting = ws;
    } else if (m.t === 'cancel' && waiting === ws) waiting = null;
    else if (m.t === 'shoot') shoot(ws, m.part);
  });
  ws.on('close', () => {
    if (waiting === ws) waiting = null;
    const r = ws.room;
    if (r && !r.over) finish(r, 1 - r.p.indexOf(ws));
    broadcast();
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Wick Duel on', process.env.PORT || 3000));