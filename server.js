// Birdie Blitz multiplayer server (Node.js + ws)
// Start:  cd server && npm install && npm start     (listens on ws://localhost:8080)
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const MAX_PLAYERS = 4;
const RELAY_TYPES = new Set(['go', 'shot', 's', 'd', 'hi', 'nm', 'chat']); // game messages that may be relayed
const wss = new WebSocketServer({ port: PORT, maxPayload: 8 * 1024 });

const rooms = new Map();   // CODE -> [ws, ws, ...] (index 0 = host)
const users = new Map();   // NAME -> Set<ws>  (a name is online while ANY of its sockets is open)

const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const cleanName = s => String(s || '').toUpperCase().replace(/[^A-Z0-9_ ]/g, '').trim().slice(0, 12);
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const cleanId = s => String(s || '').replace(/[^a-z0-9]/gi, '').slice(0, 16);

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}

function broadcastRoster(code) {
  const r = rooms.get(code); if (!r) return;
  const msg = { t: 'room', code, players: r.map(w => ({ id: w.pid, name: w.name })) };
  r.forEach(w => send(w, msg));
}

function leaveRoom(ws) {
  const code = ws.room; if (!code) return;
  ws.room = null;
  const r = rooms.get(code); if (!r) return;
  const i = r.indexOf(ws); if (i >= 0) r.splice(i, 1);
  r.forEach(w => send(w, { t: 'left', id: ws.pid, name: ws.name }));   // join/leave notification
  if (!r.length) rooms.delete(code); else broadcastRoster(code);
}

function setName(ws, name) {
  if (ws.name && users.has(ws.name)) { users.get(ws.name).delete(ws); if (!users.get(ws.name).size) users.delete(ws.name); }
  ws.name = name;
  if (!users.has(name)) users.set(name, new Set());
  users.get(name).add(ws);
}

function joinRoom(ws, code) {
  const r = rooms.get(code);
  if (!r) return send(ws, { t: 'err', msg: 'ROOM NOT FOUND' });
  if (ws.room === code) return broadcastRoster(code);                          // already in this room: just refresh
  if (r.length >= MAX_PLAYERS) return send(ws, { t: 'err', msg: 'ROOM IS FULL' });
  if (r.some(w => w.pid === ws.pid)) return send(ws, { t: 'err', msg: 'ALREADY IN THAT ROOM' });
  leaveRoom(ws);
  r.push(ws); ws.room = code;
  broadcastRoster(code);
}

wss.on('connection', ws => {
  ws.isAlive = true; ws.pid = ''; ws.name = ''; ws.room = null; ws.count = 0; ws.winStart = Date.now();
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('error', () => {});

  ws.on('message', raw => {
    // rate limit: 60 messages per second per socket
    const now = Date.now();
    if (now - ws.winStart > 1000) { ws.winStart = now; ws.count = 0; }
    if (++ws.count > 60) return;

    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || Array.isArray(m)) return;

    if (typeof m.hello === 'string') {                       // presence registration
      ws.pid = cleanId(m.id) || ws.pid || cleanId(Math.random().toString(36).slice(2));
      const n = cleanName(m.hello); if (!n) return send(ws, { t: 'err', msg: 'BAD USERNAME' });
      setName(ws, n);
      return;
    }
    if (Array.isArray(m.who)) {                              // which of these friends are online?
      const on = m.who.slice(0, 50).map(cleanName).filter(n => users.has(n) && [...users.get(n)].some(w => w.readyState === 1));
      return send(ws, { t: 'who', on });
    }
    if (m.create) {                                          // create a room with a unique code
      if (m.name) setName(ws, cleanName(m.name) || ws.name || 'GUEST');
      if (m.id) ws.pid = cleanId(m.id) || ws.pid;
      leaveRoom(ws);
      const code = newCode(); rooms.set(code, [ws]); ws.room = code;
      return broadcastRoster(code);
    }
    if (typeof m.join === 'string') {                        // join a room by code
      if (m.name) setName(ws, cleanName(m.name) || ws.name || 'GUEST');
      if (m.id) ws.pid = cleanId(m.id) || ws.pid;
      return joinRoom(ws, cleanCode(m.join));
    }
    if (m.leave) { leaveRoom(ws); return; }
    if (m.invite && typeof m.invite === 'object') {          // invite an online friend into MY room
      const code = cleanCode(m.invite.code), to = cleanName(m.invite.to);
      if (!code || ws.room !== code || !users.has(to)) return;
      users.get(to).forEach(w => send(w, { t: 'inv', from: ws.name || 'A FRIEND', code }));
      return;
    }
    // everything else is a game message: validate and relay to the rest of the room
    if (typeof m.t === 'string' && RELAY_TYPES.has(m.t) && ws.room) {
      const out = JSON.stringify(m);
      if (out.length > 4000) return;
      (rooms.get(ws.room) || []).forEach(w => { if (w !== ws && w.readyState === 1) w.send(out); });
    }
  });

  ws.on('close', () => {
    leaveRoom(ws);
    if (ws.name && users.has(ws.name)) { users.get(ws.name).delete(ws); if (!users.get(ws.name).size) users.delete(ws.name); }
  });
});

// heartbeat: drop dead sockets every 30s
setInterval(() => { wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; ws.ping(); }); }, 30000);

console.log('Birdie Blitz server listening on ws://localhost:' + PORT);