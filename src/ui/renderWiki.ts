import {
  obterArteClasse,
  obterArteMonstro,
} from '../game/data/arte';
import { obterUrlSpriteMonstro } from './art/monstros';
import { CATALOGO_CLASSES } from '../game/data/classes';
import { iconeItem } from '../game/data/itemIcones';
import {
  ROTULOS_RARIDADE,
  buscarDefinicaoItem,
  type RaridadeItem,
} from '../game/data/items';

const COR_RARIDADE: Record<RaridadeItem, string> = {
  comum: '#c8ccd8',
  incomum: '#5fae4f',
  raro: '#4cc9f0',
  epico: '#c792ea',
  lendario: '#ffd166',
};
import { MAPAS, obterElementoMonstro } from '../game/data/maps';
import { RECEITAS_CRAFT } from '../game/data/receitas';
import { PALAVRAS_RUNICAS, RUNAS, buscarRunaPorId } from '../game/data/runas';
import { PAGINAS_MECANICAS_WIKI } from '../game/data/wiki/mecanicas';
import { chanceRealDropJogador, indiceFontes } from '../game/drops';
import { ROTULO_ELEMENTO } from '../game/formulas';
import {
  buscarNaWiki,
  receitasQueCriamItem,
  receitasQueUsamItem,
  type WikiDestino,
} from '../game/wikiSearch';
import type { ClasseId } from '../game/types';
import type { SaveJogo } from '../game/save';
import { criarEstadoCodiceUi, renderizarCodiceClasses } from './renderClassCodex';
import { buscarHistoricoPreco } from './supabase';

export function criarLinkWiki(
  rotulo: string,
  destino: WikiDestino,
  navegar: (dest: WikiDestino) => void
): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.style.cssText =
    'padding:1px 6px;font-size:11px;display:inline-flex;align-items:center;gap:4px;border-color:rgba(95,211,245,0.45);color:#5fd3f5';
  b.textContent = rotulo;
  b.addEventListener('click', () => navegar(destino));
  return b;
}

export function renderizarBuscaGlobalWiki(
  host: HTMLElement,
  termo: string,
  navegar: (dest: WikiDestino) => void
): void {
  const res = buscarNaWiki(termo);
  if (res.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent = `Nenhum resultado na Wiki para "${termo}".`;
    host.appendChild(empty);
    return;
  }

  const grupos = new Map<string, typeof res>();
  const rotulos: Record<string, string> = {
    monstro: 'Monstros',
    item: 'Itens',
    mapa: 'Mapas',
    receita: 'Receitas',
    runa: 'Runas',
    classe: 'Classes',
    mecanica: 'Mecânicas',
  };

  for (const r of res) {
    const arr = grupos.get(r.tipo) ?? [];
    arr.push(r);
    grupos.set(r.tipo, arr);
  }

  for (const [tipo, lista] of grupos.entries()) {
    const sec = document.createElement('div');
    sec.className = 'panel';
    sec.style.marginBottom = '8px';
    sec.innerHTML = `<div class="panel-header"><h3>${rotulos[tipo] ?? tipo} (${lista.length})</h3></div>`;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    for (const entry of lista.slice(0, 20)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = `${entry.titulo} (${entry.subtitulo})`;
      btn.addEventListener('click', () =>
        navegar({ tipo: entry.tipo, id: entry.id })
      );
      wrap.appendChild(btn);
    }
    sec.appendChild(wrap);
    host.appendChild(sec);
  }
}

