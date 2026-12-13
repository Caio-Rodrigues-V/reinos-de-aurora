import { describe, expect, it } from 'vitest';
import { simularTodasClasses } from '../balance';

describe('Simulador de balanceamento 1-99', () => {
  it('simula jornada das 6 classes', () => {
    const res = simularTodasClasses({ maxHoras: 55 });
    for (const r of res) {
      console.log(
        `[BAL] ${r.classeNome}: Nv.${r.nivelFinal} em ${r.horasTotal}h | Mortes: ${r.mortesTotal} | Coroas: ${r.coroasTotal} | Raros: ${r.dropsRarosTotal} | Cartas: ${r.cartasTotal}`
      );
    }
    expect(res.length).toBe(6);
  }, 60000);
});
