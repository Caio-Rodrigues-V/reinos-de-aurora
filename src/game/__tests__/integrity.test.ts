import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARTE_MAPAS } from '../data/arte';
import { CATALOGO_CARTAS } from '../data/cards';
import { CATALOGO_CLASSES } from '../data/classes';
import { ICONE_ITEM } from '../data/itemIcones';
import {
  CATALOGO_ITENS,
  ITENS_LOJA_CIDADE,
  RECEITAS_FERREIRO,
  buscarDefinicaoItem,
} from '../data/items';
import { MAPAS } from '../data/maps';
import { RECEITAS_CRAFT } from '../data/receitas';
import { ICONE_SKILL } from '../data/skillIcones';
import { SKILLS } from '../data/skills';

describe('Integridade de dados do Reinos de Aurora', () => {
  it('todo itemId em drops, receitas, provas e loja existe em CATALOGO_ITENS', () => {
    for (const mapa of MAPAS) {
      for (const m of [...mapa.monstros, mapa.chefe]) {
        for (const d of m.tabelaDrops) {
          expect(
            buscarDefinicaoItem(d.itemId),
            `Drop inexistente "${d.itemId}" no monstro "${m.id}"`
          ).toBeDefined();
        }
      }
    }

    for (const rec of RECEITAS_FERREIRO) {
      expect(
        buscarDefinicaoItem(rec.resultadoItemId),
        `Resultado inexistente "${rec.resultadoItemId}" na receita "${rec.id}"`
      ).toBeDefined();
      for (const mat of rec.materiais) {
        expect(
          buscarDefinicaoItem(mat.itemId),
          `Material inexistente "${mat.itemId}" na receita "${rec.id}"`
        ).toBeDefined();
      }
    }

    for (const c of Object.values(CATALOGO_CLASSES)) {
      if (c.prova) {
        expect(
          buscarDefinicaoItem(c.prova.itemId),
          `Item de prova inexistente "${c.prova.itemId}" na classe "${c.id}"`
        ).toBeDefined();
      }
    }

    for (const itemId of ITENS_LOJA_CIDADE) {
      expect(
        buscarDefinicaoItem(itemId),
        `Item da loja inexistente "${itemId}"`
      ).toBeDefined();
    }
  });

  it('toda skill tem ícone e posição única (7x5) na árvore da sua classe', () => {
    const posicoesPorClasse = new Map<string, Set<string>>();

    for (const sk of SKILLS) {
      expect(
        ICONE_SKILL[sk.id],
        `Skill "${sk.id}" sem ícone em ICONE_SKILL`
      ).toBeTruthy();

      expect(sk.pos.col).toBeGreaterThanOrEqual(0);
      expect(sk.pos.col).toBeLessThanOrEqual(6);
      expect(sk.pos.lin).toBeGreaterThanOrEqual(0);
      expect(sk.pos.lin).toBeLessThanOrEqual(4);

      const set = posicoesPorClasse.get(sk.classe) ?? new Set<string>();
      const chave = `${sk.pos.col},${sk.pos.lin}`;
      expect(
        set.has(chave),
        `Posição duplicada (${chave}) na classe "${sk.classe}" (skill "${sk.id}")`
      ).toBe(false);
      set.add(chave);
      posicoesPorClasse.set(sk.classe, set);
    }
  });

  it('todo mapa tem arte, chefe definido e carta para cada monstro e chefe', () => {
    for (const mapa of MAPAS) {
      expect(
        ARTE_MAPAS[mapa.id],
        `Mapa "${mapa.id}" sem entrada em ARTE_MAPAS`
      ).toBeDefined();
      expect(mapa.chefe, `Mapa "${mapa.id}" sem chefe`).toBeDefined();

      for (const m of [...mapa.monstros, mapa.chefe]) {
        const carta = CATALOGO_CARTAS.find((c) => c.monstroId === m.id);
        expect(
          carta,
          `Monstro/Chefe "${m.id}" no mapa "${mapa.id}" não tem carta em CATALOGO_CARTAS`
        ).toBeDefined();
      }
    }
  });

  it('todo item em CATALOGO_ITENS tem ícone em ICONE_ITEM e o arquivo PNG existe', () => {
    for (const item of Object.values(CATALOGO_ITENS)) {
      const iconUrl = ICONE_ITEM[item.id];
      expect(iconUrl, `Item "${item.id}" sem ícone em ICONE_ITEM`).toBeTruthy();
      const rel = iconUrl.replace(/^\//, '');
      const fullPath = path.resolve(process.cwd(), 'public', rel);
      expect(
        fs.existsSync(fullPath),
        `PNG não encontrado para "${item.id}": ${fullPath}`
      ).toBe(true);
    }
  });

  it('W1: toda receita de craft tem resultado, projeto (se houver) e materiais dropados por monstros', () => {
    const dropsMonstros = new Set<string>();
    for (const mapa of MAPAS) {
      for (const m of [...mapa.monstros, mapa.chefe]) {
        for (const d of m.tabelaDrops) {
          dropsMonstros.add(d.itemId);
        }
      }
    }

    expect(RECEITAS_CRAFT.length).toBeGreaterThanOrEqual(25);
    for (const rec of RECEITAS_CRAFT) {
      expect(
        buscarDefinicaoItem(rec.resultadoItemId),
        `Resultado "${rec.resultadoItemId}" inexistente na receita "${rec.id}"`
      ).toBeDefined();
      if (rec.requerProjeto) {
        expect(
          buscarDefinicaoItem(rec.requerProjeto),
          `Projeto "${rec.requerProjeto}" inexistente na receita "${rec.id}"`
        ).toBeDefined();
      }
      for (const mat of rec.materiais) {
        expect(
          buscarDefinicaoItem(mat.itemId),
          `Material "${mat.itemId}" inexistente na receita "${rec.id}"`
        ).toBeDefined();
        expect(
          dropsMonstros.has(mat.itemId) || mat.itemId === 'po-runico',
          `Material "${mat.itemId}" da receita "${rec.id}" não dropa de nenhum monstro`
        ).toBe(true);
      }
    }
  });
});