export function renderizarDetalheWiki(
  host: HTMLElement,
  destino: WikiDestino,
  save: SaveJogo,
  navegar: (dest: WikiDestino) => void,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void
): void {
  const { personagem, isVip } = save;

  if (destino.tipo === 'item') {
    const def = buscarDefinicaoItem(destino.id);
    if (!def) {
      host.innerHTML = '<div class="bot-hint">Item não encontrado.</div>';
      return;
    }

    const head = document.createElement('div');
    head.style.cssText =
      'display:flex;align-items:center;gap:10px;margin-bottom:10px';
    head.innerHTML = `
      <img src="${iconeItem(def.id)}" width="44" height="44" style="image-rendering:pixelated" alt="" />
      <div>
        <h3 style="margin:0;color:${COR_RARIDADE[def.raridade]}">${def.nome}</h3>
        <div style="font-size:12px;color:#9aa6c8">${ROTULOS_RARIDADE[def.raridade]} · ${def.categoria} · Peso ${def.peso}</div>
        <div style="font-size:12px;margin-top:2px">${def.descricao}</div>
      </div>
    `;
    host.appendChild(head);

    // Preço médio no mercado (assíncrono)
    const precoBox = document.createElement('div');
    precoBox.className = 'feedback';
    precoBox.style.marginBottom = '8px';
    precoBox.textContent = 'Mercado: carregando média de preço (30 dias)...';
    host.appendChild(precoBox);
    void buscarHistoricoPreco(def.id, 30).then((hist) => {
      if (hist.length === 0) {
        precoBox.textContent =
          'Mercado: sem vendas registradas nos últimos 30 dias.';
      } else {
        const media = Math.round(
          hist.reduce((a, b) => a + b.price_coroas, 0) / hist.length
        );
        precoBox.textContent = `Mercado (30d): média de ${media.toLocaleString('pt-BR')} Coroas (${hist.length} vendas).`;
      }
    });

    // Quem dropa
    const fontes = indiceFontes()[def.id]?.drops ?? [];
    const dropSec = document.createElement('div');
    dropSec.className = 'panel';
    dropSec.style.marginBottom = '8px';
    dropSec.innerHTML = '<strong>Quem dropa</strong>';
    if (fontes.length === 0) {
      dropSec.innerHTML +=
        '<div class="bot-hint">Nenhum monstro dropa este item diretamente.</div>';
    } else {
      for (const f of fontes) {
        const real = chanceRealDropJogador(
          f.chancePercent,
          f.nivel,
          personagem,
          isVip
        );
        const row = document.createElement('div');
        row.style.cssText =
          'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;font-size:12px';
        row.appendChild(
          criarLinkWiki(f.monstroNome, { tipo: 'monstro', id: f.monstroId }, navegar)
        );
        row.appendChild(
          criarLinkWiki(f.mapaNome, { tipo: 'mapa', id: f.mapaId }, navegar)
        );
        const span = document.createElement('span');
        span.textContent = `Nv.${f.nivel} · ${real}%`;
        row.appendChild(span);
        if (aoCacarAqui && !f.ehChefe) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn';
          btn.style.cssText = 'padding:1px 6px;font-size:11px';
          btn.textContent = 'Caçar aqui';
          btn.addEventListener('click', () =>
            aoCacarAqui(f.mapaId, f.monstroId)
          );
          row.appendChild(btn);
        }
        dropSec.appendChild(row);
      }
    }
    host.appendChild(dropSec);

    // Em qual receita é feito & em qual entra
    const feitas = receitasQueCriamItem(def.id);
    const feitasSec = document.createElement('div');
    feitasSec.className = 'panel';
    feitasSec.style.marginBottom = '8px';
    feitasSec.innerHTML = '<strong>Como fabricar</strong>';
    if (feitas.craft.length === 0 && feitas.ferreiro.length === 0) {
      feitasSec.innerHTML +=
        '<div class="bot-hint">Não é fabricado por receita.</div>';
    } else {
      for (const r of feitas.craft) {
        const row = document.createElement('div');
        row.style.cssText =
          'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;font-size:12px';
        row.appendChild(
          criarLinkWiki(
            `Oficina (${r.profissao} Nv.${r.nivelMinimo})`,
            { tipo: 'receita', id: r.id },
            navegar
          )
        );
        for (const m of r.materiais) {
          const dm = buscarDefinicaoItem(m.itemId);
          row.appendChild(
            criarLinkWiki(
              `${m.quantidade}x ${dm?.nome ?? m.itemId}`,
              { tipo: 'item', id: m.itemId },
              navegar
            )
          );
        }
        feitasSec.appendChild(row);
      }
    }
    host.appendChild(feitasSec);

    const usadas = receitasQueUsamItem(def.id);
    const usadasSec = document.createElement('div');
    usadasSec.className = 'panel';
    usadasSec.innerHTML = '<strong>Receitas que usam este material</strong>';
    if (usadas.craft.length === 0 && usadas.ferreiro.length === 0) {
      usadasSec.innerHTML +=
        '<div class="bot-hint">Não é usado como material em receitas.</div>';
    } else {
      for (const r of usadas.craft) {
        const resDef = buscarDefinicaoItem(r.resultadoItemId);
        const row = document.createElement('div');
        row.style.cssText = 'margin-top:4px';
        row.appendChild(
          criarLinkWiki(
            `${resDef?.nome ?? r.resultadoItemId} (${r.profissao})`,
            { tipo: 'receita', id: r.id },
            navegar
          )
        );
        usadasSec.appendChild(row);
      }
    }
    host.appendChild(usadasSec);
    return;
  }

  if (destino.tipo === 'monstro') {
    let achado: { mapa: (typeof MAPAS)[number]; mob: (typeof MAPAS)[number]['chefe']; ehChefe: boolean } | null =
      null;
    for (const m of MAPAS) {
      const mob = m.monstros.find((x) => x.id === destino.id);
      if (mob) {
        achado = { mapa: m, mob, ehChefe: false };
        break;
      }
      if (m.chefe.id === destino.id) {
        achado = { mapa: m, mob: m.chefe, ehChefe: true };
        break;
      }
    }
    if (!achado) {
      host.innerHTML = '<div class="bot-hint">Monstro não encontrado.</div>';
      return;
    }
    const { mapa, mob, ehChefe } = achado;
    const elem = obterElementoMonstro(mob);
    const arte = obterArteMonstro(mob.id);

    const head = document.createElement('div');
    head.style.cssText =
      'display:flex;align-items:center;gap:10px;margin-bottom:10px';
    head.innerHTML = `
      <img src="${obterUrlSpriteMonstro(mob.id)}" onerror="this.onerror=null;this.src='${arte.faceset}'" width="48" height="48" style="image-rendering:pixelated;object-fit:contain;border-radius:4px" alt="" />
      <div>
        <h3 style="margin:0">${mob.nome}${ehChefe ? ' (Chefe)' : ''}</h3>
        <div style="font-size:12px;color:#9aa6c8">Nv.${mob.nivel} · ${ROTULO_ELEMENTO[elem.elemento]} · HP ${mob.hpMaximo.toLocaleString('pt-BR')} · ATQ ${mob.ataque} · DEF ${mob.defesa}</div>
      </div>
    `;
    host.appendChild(head);

    const mapaRow = document.createElement('div');
    mapaRow.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px';
    mapaRow.innerHTML = '<span style="font-size:12px">Mapa:</span>';
    mapaRow.appendChild(
      criarLinkWiki(mapa.nome, { tipo: 'mapa', id: mapa.id }, navegar)
    );
    if (aoCacarAqui && !ehChefe) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-tab active';
      btn.textContent = 'Caçar aqui';
      btn.addEventListener('click', () => aoCacarAqui(mapa.id, mob.id));
      mapaRow.appendChild(btn);
    }
    host.appendChild(mapaRow);

    const dropsSec = document.createElement('div');
    dropsSec.className = 'panel';
    dropsSec.innerHTML = '<strong>Tabela de Drops</strong>';
    for (const d of mob.tabelaDrops) {
      const real = chanceRealDropJogador(
        d.chancePercent,
        mob.nivel,
        personagem,
        isVip
      );
      const row = document.createElement('div');
      row.style.cssText =
        'display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px';
      row.appendChild(
        criarLinkWiki(d.nome, { tipo: 'item', id: d.itemId }, navegar)
      );
      const sp = document.createElement('span');
      sp.textContent = `${real}% (base ${d.chancePercent}%)`;
      row.appendChild(sp);
      dropsSec.appendChild(row);
    }
    host.appendChild(dropsSec);
    return;
  }

  if (destino.tipo === 'mapa') {
    const mapa = MAPAS.find((m) => m.id === destino.id);
    if (!mapa) {
      host.innerHTML = '<div class="bot-hint">Mapa não encontrado.</div>';
      return;
    }
    host.innerHTML = `<h3>${mapa.nome} (Nv. ${mapa.nivelMinimo}+)</h3><p class="bot-hint">${mapa.descricao}</p>`;
    const mobsBox = document.createElement('div');
    mobsBox.className = 'panel';
    mobsBox.innerHTML = '<strong>Monstros e Chefe</strong>';
    for (const mob of [...mapa.monstros, mapa.chefe]) {
      const row = document.createElement('div');
      row.style.cssText = 'margin-top:4px;display:flex;gap:8px;align-items:center';
      row.appendChild(
        criarLinkWiki(
          `${mob.nome} (Nv.${mob.nivel})`,
          { tipo: 'monstro', id: mob.id },
          navegar
        )
      );
      mobsBox.appendChild(row);
    }
    host.appendChild(mobsBox);
    return;
  }

  if (destino.tipo === 'receita') {
    const rec = RECEITAS_CRAFT.find((r) => r.id === destino.id);
    if (!rec) {
      host.innerHTML = '<div class="bot-hint">Receita não encontrada.</div>';
      return;
    }
    const resDef = buscarDefinicaoItem(rec.resultadoItemId);
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:10px;margin-bottom:8px';
    head.innerHTML = `
      <img src="${iconeItem(rec.resultadoItemId)}" width="40" height="40" style="image-rendering:pixelated" alt="" />
      <div>
        <h3 style="margin:0">Receita: ${resDef?.nome ?? rec.resultadoItemId}</h3>
        <div style="font-size:12px;color:#9aa6c8">${rec.profissao} Nv.${rec.nivelMinimo} · ${rec.tempoSegundos}s · ${rec.custoCoroas} Coroas · +${rec.xp} XP</div>
      </div>
    `;
    host.appendChild(head);
    const matsBox = document.createElement('div');
    matsBox.className = 'panel';
    matsBox.innerHTML = '<strong>Materiais e Onde Conseguir</strong>';
    for (const m of rec.materiais) {
      const dm = buscarDefinicaoItem(m.itemId);
      const row = document.createElement('div');
      row.style.cssText = 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center';
      row.appendChild(
        criarLinkWiki(
          `${m.quantidade}x ${dm?.nome ?? m.itemId}`,
          { tipo: 'item', id: m.itemId },
          navegar
        )
      );
      const fontes = indiceFontes()[m.itemId]?.drops ?? [];
      if (fontes[0]) {
        const sp = document.createElement('span');
        sp.style.fontSize = '11px';
        sp.style.color = '#9aa6c8';
        sp.textContent = `Dropa de: ${fontes[0].monstroNome} (${fontes[0].mapaNome})`;
        row.appendChild(sp);
      }
      matsBox.appendChild(row);
    }
    host.appendChild(matsBox);
    return;
  }

  if (destino.tipo === 'runa') {
    const runa = buscarRunaPorId(destino.id);
    if (!runa) {
      host.innerHTML = '<div class="bot-hint">Runa não encontrada.</div>';
      return;
    }
    host.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <img src="${iconeItem(runa.id)}" width="40" height="40" style="image-rendering:pixelated" alt="" />
        <div>
          <h3 style="margin:0">${runa.nome}</h3>
          <div style="font-size:12px;color:#9aa6c8">Tier: ${runa.tier} · Slots: ${runa.slotsPermitidos.join(', ')}</div>
          <div style="font-size:12px;margin-top:2px">${runa.descricao}</div>
        </div>
      </div>
    `;
    return;
  }

  if (destino.tipo === 'classe') {
    const cl = CATALOGO_CLASSES[destino.id as ClasseId];
    if (!cl) {
      host.innerHTML = '<div class="bot-hint">Classe não encontrada.</div>';
      return;
    }
    const arte = obterArteClasse(cl.id);
    host.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <img src="${arte.faceset}" width="44" height="44" style="image-rendering:pixelated;border-radius:4px" alt="" />
        <div>
          <h3 style="margin:0;color:#ffd75e">${cl.nome}</h3>
          <div style="font-size:12px;color:#9aa6c8">${cl.papel} · Armas: ${cl.armasPermitidas.join(', ')}</div>
        </div>
      </div>
      <p style="font-size:12px">${cl.descricaoLonga}</p>
    `;
    return;
  }

  if (destino.tipo === 'mecanica') {
    const pag = PAGINAS_MECANICAS_WIKI.find((p) => p.id === destino.id);
    if (!pag) {
      host.innerHTML = '<div class="bot-hint">Página não encontrada.</div>';
      return;
    }
    host.innerHTML = `<h3>${pag.titulo}</h3>`;
    for (const sec of pag.secoes) {
      const box = document.createElement('div');
      box.className = 'panel';
      box.style.marginBottom = '8px';
      box.innerHTML = `<strong>${sec.titulo}</strong><p style="margin:4px 0 0;font-size:12px;line-height:1.45">${sec.texto}</p>`;
      host.appendChild(box);
    }
  }
}

