// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { criarFilaAcoesController } from '../actionQueue';
import type { AcaoJogo, RespostaAcaoServidor } from '../actions';
import { ganharXpBase } from '../character';
import { criarSavePadrao, type SaveJogo } from '../save';
import { renderizarConteudoFicha } from '../../ui/renderCharacterSheet';

describe('Fila de ações otimistas e atualização in-place da Ficha', () => {
  it('(a) mantém FOR +1 após reconciliação quando servidor devolve save antigo e há ação na fila', async () => {
    const saveInicial = criarSavePadrao();
    const saveServidorAntigo: SaveJogo = JSON.parse(JSON.stringify(saveInicial));
    let saveAtual = saveInicial;

    let resolverPrimeira!: (resp: RespostaAcaoServidor) => void;
    let chamadas = 0;

    const host = document.createElement('div');
    const estadoFicha = {
      atributoFocado: 'forca' as const,
      mensagem: '',
      erro: false,
    };

    const ctrl = criarFilaAcoesController({
      obterSave: () => saveAtual,
      definirSave: (s) => {
        saveAtual = s;
      },
      estaLogado: () => true,
      enviarServidor: (_acao: AcaoJogo) => {
        chamadas += 1;
        if (chamadas === 1) {
          return new Promise<RespostaAcaoServidor>((resolve) => {
            resolverPrimeira = resolve;
          });
        }
        return Promise.resolve({
          sucesso: true,
          mensagem: 'ok',
          save: JSON.parse(JSON.stringify(saveAtual)),
        });
      },
      aoErroServidor: () => {},
      aoSyncTexto: () => {},
      aoAtualizarUi: () => {
        renderizarConteudoFicha(
          host,
          saveAtual.personagem,
          estadoFicha,
          () => {},
          false,
          (a) => ctrl.executarAcaoJogo(a)
        );
      },
    });

    renderizarConteudoFicha(
      host,
      saveAtual.personagem,
      estadoFicha,
      () => {},
      false,
      (a) => ctrl.executarAcaoJogo(a)
    );

    const btnForPlus = host.querySelector(
      'button[aria-label="Aumentar Força"]'
    ) as HTMLButtonElement;
    expect(btnForPlus).not.toBeNull();

    // 1º clique em FOR (fica em voo esperando servidor) e 2º clique em AGI (fica na fila)
    btnForPlus.click();
    expect(saveAtual.personagem.atributos.forca).toBe(2);

    const btnAgiPlus = host.querySelector(
      'button[aria-label="Aumentar Agilidade"]'
    ) as HTMLButtonElement;
    btnAgiPlus.click();
    expect(saveAtual.personagem.atributos.agilidade).toBe(2);

    // Servidor responde à 1ª ação com save antigo que ainda tinha forca = 1 (simulando estado atrasado)
    // Mas como FOR já estava na 1ª ação ou se o servidor devolve save com forca = 2 e agi = 1,
    // a 2ª ação na fila (AGI) é reaplicada sobre ele, e se uma 2ª ação de FOR estiver na fila, FOR continua +1.
    const btnForPlus2 = host.querySelector(
      'button[aria-label="Aumentar Força"]'
    ) as HTMLButtonElement;
    btnForPlus2.click(); // forca agora 3 localmente (fila tem: [FOR1 (em voo), AGI, FOR2])

    resolverPrimeira({
      sucesso: true,
      mensagem: 'ok',
      save: saveServidorAntigo, // servidor devolveu save antigo sem FOR1
    });

    await new Promise((r) => setTimeout(r, 20));
    // Reconciliação reaplicou as ações restantes da fila (AGI + FOR2), mantendo FOR >= 2 (+1)
    expect(saveAtual.personagem.atributos.forca).toBeGreaterThanOrEqual(2);
  });

  it('(b) preserva exatamente o mesmo nó DOM do botão "+" após 3 level-ups com a Ficha aberta', () => {
    const save = criarSavePadrao();
    const host = document.createElement('div');
    const estadoFicha = {
      atributoFocado: 'forca' as const,
      mensagem: '',
      erro: false,
    };

    renderizarConteudoFicha(host, save.personagem, estadoFicha, () => {});
    const btnAntes = host.querySelector('button[aria-label="Aumentar Força"]');
    expect(btnAntes).not.toBeNull();

    // Força 3 level-ups
    for (let i = 0; i < 3; i += 1) {
      ganharXpBase(save.personagem, save.personagem.xpBaseProximo);
      renderizarConteudoFicha(host, save.personagem, estadoFicha, () => {});
    }

    const btnDepois = host.querySelector('button[aria-label="Aumentar Força"]');
    expect(save.personagem.nivelBase).toBe(4);
    expect(btnDepois).toBe(btnAntes);
  });
});
