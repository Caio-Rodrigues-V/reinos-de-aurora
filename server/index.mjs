import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 8080);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
};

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

function servirArquivoEstatico(reqPath, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(404);
    res.end('dist/ nao encontrado');
    return;
  }
  const limpo = decodeURIComponent(reqPath.split('?')[0]);
  const relativo = limpo === '/' ? 'index.html' : limpo.replace(/^\/+/, '');
  let alvo = path.resolve(DIST_DIR, relativo);
  if (!alvo.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(alvo) || fs.statSync(alvo).isDirectory()) {
    alvo = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(alvo).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
  });
  fs.createReadStream(alvo).pipe(res);
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const urlPath = (req.url ?? '/').split('?')[0];

  if (urlPath === '/health') {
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

  servirArquivoEstatico(req.url ?? '/', res);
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
  console.log(`Reinos de Aurora (HTTP + WS) ouvindo na porta ${PORT}`);
});
