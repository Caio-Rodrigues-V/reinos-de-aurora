import { describe, expect, it } from 'vitest';
import { criarPersonagem } from '../character';
import { calcularEstatisticas } from '../formulas';
import { adicionarItemMochila, equiparItem } from '../inventory';
import { desmontarItem, engastarRuna, removerRuna } from '../runes';
import { migrarSave } from '../save';

describe('W2: Runas, slots rúnicos, desmontar e palavras rúnicas', () => {
  it('engasta runas, soma atributos e palavra rúnica na fórmula, e remove com RNG fixo', () => {
    const p = criarPersonagem('Runista');
    p.coroas = 10000;

    adicionarItemMochila(p, 'espada-viajante', 1);
    const espada = p.mochila.find((i) => i.itemId === 'espada-viajante')!;
    espada.slotsRuna = 2;
    espada.runas = [];

    expect(equiparItem(p, espada.uid).sucesso).toBe(true);
    const statsAntes = calcularEstatisticas(p);

    adicionarItemMochila(p, 'runa-forca-menor', 1);
    adicionarItemMochila(p, 'runa-furia-maior', 1);

    const descobertas: string[] = [];
    const r1 = engastarRuna(p, espada.uid, 'runa-forca-menor', descobertas);
    expect(r1.sucesso).toBe(true);

    const r2 = engastarRuna(p, espada.uid, 'runa-furia-maior', descobertas);
    expect(r2.sucesso).toBe(true);
    expect(r2.palavraAtivada).toBe('Chama Viva');
    expect(descobertas).toContain('palavra-chama-viva');

    const statsDepois = calcularEstatisticas(p);
    // Runa Brasa Menor (+5 ATQ, +2 FOR) + Fúria Maior (+5 FOR, +5% Crit) + Chama Viva (+20 ATQ, +4% Crit)
    expect(statsDepois.ataqueFisico).toBeGreaterThan(statsAntes.ataqueFisico + 25);
    expect(statsDepois.critico).toBeGreaterThanOrEqual(statsAntes.critico + 9);

    // Remoção sem martelo com RNG < 0.5 -> runa quebra
    const remQuebra = removerRuna(p, espada.uid, 0, false, () => 0.1);
    expect(remQuebra.sucesso).toBe(true);
    expect(remQuebra.quebrou).toBe(true);
    expect(espada.runas?.length).toBe(1);

    // Remoção com Martelo do Artesão -> nunca quebra e devolve à mochila
    adicionarItemMochila(p, 'martelo-artesao', 1);
    const remSegura = removerRuna(p, espada.uid, 0, true, () => 0.0);
    expect(remSegura.sucesso).toBe(true);
    expect(remSegura.quebrou).toBe(false);
    expect(espada.runas?.length).toBe(0);
    expect(p.mochila.some((i) => i.itemId === 'runa-furia-maior')).toBe(true);
  });

  it('desmontar equipamento concede Pó Rúnico e migração de save v1 zera slotsRuna', () => {
    const p = criarPersonagem('Desmontador');
    adicionarItemMochila(p, 'espada-viajante', 1);
    const espada = p.mochila.find((i) => i.itemId === 'espada-viajante')!;
    const res = desmontarItem(p, espada.uid);
    expect(res.sucesso).toBe(true);
    expect(res.poGanho).toBeGreaterThan(0);
    expect(p.mochila.some((i) => i.itemId === 'po-runico')).toBe(true);

    const migrado = migrarSave({
      version: 1,
      personagem: p,
      estadoCaca: {
        mapaAtualId: 'campos-de-aurora',
        jogadorX: 456,
        jogadorY: 296,
      },
      configBot: { ligado: false },
    });
    expect(migrado?.version).toBe(2);
    expect(migrado?.palavrasRunicasDescobertas).toEqual([]);
  });
});
