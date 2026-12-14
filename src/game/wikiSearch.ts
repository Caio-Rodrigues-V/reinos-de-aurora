import { CATALOGO_CLASSES } from './data/classes';
import { CATALOGO_ITENS, RECEITAS_FERREIRO } from './data/items';
import { MAPAS } from './data/maps';
import { RECEITAS_CRAFT } from './data/receitas';
import { RUNAS } from './data/runas';
import { PAGINAS_MECANICAS_WIKI } from './data/wiki/mecanicas';

export type TipoWikiDestino =
  | 'item'
  | 'monstro'
  | 'mapa'
  | 'classe'
  | 'receita'
  | 'runa'
  | 'mecanica';

export interface WikiDestino {
  tipo: TipoWikiDestino;
  id: string;
}

export interface ResultadoBuscaWiki {
  tipo: TipoWikiDestino;
  id: string;
  titulo: string;
  subtitulo: string;
}

export function buscarNaWiki(termo: string): ResultadoBuscaWiki[] {
  const q = termo.trim().toLowerCase();
  if (!q) return [];

  const out: ResultadoBuscaWiki[] = [];

  for (const m of MAPAS) {
    if (m.nome.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)) {
      out.push({
        tipo: 'mapa',
        id: m.id,
        titulo: m.nome,
        subtitulo: `Mapa Nv. ${m.nivelMinimo}+`,
      });
    }
    for (const mob of [...m.monstros, m.chefe]) {
      if (mob.nome.toLowerCase().includes(q) || mob.id.toLowerCase().includes(q)) {
        out.push({
          tipo: 'monstro',
          id: mob.id,
          titulo: mob.nome,
          subtitulo: `${m.nome} · Nv. ${mob.nivel}`,
        });
      }
    }
  }

  for (const it of Object.values(CATALOGO_ITENS)) {
    if (it.nome.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)) {
      out.push({
        tipo: 'item',
        id: it.id,
        titulo: it.nome,
        subtitulo: `${it.categoria} · ${it.raridade}`,
      });
    }
  }

  for (const rec of RECEITAS_CRAFT) {
    const res = CATALOGO_ITENS[rec.resultadoItemId];
    if (
      rec.id.toLowerCase().includes(q) ||
      (res?.nome.toLowerCase().includes(q) ?? false)
    ) {
      out.push({
        tipo: 'receita',
        id: rec.id,
        titulo: `Receita: ${res?.nome ?? rec.resultadoItemId}`,
        subtitulo: `${rec.profissao} Nv. ${rec.nivelMinimo}`,
      });
    }
  }

  for (const r of RUNAS) {
    if (r.nome.toLowerCase().includes(q) || r.descricao.toLowerCase().includes(q)) {
      out.push({
        tipo: 'runa',
        id: r.id,
        titulo: r.nome,
        subtitulo: `Runa ${r.tier}`,
      });
    }
  }

  for (const c of Object.values(CATALOGO_CLASSES)) {
    if (
      c.nome.toLowerCase().includes(q) ||
      (c.papel ?? '').toLowerCase().includes(q)
    ) {
      out.push({
        tipo: 'classe',
        id: c.id,
        titulo: c.nome,
        subtitulo: c.papel ?? 'Classe',
      });
    }
  }

  for (const p of PAGINAS_MECANICAS_WIKI) {
    if (
      p.titulo.toLowerCase().includes(q) ||
      p.secoes.some(
        (s) =>
          s.titulo.toLowerCase().includes(q) || s.texto.toLowerCase().includes(q)
      )
    ) {
      out.push({
        tipo: 'mecanica',
        id: p.id,
        titulo: p.titulo,
        subtitulo: 'Mecânica do jogo',
      });
    }
  }

  return out;
}

export function receitasQueUsamItem(itemId: string) {
  const craft = RECEITAS_CRAFT.filter((r) =>
    r.materiais.some((m) => m.itemId === itemId)
  );
  const ferreiro = RECEITAS_FERREIRO.filter((r) =>
    r.materiais.some((m) => m.itemId === itemId)
  );
  return { craft, ferreiro };
}

export function receitasQueCriamItem(itemId: string) {
  const craft = RECEITAS_CRAFT.filter((r) => r.resultadoItemId === itemId);
  const ferreiro = RECEITAS_FERREIRO.filter((r) => r.resultadoItemId === itemId);
  return { craft, ferreiro };
}
