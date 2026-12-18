import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

export const MAX_MSG_BYTES = 4096;
export const RATE_LIMIT_MSGS_POR_SEG = 20;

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

function criarAdminSupabase() {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function criarServidorAurora(opcoes = {}) {
  const adminSupabase = opcoes.adminSupabase ?? criarAdminSupabase();
  const exigirAuth =
    opcoes.exigirAuth !== undefined ? opcoes.exigirAuth : Boolean(adminSupabase);

  const verificarToken =
    opcoes.verificarToken ??
    (async (token) => {
      if (!adminSupabase) return null;
      if (!token) return null;
      const { data, error } = await adminSupabase.auth.getUser(token);
      if (error || !data?.user) return null;
      return { userId: data.user.id };
    });

  const verificarDonoPersonagem =
    opcoes.verificarDonoPersonagem ??
    (async (characterId, userId) => {
      if (!adminSupabase) return true;
      const { data, error } = await adminSupabase
        .from('characters')
        .select('id, user_id')
        .eq('id', characterId)
        .maybeSingle();
      if (error || !data) return false;
      return data.user_id === userId;
    });

  const registrarSessaoAtiva =
    opcoes.registrarSessaoAtiva ??
    (async (characterId, userId, tokenSessao) => {
      if (!adminSupabase) return;
      await adminSupabase.from('active_sessions').upsert({
        character_id: characterId,
        user_id: userId,
        session_token: `ws:${tokenSessao}`,
        atualizado_em: new Date().toISOString(),
      });
    });

  // mapaId -> Map<userId, { ws, player }>
  const salas = new Map();
  // characterId -> ws (apenas 1 conexão ativa por personagem)
  const conexoesPorPersonagem = new Map();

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
    const { mapaId, userId, characterId } = ws._auroraMeta ?? {};
    if (characterId && conexoesPorPersonagem.get(characterId) === ws) {
      conexoesPorPersonagem.delete(characterId);
    }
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
          authAtiva: exigirAuth,
        })
      );
      return;
    }

    servirArquivoEstatico(req.url ?? '/', res);
  });

  const wss = new WebSocketServer({
    server,
    maxPayload: MAX_MSG_BYTES,
  });

  wss.on('connection', async (ws, req) => {
    ws.isAlive = true;
    ws._rateTimestamps = [];
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    const parsedUrl = new URL(req.url ?? '/ws', 'http://localhost');
    const token = parsedUrl.searchParams.get('token')?.trim() ?? '';

    if (exigirAuth) {
      const auth = await verificarToken(token);
      if (!auth?.userId) {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Token inválido ou expirado.' });
        ws.close(4001, 'Token inválido');
        return;
      }
      ws._authUserId = auth.userId;
    } else if (token) {
      const auth = await verificarToken(token);
      if (auth?.userId) ws._authUserId = auth.userId;
    }

    ws.on('message', async (raw) => {
      const bytes = Buffer.isBuffer(raw) ? raw.length : Buffer.byteLength(String(raw));
      if (bytes > MAX_MSG_BYTES) {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Mensagem acima de 4 KB.' });
        ws.close(1009, 'Mensagem muito grande');
        return;
      }

      const agora = Date.now();
      ws._rateTimestamps = ws._rateTimestamps.filter((t) => agora - t < 1000);
      if (ws._rateTimestamps.length >= RATE_LIMIT_MSGS_POR_SEG) {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Limite de mensagens por segundo excedido.' });
        return;
      }
      ws._rateTimestamps.push(agora);

      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.tipo === 'entrar' && msg.mapaId && msg.player) {
        const userId = ws._authUserId ?? String(msg.player.userId ?? '').slice(0, 64);
        if (!userId) {
          ws.close(4001, 'Não autenticado');
          return;
        }
        const characterId = msg.characterId ? String(msg.characterId).slice(0, 64) : null;
        if (characterId && exigirAuth) {
          const ehDono = await verificarDonoPersonagem(characterId, userId);
          if (!ehDono) {
            enviarJson(ws, { tipo: 'erro', mensagem: 'Personagem não pertence à sua conta.' });
            ws.close(4003, 'Acesso negado ao personagem');
            return;
          }
        }

        if (characterId) {
          const antiga = conexoesPorPersonagem.get(characterId);
          if (antiga && antiga !== ws) {
            enviarJson(antiga, {
              tipo: 'erro',
              mensagem: 'Você entrou com este personagem em outra janela.',
            });
            sairDaSala(antiga);
            antiga.close(4002, 'Sessão substituída');
          }
          conexoesPorPersonagem.set(characterId, ws);
          await registrarSessaoAtiva(characterId, userId, `${agora}`);
        }

        sairDaSala(ws);
        if (characterId) {
          conexoesPorPersonagem.set(characterId, ws);
        }

        const mapaId = String(msg.mapaId).slice(0, 64);
        const player = { ...msg.player, userId };
        ws._auroraMeta = { mapaId, userId, characterId };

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

      if (msg.tipo === 'pos' && msg.player && ws._auroraMeta) {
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

  return { server, wss, salas, conexoesPorPersonagem };
}

const ehEntrypoint =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (ehEntrypoint) {
  const PORT = Number(process.env.PORT || 8080);
  const { server } = criarServidorAurora();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Reinos de Aurora (HTTP + WS) ouvindo na porta ${PORT}`);
  });
}
