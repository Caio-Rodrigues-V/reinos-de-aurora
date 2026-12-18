import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  DURACAO_TICK_MS,
  processarTickCombate,
  type EventoVisualCombate,
  type LootNoChao,
  type MonstroNoMapa,
} from '../src/game/combat';
import {
  executarAcaoServidor,
  simularProgressoAte,
  type AcaoJogo,
  type RespostaAcaoServidor,
} from '../src/game/actions';
import { migrarSave, type SaveJogo } from '../src/game/save';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

export const MAX_MSG_BYTES = 4096;
export const RATE_LIMIT_MSGS_POR_SEG = 20;

const MIME_TYPES: Record<string, string> = {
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

export interface SnapshotServidor {
  tipo: 'snapshot';
  hp: number;
  sp: number;
  xpBase: number;
  xpClasse: number;
  coroas: number;
  jogadorX: number;
  jogadorY: number;
  jogadorAndando: boolean;
  emCidade: boolean;
  cacando: boolean;
  acaoAtualBot: string;
  alvoMonstroUid: number | null;
  monstrosNoMapa: MonstroNoMapa[];
  lootsNoChao: LootNoChao[];
  eventosVisuais: EventoVisualCombate[];
}

export interface SessaoJogo {
  characterId: string;
  userId: string;
  ws: WebSocket | null;
  save: SaveJogo;
  updatedAt: string;
  ultimoEventoIdEnviado: number;
  ultimoSnapMs: number;
  ultimoPersistMs: number;
  ultimoNivelBase: number;
  ultimoNivelClasse: number;
  ultimaClasse: string;
  ultimoMapa: string;
  ultimoEmCidade: boolean;
  ultimoCacando: boolean;
  ultimoMochilaLen: number;
  sujo: boolean;
}

interface AuroraWs extends WebSocket {
  isAlive?: boolean;
  _rateTimestamps?: number[];
  _authUserId?: string;
  _auroraMeta?: {
    mapaId: string;
    userId: string;
    characterId: string | null;
  } | null;
}

function criarAdminSupabase() {
  const url = (
    process.env.SUPABASE_URL ??
    process.env.VITE_SUPABASE_URL ??
    ''
  ).trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function processarTickSessao(
  sessao: SessaoJogo,
  agoraMs: number,
  enviarMsg?: (ws: WebSocket, obj: unknown) => void
): { mudancaEstrutural: boolean } {
  const s = sessao.save;
  processarTickCombate(
    s.personagem,
    s.estadoCaca,
    s.configBot,
    s.analise,
    agoraMs,
    s.diarioAbates,
    s.isVip,
    s.quadroContratos,
    s.torre,
    s.masmorras,
    s.raideSemanal
  );
  s.salvoEmMs = agoraMs;
  sessao.sujo = true;

  const mudancaEstrutural =
    s.personagem.nivelBase !== sessao.ultimoNivelBase ||
    s.personagem.nivelClasse !== sessao.ultimoNivelClasse ||
    s.personagem.classe !== sessao.ultimaClasse ||
    s.estadoCaca.mapaAtualId !== sessao.ultimoMapa ||
    s.estadoCaca.emCidade !== sessao.ultimoEmCidade ||
    s.estadoCaca.cacando !== sessao.ultimoCacando ||
    s.personagem.mochila.length !== sessao.ultimoMochilaLen;

  if (mudancaEstrutural) {
    sessao.ultimoNivelBase = s.personagem.nivelBase;
    sessao.ultimoNivelClasse = s.personagem.nivelClasse;
    sessao.ultimaClasse = s.personagem.classe;
    sessao.ultimoMapa = s.estadoCaca.mapaAtualId;
    sessao.ultimoEmCidade = s.estadoCaca.emCidade;
    sessao.ultimoCacando = s.estadoCaca.cacando;
    sessao.ultimoMochilaLen = s.personagem.mochila.length;
    if (sessao.ws && enviarMsg) {
      enviarMsg(sessao.ws, { tipo: 'save_completo', save: s });
      sessao.ultimoSnapMs = agoraMs;
    }
  } else if (sessao.ws && enviarMsg && agoraMs - sessao.ultimoSnapMs >= 250) {
    sessao.ultimoSnapMs = agoraMs;
    const novosEventos = (s.estadoCaca.eventosVisuais ?? []).filter(
      (ev) => ev.id > sessao.ultimoEventoIdEnviado
    );
    if (novosEventos.length > 0) {
      sessao.ultimoEventoIdEnviado = novosEventos[novosEventos.length - 1].id;
    }
    const snap: SnapshotServidor = {
      tipo: 'snapshot',
      hp: s.personagem.hp,
      sp: s.personagem.sp,
      xpBase: s.personagem.xpBase,
      xpClasse: s.personagem.xpClasse,
      coroas: s.personagem.coroas,
      jogadorX: s.estadoCaca.jogadorX,
      jogadorY: s.estadoCaca.jogadorY,
      jogadorAndando: s.estadoCaca.jogadorAndando,
      emCidade: s.estadoCaca.emCidade,
      cacando: s.estadoCaca.cacando,
      acaoAtualBot: s.estadoCaca.acaoAtualBot,
      alvoMonstroUid: s.estadoCaca.alvoMonstroUid,
      monstrosNoMapa: s.estadoCaca.monstrosNoMapa,
      lootsNoChao: s.estadoCaca.lootsNoChao,
      eventosVisuais: novosEventos,
    };
    enviarMsg(sessao.ws, snap);
  }

  return { mudancaEstrutural };
}

export interface OpcoesServidorAurora {
  adminSupabase?: ReturnType<typeof criarAdminSupabase>;
  exigirAuth?: boolean;
  desativarLoop?: boolean;
  verificarToken?: (token: string) => Promise<{ userId: string } | null>;
  verificarDonoPersonagem?: (
    charId: string,
    userId: string
  ) => Promise<boolean>;
  registrarSessaoAtiva?: (
    charId: string,
    userId: string,
    tokenSessao: string
  ) => Promise<void>;
  carregarSaveBanco?: (
    charId: string
  ) => Promise<{ save: SaveJogo; updatedAt: string } | null>;
  persistirSaveBanco?: (
    charId: string,
    save: SaveJogo,
    updatedAtEsperado: string
  ) => Promise<string | null>;
}

export function criarServidorAurora(opcoes: OpcoesServidorAurora = {}) {
  const adminSupabase = opcoes.adminSupabase ?? criarAdminSupabase();
  const exigirAuth =
    opcoes.exigirAuth !== undefined ? opcoes.exigirAuth : Boolean(adminSupabase);

  const verificarToken =
    opcoes.verificarToken ??
    (async (token: string) => {
      if (!adminSupabase || !token) return null;
      const { data, error } = await adminSupabase.auth.getUser(token);
      if (error || !data?.user) return null;
      return { userId: data.user.id };
    });

  const verificarDonoPersonagem =
    opcoes.verificarDonoPersonagem ??
    (async (characterId: string, userId: string) => {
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
    (async (characterId: string, userId: string, tokenSessao: string) => {
      if (!adminSupabase) return;
      await adminSupabase.from('active_sessions').upsert({
        character_id: characterId,
        user_id: userId,
        session_token: `ws:${tokenSessao}`,
        atualizado_em: new Date().toISOString(),
      });
    });

  const carregarSaveBanco =
    opcoes.carregarSaveBanco ??
    (async (characterId: string) => {
      if (!adminSupabase) return null;
      const { data, error } = await adminSupabase
        .from('characters')
        .select('data, updated_at')
        .eq('id', characterId)
        .maybeSingle();
      if (error || !data) return null;
      const migrado = migrarSave(data.data);
      if (!migrado) return null;
      return { save: migrado, updatedAt: String(data.updated_at) };
    });

  const persistirSaveBanco =
    opcoes.persistirSaveBanco ??
    (async (charId: string, save: SaveJogo, updatedAtEsperado: string) => {
      if (!adminSupabase) return null;
      const novoIso = new Date().toISOString();
      const { data, error } = await adminSupabase
        .from('characters')
        .update({ data: save, updated_at: novoIso })
        .eq('id', charId)
        .eq('updated_at', updatedAtEsperado)
        .select('updated_at')
        .maybeSingle();
      if (error || !data) return null;
      return String(data.updated_at);
    });

  // mapaId -> Map<userId, { ws, player }>
  const salas = new Map<
    string,
    Map<string, { ws: AuroraWs; player: Record<string, unknown> }>
  >();
  // characterId -> ws (apenas 1 conexão ativa por personagem)
  const conexoesPorPersonagem = new Map<string, AuroraWs>();
  // characterId -> SessaoJogo (estado autoritativo em memória)
  const sessoes = new Map<string, SessaoJogo>();

  function obterSala(mapaId: string) {
    let sala = salas.get(mapaId);
    if (!sala) {
      sala = new Map();
      salas.set(mapaId, sala);
    }
    return sala;
  }

  function enviarJson(ws: WebSocket, obj: unknown): void {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(obj));
    }
  }

  function broadcastSala(
    mapaId: string,
    excetoWs: AuroraWs | null,
    obj: unknown
  ): void {
    const sala = salas.get(mapaId);
    if (!sala) return;
    const txt = JSON.stringify(obj);
    for (const entry of sala.values()) {
      if (entry.ws !== excetoWs && entry.ws.readyState === 1) {
        entry.ws.send(txt);
      }
    }
  }

  async function persistirSessao(sessao: SessaoJogo): Promise<void> {
    if (!sessao.sujo) return;
    sessao.sujo = false;
    sessao.ultimoPersistMs = Date.now();
    const novoUpdatedAt = await persistirSaveBanco(
      sessao.characterId,
      sessao.save,
      sessao.updatedAt
    );
    if (novoUpdatedAt) {
      sessao.updatedAt = novoUpdatedAt;
    }
  }

  async function encerrarSessaoPersonagem(characterId: string): Promise<void> {
    const sessao = sessoes.get(characterId);
    if (!sessao) return;
    await persistirSessao(sessao);
    sessoes.delete(characterId);
  }

  function sairDaSala(ws: AuroraWs, encerrarSessao = true): void {
    const { mapaId, userId, characterId } = ws._auroraMeta ?? {};
    if (characterId && conexoesPorPersonagem.get(characterId) === ws) {
      conexoesPorPersonagem.delete(characterId);
      if (encerrarSessao) {
        void encerrarSessaoPersonagem(characterId);
      }
    }
    if (mapaId && userId) {
      const sala = salas.get(mapaId);
      if (sala) {
        const atual = sala.get(userId);
        if (atual && atual.ws === ws) {
          sala.delete(userId);
          if (sala.size === 0) salas.delete(mapaId);
          broadcastSala(mapaId, ws, { tipo: 'saiu', userId });
        }
      }
    }
    ws._auroraMeta = null;
  }

  function servirArquivoEstatico(reqPath: string, res: http.ServerResponse): void {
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
          sessoesAutoritativas: sessoes.size,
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

  wss.on('connection', async (rawWs, req) => {
    const ws = rawWs as AuroraWs;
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
      const bytes = Buffer.isBuffer(raw)
        ? raw.length
        : Buffer.byteLength(String(raw));
      if (bytes > MAX_MSG_BYTES) {
        enviarJson(ws, { tipo: 'erro', mensagem: 'Mensagem acima de 4 KB.' });
        ws.close(1009, 'Mensagem muito grande');
        return;
      }

      const agora = Date.now();
      ws._rateTimestamps = (ws._rateTimestamps ?? []).filter(
        (t) => agora - t < 1000
      );
      if (ws._rateTimestamps.length >= RATE_LIMIT_MSGS_POR_SEG) {
        enviarJson(ws, {
          tipo: 'erro',
          mensagem: 'Limite de mensagens por segundo excedido.',
        });
        return;
      }
      ws._rateTimestamps.push(agora);

      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.tipo === 'entrar' && msg.mapaId && msg.player) {
        const playerIn = msg.player as Record<string, unknown>;
        const userId =
          ws._authUserId ?? String(playerIn.userId ?? '').slice(0, 64);
        if (!userId) {
          ws.close(4001, 'Não autenticado');
          return;
        }
        const characterId = msg.characterId
          ? String(msg.characterId).slice(0, 64)
          : null;
        if (characterId && exigirAuth) {
          const ehDono = await verificarDonoPersonagem(characterId, userId);
          if (!ehDono) {
            enviarJson(ws, {
              tipo: 'erro',
              mensagem: 'Personagem não pertence à sua conta.',
            });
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
            await encerrarSessaoPersonagem(characterId);
            sairDaSala(antiga, false);
            antiga.close(4002, 'Sessão substituída');
          }
          conexoesPorPersonagem.set(characterId, ws);
          await registrarSessaoAtiva(characterId, userId, `${agora}`);

          if (!sessoes.has(characterId)) {
            const carregado = await carregarSaveBanco(characterId);
            if (carregado) {
              simularProgressoAte(carregado.save, agora);
              const s = carregado.save;
              const sessao: SessaoJogo = {
                characterId,
                userId,
                ws,
                save: s,
                updatedAt: carregado.updatedAt,
                ultimoEventoIdEnviado: 0,
                ultimoSnapMs: agora,
                ultimoPersistMs: agora,
                ultimoNivelBase: s.personagem.nivelBase,
                ultimoNivelClasse: s.personagem.nivelClasse,
                ultimaClasse: s.personagem.classe,
                ultimoMapa: s.estadoCaca.mapaAtualId,
                ultimoEmCidade: s.estadoCaca.emCidade,
                ultimoCacando: s.estadoCaca.cacando,
                ultimoMochilaLen: s.personagem.mochila.length,
                sujo: true,
              };
              sessoes.set(characterId, sessao);
              enviarJson(ws, { tipo: 'save_completo', save: s });
            }
          } else {
            const sessaoExistente = sessoes.get(characterId)!;
            sessaoExistente.ws = ws;
            enviarJson(ws, {
              tipo: 'save_completo',
              save: sessaoExistente.save,
            });
          }
        }

        sairDaSala(ws, false);
        if (characterId) {
          conexoesPorPersonagem.set(characterId, ws);
        }

        const mapaId = String(msg.mapaId).slice(0, 64);
        const player = { ...playerIn, userId };
        ws._auroraMeta = { mapaId, userId, characterId };

        const sala = obterSala(mapaId);
        sala.set(userId, { ws, player });

        const jogadores: Array<Record<string, unknown>> = [];
        for (const [id, entry] of sala.entries()) {
          if (id !== userId) jogadores.push(entry.player);
        }
        enviarJson(ws, { tipo: 'estado_sala', jogadores });
        broadcastSala(mapaId, ws, { tipo: 'pos', player });
        return;
      }

      if (msg.tipo === 'acao' && ws._auroraMeta?.characterId) {
        const sessao = sessoes.get(ws._auroraMeta.characterId);
        if (!sessao) {
          enviarJson(ws, {
            tipo: 'resultado',
            seq: msg.seq,
            sucesso: false,
            mensagem: 'Sessão autoritativa não encontrada.',
          });
          return;
        }
        const acao = msg.acao as AcaoJogo;
        const resp: RespostaAcaoServidor = executarAcaoServidor(
          sessao.save,
          acao
        );
        sessao.save = resp.save;
        sessao.sujo = true;
        enviarJson(ws, {
          tipo: 'resultado',
          seq: msg.seq,
          sucesso: resp.sucesso,
          mensagem: resp.mensagem,
          save: resp.save,
          resumoDormir: resp.resumoDormir ?? null,
        });
        return;
      }

      if (msg.tipo === 'recarregar' && ws._auroraMeta?.characterId) {
        const charId = ws._auroraMeta.characterId;
        const carregado = await carregarSaveBanco(charId);
        const sessao = sessoes.get(charId);
        if (carregado && sessao) {
          sessao.save = carregado.save;
          sessao.updatedAt = carregado.updatedAt;
          sessao.sujo = false;
          enviarJson(ws, { tipo: 'save_completo', save: sessao.save });
        }
        return;
      }

      if (msg.tipo === 'pos' && msg.player && ws._auroraMeta) {
        const { mapaId, userId } = ws._auroraMeta;
        const sala = salas.get(mapaId);
        if (sala) {
          const player = {
            ...(msg.player as Record<string, unknown>),
            userId,
          };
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

    ws.on('close', () => sairDaSala(ws, true));
    ws.on('error', () => sairDaSala(ws, true));
  });

  let somaTickMs = 0;
  let qtdTicksMedidos = 0;
  let ultimoLogTickMs = Date.now();

  const tickInterval = opcoes.desativarLoop
    ? null
    : setInterval(() => {
        const t0 = performance.now();
        const agora = Date.now();
        for (const sessao of sessoes.values()) {
          processarTickSessao(sessao, agora - DURACAO_TICK_MS, enviarJson);
          processarTickSessao(sessao, agora, enviarJson);
          if (sessao.sujo && agora - sessao.ultimoPersistMs >= 30_000) {
            void persistirSessao(sessao);
          }
        }
        somaTickMs += performance.now() - t0;
        qtdTicksMedidos += 1;
        if (agora - ultimoLogTickMs >= 60_000) {
          const mediaMs = qtdTicksMedidos > 0 ? somaTickMs / qtdTicksMedidos : 0;
          console.info(
            `[server] tick médio: ${mediaMs.toFixed(2)} ms (${sessoes.size} sessões)`
          );
          somaTickMs = 0;
          qtdTicksMedidos = 0;
          ultimoLogTickMs = agora;
        }
      }, DURACAO_TICK_MS * 2);

  const pingInterval = setInterval(() => {
    for (const rawWs of wss.clients) {
      const ws = rawWs as AuroraWs;
      if (!ws.isAlive) {
        sairDaSala(ws, true);
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30_000);

  async function desligarComSeguranca(): Promise<void> {
    if (tickInterval) clearInterval(tickInterval);
    clearInterval(pingInterval);
    await Promise.all(
      Array.from(sessoes.values()).map((s) => persistirSessao(s))
    );
  }

  wss.on('close', () => {
    if (tickInterval) clearInterval(tickInterval);
    clearInterval(pingInterval);
  });

  return {
    server,
    wss,
    salas,
    sessoes,
    conexoesPorPersonagem,
    desligarComSeguranca,
  };
}

const ehEntrypoint =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (ehEntrypoint) {
  const PORT = Number(process.env.PORT || 8080);
  const { server, desligarComSeguranca } = criarServidorAurora();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Reinos de Aurora (HTTP + WS) ouvindo na porta ${PORT}`);
  });

  process.on('SIGTERM', () => {
    void desligarComSeguranca().finally(() => {
      server.close(() => process.exit(0));
    });
  });
}
