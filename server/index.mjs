import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 8080);

// mapaId -> Map<userId, { ws, player }>
const salas = new Map();

function obterSala(mapaId) {
  let sala = salas.get(mapaId);
  if (!sala) {
    sala = new Map();
    salas.set(mapaId, sala);
  }
  return sala;
}

function enviarJson(ws, obj) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(obj));
  }
}

function broadcastSala(mapaId, excetoWs, obj) {
  const sala = salas.get(mapaId);
  if (!sala) return;
  const txt = JSON.stringify(obj);
  for (const entry of sala.values()) {
    if (entry.ws !== excetoWs && entry.ws.readyState === 1) {
      entry.ws.send(txt);
    }
  }
}

function sairDaSala(ws) {
  const { mapaId, userId } = ws._auroraMeta ?? {};
  if (!mapaId || !userId) return;
  const sala = salas.get(mapaId);
  if (!sala) return;
  const atual = sala.get(userId);
  if (atual && atual.ws === ws) {
    sala.delete(userId);
    if (sala.size === 0) salas.delete(mapaId);
    broadcastSala(mapaId, ws, { tipo: 'saiu', userId });
  }
  ws._auroraMeta = null;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health' || req.url === '/') {
    let totalOnline = 0;
    for (const sala of salas.values()) totalOnline += sala.size;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        servico: 'reinos-de-aurora-realtime',
        salas: salas.size,
        online: totalOnline,
      })
    );
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.tipo === 'entrar' && msg.mapaId && msg.player?.userId) {
      sairDaSala(ws);
      const mapaId = String(msg.mapaId).slice(0, 64);
      const userId = String(msg.player.userId).slice(0, 64);
      const player = { ...msg.player, userId };
      ws._auroraMeta = { mapaId, userId };

      const sala = obterSala(mapaId);
      sala.set(userId, { ws, player });

      const jogadores = [];
      for (const [id, entry] of sala.entries()) {
        if (id !== userId) jogadores.push(entry.player);
      }
      enviarJson(ws, { tipo: 'estado_sala', jogadores });
      broadcastSala(mapaId, ws, { tipo: 'pos', player });
      return;
    }

    if (msg.tipo === 'pos' && msg.player?.userId && ws._auroraMeta) {
      const { mapaId, userId } = ws._auroraMeta;
      const sala = salas.get(mapaId);
      if (sala) {
        const player = { ...msg.player, userId };
        sala.set(userId, { ws, player });
        broadcastSala(mapaId, ws, { tipo: 'pos', player });
      }
      return;
    }

    if (msg.tipo === 'chat' && msg.nick && msg.texto && ws._auroraMeta) {
      const { mapaId } = ws._auroraMeta;
      broadcastSala(mapaId, ws, {
        tipo: 'chat',
        nick: String(msg.nick).slice(0, 24),
        texto: String(msg.texto).slice(0, 240),
      });
    }
  });

  ws.on('close', () => sairDaSala(ws));
  ws.on('error', () => sairDaSala(ws));
});

const pingInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      sairDaSala(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

wss.on('close', () => clearInterval(pingInterval));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Reinos de Aurora Realtime WS ouvindo na porta ${PORT}`);
});