export function renderizarAbaClassesWiki(
  host: HTMLElement,
  save: SaveJogo,
  aoAtualizar: () => void,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void
): void {
  const uiCodice = criarEstadoCodiceUi(save.personagem.classe);
  renderizarCodiceClasses(
    host,
    save.personagem,
    uiCodice,
    aoAtualizar,
    (mapaId) => aoCacarAqui?.(mapaId, '')
  );
}

export function renderizarAbaReceitasWiki(
  host: HTMLElement,
  navegar: (dest: WikiDestino) => void
): void {
  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid;grid-template-columns:200px 1fr;gap:10px';
  const idx = document.createElement('div');
  idx.className = 'slots-list';
  idx.style.maxHeight = '380px';
  idx.style.overflowY = 'auto';

  const det = document.createElement('div');
  det.className = 'panel';
  det.innerHTML =
    '<div class="bot-hint">Selecione uma receita ao lado para ver materiais e onde conseguir.</div>';

  for (const r of RECEITAS_CRAFT) {
    const resDef = buscarDefinicaoItem(r.resultadoItemId);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slot-row';
    b.style.cssText = 'width:100%;text-align:left;cursor:pointer';
    b.innerHTML = `<img src="${iconeItem(r.resultadoItemId)}" width="22" height="22" style="image-rendering:pixelated" alt="" /><span>${resDef?.nome ?? r.resultadoItemId}</span>`;
    b.addEventListener('click', () => {
      det.innerHTML = '';
      renderizarDetalheWiki(det, { tipo: 'receita', id: r.id }, {} as SaveJogo, navegar);
    });
    idx.appendChild(b);
  }
  grid.append(idx, det);
  host.appendChild(grid);
}

