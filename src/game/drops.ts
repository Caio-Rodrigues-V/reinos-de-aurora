import {
  CATALOGO_ITENS,
  ITENS_LOJA_CIDADE,
  RECEITAS_FERREIRO,
} from './data/items';
import { MAPAS } from './data/maps';
import {
  atributosEfetivos,
  multiplicadorDiferencaNivel,
} from './formulas';
import { CATALOGO_MISSOES } from './missions';
import type { Personagem } from './types';

export interface FonteDropMonstro {
  monstroId: string;
  monstroNome: string;
  mapaId: string;
  mapaNome: string;
  nivelMinimoMapa: number;
  nivel: number;
  chancePercent: number;
  ehChefe: boolean;
}

export interface FonteItem {
  itemId: string;
  drops: FonteDropMonstro[];
  receitas: string[];
  lojas: string[];
  missoes: string[];
}

let cacheIndice: Record<string, FonteItem> | null = null;

function garantirFonte(
  indice: Record<string, FonteItem>,
  itemId: string
): FonteItem {
  if (!indice[itemId]) {
    indice[itemId] = {
      itemId,
      drops: [],
      receitas: [],
      lojas: [],
      missoes: [],
    };
  }
  return indice[itemId];
}

export function indiceFontes(): Record<string, FonteItem> {
  if (cacheIndice) return cacheIndice;
  const indice: Record<string, FonteItem> = {};

  for (const id of Object.keys(CATALOGO_ITENS)) {
    garantirFonte(indice, id);
  }

  for (const mapa of MAPAS) {
    for (const m of mapa.monstros) {
      for (const d of m.tabelaDrops) {
        garantirFonte(indice, d.itemId).drops.push({
          monstroId: m.id,
          monstroNome: m.nome,
          mapaId: mapa.id,
          mapaNome: mapa.nome,
          nivelMinimoMapa: mapa.nivelMinimo,
          nivel: m.nivel,
          chancePercent: d.chancePercent,
          ehChefe: false,
        });
      }
    }
    for (const d of mapa.chefe.tabelaDrops) {
      garantirFonte(indice, d.itemId).drops.push({
        monstroId: mapa.chefe.id,
        monstroNome: mapa.chefe.nome,
        mapaId: mapa.id,
        mapaNome: mapa.nome,
        nivelMinimoMapa: mapa.nivelMinimo,
        nivel: mapa.chefe.nivel,
        chancePercent: d.chancePercent,
        ehChefe: true,
      });
    }
  }

  for (const rec of RECEITAS_FERREIRO) {
    garantirFonte(indice, rec.resultadoItemId).receitas.push(
      `Ferreiro (${rec.mapaNome})`
    );
  }

  for (const lojaId of ITENS_LOJA_CIDADE) {
    garantirFonte(indice, lojaId).lojas.push('Loja da Cidade');
  }
  garantirFonte(indice, 'pocao-hp-grande').lojas.push('Mestre de Caça (1 Selo)');

  for (const mis of CATALOGO_MISSOES) {
    if (mis.recompensaItemId) {
      garantirFonte(indice, mis.recompensaItemId).missoes.push(mis.titulo);
    }
  }

  cacheIndice = indice;
  return indice;
}

export function melhoresFontesItem(
  itemId: string,
  limite = 3
): FonteDropMonstro[] {
  const fonte = indiceFontes()[itemId];
  if (!fonte) return [];
  return [...fonte.drops]
    .sort((a, b) => {
      const scoreA = a.chancePercent / Math.max(1, a.nivel);
      const scoreB = b.chancePercent / Math.max(1, b.nivel);
      return scoreB - scoreA;
    })
    .slice(0, limite);
}

export function chanceRealDropJogador(
  chanceBase: number,
  nivelMonstro: number,
  personagem: Personagem,
  isVip = false
): number {
  if (chanceBase >= 100) return 100;
  const multNivel = multiplicadorDiferencaNivel(
    nivelMonstro,
    personagem.nivelBase
  );
  const multSorte =
    1 + atributosEfetivos(personagem).atributos.sorte / 200;
  const multVip = isVip ? 1.2 : 1;
  const final = Math.min(90, chanceBase * multNivel * multSorte * multVip);
  return Math.round(final * 100) / 100;
}
