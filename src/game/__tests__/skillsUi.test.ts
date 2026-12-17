// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { criarConfiguracaoBotPadrao } from '../bot';
import { criarPersonagem } from '../character';
import {
  criarEstadoSkillsUi,
  renderizarHabilidades,
} from '../../ui/renderSkills';

describe('renderSkills: aplicação direta no +', () => {
  it('clicar "+" aplica imediatamente em pontosHabilidadeLivres e habilidadesAprendidas', () => {
    const p = criarPersonagem('EspadachimTeste');
    p.classe = 'espadachim';
    p.pontosHabilidadeLivres = 5;
    p.habilidadesAprendidas = {};

    const bot = criarConfiguracaoBotPadrao();
    const ui = criarEstadoSkillsUi();
    const host = document.createElement('div');
    const aoExecutarAcao = vi.fn();
    const aoAtualizar = () => {
      renderizarHabilidades(
        host,
        p,
        bot,
        ui,
        aoAtualizar,
        undefined,
        false,
        undefined,
        aoExecutarAcao
      );
    };

    aoAtualizar();

    const btnMais = host.querySelector('.btn-plus') as HTMLButtonElement | null;
    expect(btnMais).not.toBeNull();

    // Não deve existir mais botão "Aplicar habilidades" nem "Descartar rascunho"
    const textos = Array.from(host.querySelectorAll('button')).map((b) =>
      b.textContent?.trim()
    );
    expect(textos).not.toContain('Aplicar habilidades');
    expect(textos).not.toContain('Descartar rascunho');

    btnMais!.click();

    expect(p.pontosHabilidadeLivres).toBe(4);
    const somaAprendidas = Object.values(p.habilidadesAprendidas).reduce(
      (a, b) => a + b,
      0
    );
    expect(somaAprendidas).toBe(1);
    expect(aoExecutarAcao).toHaveBeenCalledWith({
      tipo: 'aplicar_habilidades',
      niveis: { ...p.habilidadesAprendidas },
      pontosRestantes: 4,
    });
  });
});
