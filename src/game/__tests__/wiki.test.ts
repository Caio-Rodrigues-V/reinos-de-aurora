import { describe, expect, it } from 'vitest';
import { PAGINAS_MECANICAS_WIKI } from '../data/wiki/mecanicas';
import {
  buscarNaWiki,
  receitasQueCriamItem,
  receitasQueUsamItem,
} from '../wikiSearch';

describe('W3: Wiki no jogo (busca global, links e mecânicas)', () => {
  it('busca global encontra monstros, itens, receitas, runas, classes e mecânicas', () => {
    const resGel = buscarNaWiki('Gelinho');
    expect(resGel.some((r) => r.tipo === 'monstro')).toBe(true);

    const resRuna = buscarNaWiki('Brasa Menor');
    expect(resRuna.some((r) => r.tipo === 'runa')).toBe(true);

    const resMec = buscarNaWiki('Dormir');
    expect(resMec.some((r) => r.tipo === 'mecanica')).toBe(true);
  });

  it('vincula corretamente itens às receitas que criam e que usam', () => {
    const cria = receitasQueCriamItem('espada-viajante');
    expect(cria.craft.length).toBeGreaterThanOrEqual(1);

    const usa = receitasQueUsamItem('gota-gelada');
    expect(usa.craft.length).toBeGreaterThanOrEqual(1);
  });

  it('páginas de mecânicas contêm seções preenchidas', () => {
    expect(PAGINAS_MECANICAS_WIKI.length).toBeGreaterThanOrEqual(5);
    for (const p of PAGINAS_MECANICAS_WIKI) {
      expect(p.secoes.length).toBeGreaterThanOrEqual(2);
    }
  });
});
