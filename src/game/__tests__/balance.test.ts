import { describe, expect, it } from 'vitest';
import { simularTodasClasses } from '../balance';

describe('Q2 Simulador de Balanceamento', () => {
  it('simula todas as 6 classes até nível 99 sem loops de morte', () => {
    const rels = simularTodasClasses();
    for (const r of rels) {
      console.log(
        `${r.classeId}: Nv.${r.nivelFinal} | ${r.horasTotal.toFixed(1)}h | mortes=${r.mortesTotal} | coroas=${r.coroasTotal}`
      );
      expect(r.mortesTotal).toBeLessThan(15);
    }
    const medias = rels.map((r) => r.horasTotal);
    const media = medias.reduce((a, b) => a + b, 0) / medias.length;
    console.log(`Média geral: ${media.toFixed(1)}h`);
    expect(media).toBeGreaterThan(10);
  });
});
