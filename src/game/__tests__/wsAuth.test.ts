import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { criarServidorAurora } from '../../../server/index.mjs';

describe('3A: Autenticação, posse de personagem, sessão única e limites no WebSocket', () => {
  const servidores: Array<{ close: () => Promise<void> }> = [];

  afterEach(async () => {
    while (servidores.length > 0) {
      await servidores.pop()!.close();
    }
  });

  async function subirServidorTeste() {
    const { server, wss } = criarServidorAurora({
      exigirAuth: true,
      verificarToken: async (token: string) => {
        if (token === 'token-user-1') return { userId: 'user-1' };
        if (token === 'token-user-2') return { userId: 'user-2' };
        return null;
      },
      verificarDonoPersonagem: async (charId: string, userId: string) => {
        return charId === 'char-1' && userId === 'user-1';
      },
      registrarSessaoAtiva: async () => {},
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    servidores.push({
      close: () =>
        new Promise((resolve) => {
          wss.close(() => server.close(() => resolve()));
        }),
    });
    return `ws://127.0.0.1:${addr.port}/ws`;
  }

  it('(a) recusa conexão com token inválido (código 4001)', async () => {
    const baseUrl = await subirServidorTeste();
    const ws = new WebSocket(`${baseUrl}?token=token-falso`);
    const codigo = await new Promise<number>((resolve) => {
      ws.on('close', (code) => resolve(code));
    });
    expect(codigo).toBe(4001);
  });

  it('(b) 2 clientes no mesmo personagem derruba o primeiro (código 4002)', async () => {
    const baseUrl = await subirServidorTeste();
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

  it('recusa personagem de outro usuário (código 4003) e mensagens > 4 KB', async () => {
    const baseUrl = await subirServidorTeste();
    const ws = new WebSocket(`${baseUrl}?token=token-user-2`);
    await new Promise<void>((resolve) => ws.on('open', () => resolve()));

    const fechouNegado = new Promise<number>((resolve) => {
      ws.on('close', (code) => resolve(code));
    });
    ws.send(
      JSON.stringify({
        tipo: 'entrar',
        mapaId: '__cidade__',
        characterId: 'char-1',
        player: { nick: 'Invasor', x: 10, y: 10 },
      })
    );
    expect(await fechouNegado).toBe(4003);

    // Mensagem > 4 KB fecha a conexão
    const wsBig = new WebSocket(`${baseUrl}?token=token-user-1`);
    await new Promise<void>((resolve) => wsBig.on('open', () => resolve()));
    const fechouBig = new Promise<number>((resolve) => {
      wsBig.on('close', (code) => resolve(code));
    });
    wsBig.send('x'.repeat(5000));
    const codeBig = await fechouBig;
    expect([1009, 1006]).toContain(codeBig);
  });
});
