import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import {
  criarServidorAurora,
  processarTickSessao,
  type SessaoJogo,
} from '../../../server/index';
import { criarSavePadrao, type SaveJogo } from '../save';

describe('3A & 3B: Auth no WebSocket, persistência após reconexão e carga', () => {
  const servidores: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    while (servidores.length > 0) {
      await servidores.pop()!.close();
    }
  });

  async function subirServidorTeste(bancoMemoria?: Map<string, { save: SaveJogo; updatedAt: string }>) {
    const db =
      bancoMemoria ??
      new Map<string, { save: SaveJogo; updatedAt: string }>([
        ['char-1', { save: criarSavePadrao(), updatedAt: '2026-12-17T00:00:00Z' }],
      ]);

    const { server, wss, desligarComSeguranca } = criarServidorAurora({
      exigirAuth: true,
      desativarLoop: true,
      verificarToken: async (token: string) => {
        if (token === 'token-user-1') return { userId: 'user-1' };
        if (token === 'token-user-2') return { userId: 'user-2' };
        return null;
      },
      verificarDonoPersonagem: async (charId: string, userId: string) => {
        return charId === 'char-1' && userId === 'user-1';
      },
      registrarSessaoAtiva: async () => {},
      carregarSaveBanco: async (charId: string) => {
        const reg = db.get(charId);
        return reg
          ? { save: JSON.parse(JSON.stringify(reg.save)), updatedAt: reg.updatedAt }
          : null;
      },
      persistirSaveBanco: async (charId: string, save: SaveJogo, updatedAtEsp: string) => {
        const atual = db.get(charId);
        if (!atual || atual.updatedAt !== updatedAtEsp) return null;
        const novo = new Date(Date.now()).toISOString();
        db.set(charId, { save: JSON.parse(JSON.stringify(save)), updatedAt: novo });
        return novo;
      },
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    servidores.push({
      close: async () => {
        await desligarComSeguranca();
        await new Promise<void>((resolve) => {
          wss.close(() => server.close(() => resolve()));
        });
      },
    });
    return { baseUrl: `ws://127.0.0.1:${addr.port}/ws`, db };
  }

  it('(a) recusa conexão com token inválido (código 4001)', async () => {
    const { baseUrl } = await subirServidorTeste();
    const ws = new WebSocket(`${baseUrl}?token=token-falso`);
    const codigo = await new Promise<number>((resolve) => {
      ws.on('close', (code) => resolve(code));
    });
    expect(codigo).toBe(4001);
  });

  it('(b) 2 clientes no mesmo personagem derruba o primeiro (código 4002)', async () => {
    const { baseUrl } = await subirServidorTeste();
    const ws1 = new WebSocket(`${baseUrl}?token=token-user-1`);
    await new Promise<void>((resolve) => ws1.on('open', () => resolve()));

    const fechouWs1 = new Promise<number>((resolve) => {
      ws1.on('close', (code) => resolve(code));
    });

    ws1.send(
      JSON.stringify({
        tipo: 'entrar',
        mapaId: '__cidade__',
        characterId: 'char-1',
        player: { userId: 'forjado', nick: 'Herói', x: 456, y: 296 },
      })
    );

    await new Promise((r) => setTimeout(r, 30));

    const ws2 = new WebSocket(`${baseUrl}?token=token-user-1`);
    await new Promise<void>((resolve) => ws2.on('open', () => resolve()));
    ws2.send(
      JSON.stringify({
        tipo: 'entrar',
        mapaId: '__cidade__',
        characterId: 'char-1',
        player: { userId: 'forjado', nick: 'Herói', x: 456, y: 296 },
      })
    );

    const code1 = await fechouWs1;
    expect(code1).toBe(4002);
    ws2.close();
  });

  it('(c) ação de atributo via WS persiste após desconectar e reconectar', async () => {
    const { baseUrl } = await subirServidorTeste();

    const ws1 = new WebSocket(`${baseUrl}?token=token-user-1`);
    await new Promise<void>((resolve) => ws1.on('open', () => resolve()));

    const resultadoPromise = new Promise<{ sucesso: boolean; save: SaveJogo }>(
      (resolve) => {
        ws1.on('message', (raw) => {
          const msg = JSON.parse(String(raw));
          if (msg.tipo === 'resultado' && msg.seq === 1) {
            resolve(msg);
          }
        });
      }
    );

    ws1.send(
      JSON.stringify({
        tipo: 'entrar',
        mapaId: '__cidade__',
        characterId: 'char-1',
        player: { nick: 'Herói', x: 456, y: 296 },
      })
    );

    await new Promise((r) => setTimeout(r, 30));

    ws1.send(
      JSON.stringify({
        tipo: 'acao',
        seq: 1,
        acao: { tipo: 'distribuir_atributo', atributo: 'forca' },
      })
    );

    const res = await resultadoPromise;
    expect(res.sucesso).toBe(true);
    expect(res.save.personagem.atributos.forca).toBe(2);

    ws1.close();
    await new Promise((r) => setTimeout(r, 40));

    // Reconectar e verificar save_completo vindo do banco persistido
    const ws2 = new WebSocket(`${baseUrl}?token=token-user-1`);
    await new Promise<void>((resolve) => ws2.on('open', () => resolve()));

    const saveReconectado = await new Promise<SaveJogo>((resolve) => {
      ws2.on('message', (raw) => {
        const msg = JSON.parse(String(raw));
        if (msg.tipo === 'save_completo') {
          resolve(msg.save);
        }
      });
      ws2.send(
        JSON.stringify({
          tipo: 'entrar',
          mapaId: '__cidade__',
          characterId: 'char-1',
          player: { nick: 'Herói', x: 456, y: 296 },
        })
      );
    });

    expect(saveReconectado.personagem.atributos.forca).toBe(2);
    ws2.close();
  });

  it('(d) teste de carga com 200 sessões falsas mede CPU do tick (< 50 ms)', () => {
    const sessoes: SessaoJogo[] = [];
    for (let i = 0; i < 200; i += 1) {
      const save = criarSavePadrao();
      save.estadoCaca.emCidade = false;
      save.estadoCaca.cacando = true;
      save.configBot.ligado = true;
      sessoes.push({
        characterId: `load-${i}`,
        userId: `user-${i}`,
        ws: null,
        save,
        updatedAt: '2026-12-17T00:00:00Z',
        ultimoEventoIdEnviado: 0,
        ultimoSnapMs: 0,
        ultimoPersistMs: 0,
        ultimoNivelBase: save.personagem.nivelBase,
        ultimoNivelClasse: save.personagem.nivelClasse,
        ultimaClasse: save.personagem.classe,
        ultimoMapa: save.estadoCaca.mapaAtualId,
        ultimoEmCidade: save.estadoCaca.emCidade,
        ultimoCacando: save.estadoCaca.cacando,
        ultimoMochilaLen: save.personagem.mochila.length,
        sujo: false,
      });
    }

    // Warmup JIT antes da medição do orçamento de 50 ms
    processarTickSessao(sessoes[0], Date.now());

    const t0 = performance.now();
    const agora = Date.now();
    for (const s of sessoes) {
      processarTickSessao(s, agora);
    }
    const duracaoMs = performance.now() - t0;
    // 200 sessões num único tick devem rodar confortavelmente dentro do orçamento de 50 ms
    expect(duracaoMs).toBeLessThan(50);
  });
});
