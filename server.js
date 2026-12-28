const http = require('http');
const { WebSocketServer } = require('ws');

const port = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('Game server is running!');
});

const wss = new WebSocketServer({ server });
const clients = new Map();

function broadcastLobby() {
  const rooms = new Set();
  for (const info of clients.values()) {
    if (info.room) rooms.add(info.room);
  }
  const msg = JSON.stringify({ type: 'servers', list: Array.from(rooms) });
  for (const ws of clients.keys()) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

wss.on('connection', (ws) => {
  clients.set(ws, { id: '', room: '' });
  broadcastLobby();

  ws.on('message', (raw) => {
    let data;
    try { data = JSON.parse(raw); } catch { return; }

    if (data.type === 'join') {
      clients.set(ws, { id: data.id, room: data.room });
      broadcastLobby();
    } else if (data.type === 'move') {
      const sender = clients.get(ws);
      if (!sender || !sender.room) return;
      const out = JSON.stringify(data);
      for (const [peer, info] of clients.entries()) {
        if (peer !== ws && peer.readyState === 1 && info.room === sender.room) {
          peer.send(out);
        }
      }
    }
  });

  ws.on('close', () => {
    const info = clients.get(ws);
    clients.delete(ws);
    if (info && info.id && info.room) {
      const leaveMsg = JSON.stringify({ type: 'leave', id: info.id });
      for (const [peer, pInfo] of clients.entries()) {
        if (peer.readyState === 1 && pInfo.room === info.room) {
          peer.send(leaveMsg);
        }
      }
    }
    broadcastLobby();
  });
});

server.listen(port, () => {
  console.log('Server started on port ' + port);
});

server.listen(port, () => {
  console.log('Server started on port ' + port);
});

