import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../save';
import {
  montarSaveInicialServidor,
  validarVisualPersonagem,
} from '../serverHelpers';

describe('C10: funções puras das RPCs de servidor', () => {
  it('valida visual contra listas permitidas e aplica fallback seguro', () => {
    expect(
      validarVisualPersonagem({
        base: 'EggGirl',
        cabelo: 'rubro',
        roupa: 'ametista',
      })
    ).toEqual({
      base: 'EggGirl',
      cabelo: 'rubro',
      roupa: 'ametista',
    });

    expect(
      validarVisualPersonagem({
        base: 'SpriteInventado',
        cabelo: 'neon',
        roupa: 'dourado-inexistente',
      })
    ).toEqual({
      base: 'Boy',
      cabelo: 'padrao',
      roupa: 'padrao',
    });

    expect(validarVisualPersonagem(null)).toEqual({
      base: 'Boy',
      cabelo: 'padrao',
      roupa: 'padrao',
    });
  });

  it('monta save inicial no servidor com nível 1, 0 coroas e mochila padrão', () => {
    const save = montarSaveInicialServidor(
      '  Herói   Aurora  ',
      { base: 'Child', cabelo: 'prata', roupa: 'safira' },
      1700000000000
    );

    expect(save.version).toBe(SAVE_VERSION);
    expect(save.salvoEmMs).toBe(1700000000000);
    expect(save.personagem.nome).toBe('Herói Aurora');
    expect(save.personagem.classe).toBe('aprendiz');
    expect(save.personagem.nivelBase).toBe(1);
    expect(save.personagem.coroas).toBe(0);
    expect(save.personagem.pontosAtributoLivres).toBe(48);
    expect(save.personagem.visualAprendizId).toBe('Child');
    expect(save.personagem.paletaCabelo).toBe('prata');
    expect(save.personagem.paletaRoupa).toBe('safira');
    expect(save.personagem.mochila.length).toBeGreaterThanOrEqual(2);
    expect(
      save.personagem.mochila.some(
        (i) => i.itemId === 'pocao-hp-menor' && i.quantidade === 15
      )
    ).toBe(true);
    expect(
      save.personagem.mochila.some(
        (i) => i.itemId === 'pocao-sp-menor' && i.quantidade === 5
      )
    ).toBe(true);
  });
});