export function renderizarAbaRunasWiki(
  host: HTMLElement,
  save: SaveJogo,
  navegar: (dest: WikiDestino) => void
): void {
  const secRunas = document.createElement('div');
  secRunas.className = 'panel';
  secRunas.style.marginBottom = '10px';
  secRunas.innerHTML = '<h3>Runas (Menor · Maior · Ancestral)</h3>';
  for (const r of RUNAS) {
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.style.marginTop = '4px';
    row.innerHTML = `
      <img src="${iconeItem(r.id)}" width="24" height="24" style="image-rendering:pixelated" alt="" />
      <div class="slot-meta" style="flex:1">
        <strong>${r.nome} (${r.tier})</strong>
        <span>${r.slotsPermitidos.join(', ')} · ${r.descricao}</span>
      </div>
    `;
    row.appendChild(
      criarLinkWiki('Ver', { tipo: 'runa', id: r.id }, navegar)
    );
    secRunas.appendChild(row);
  }
  host.appendChild(secRunas);

  const descobertas = new Set(save.palavrasRunicasDescobertas ?? []);
  const secPw = document.createElement('div');
  secPw.className = 'panel';
  secPw.innerHTML =
    '<h3>Palavras Rúnicas (Segredos)</h3><div class="bot-hint">Combine 2 runas específicas no mesmo equipamento para descobrir.</div>';
  for (const pw of PALAVRAS_RUNICAS) {
    const rev = descobertas.has(pw.id);
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.style.marginTop = '4px';
    row.innerHTML = rev
      ? `<div class="slot-meta"><strong>✦ ${pw.nome}</strong><span>${pw.descricao}</span></div>`
      : `<div class="slot-meta"><strong>??? (Segredo não descoberto)</strong><span>Combine duas runas compatíveis no mesmo item.</span></div>`;
    secPw.appendChild(row);
  }
  host.appendChild(secPw);
}

export function renderizarAbaMecanicasWiki(
  host: HTMLElement,
  selecionadaId: string,
  aoSelecionar: (id: string) => void
): void {
  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid;grid-template-columns:200px 1fr;gap:10px';

  const idx = document.createElement('div');
  idx.className = 'slots-list';
  for (const p of PAGINAS_MECANICAS_WIKI) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = p.id === selecionadaId ? 'btn btn-tab active' : 'btn';
    b.style.textAlign = 'left';
    b.textContent = p.titulo;
    b.addEventListener('click', () => aoSelecionar(p.id));
    idx.appendChild(b);
  }

  const det = document.createElement('div');
  const pag =
    PAGINAS_MECANICAS_WIKI.find((p) => p.id === selecionadaId) ??
    PAGINAS_MECANICAS_WIKI[0];
  det.innerHTML = `<h3 style="margin-top:0">${pag.titulo}</h3>`;
  for (const sec of pag.secoes) {
    const box = document.createElement('div');
    box.className = 'panel';
    box.style.marginBottom = '8px';
    box.innerHTML = `<strong>${sec.titulo}</strong><p style="margin:4px 0 0;font-size:12px;line-height:1.45">${sec.texto}</p>`;
    det.appendChild(box);
  }

  grid.append(idx, det);
  host.appendChild(grid);
}
