import {
  enfileirarCraft,
  limiteFilaCraft,
  receitaDesbloqueada,
} from '../game/crafting';
import { iconeItem } from '../game/data/itemIcones';
import { buscarDefinicaoItem } from '../game/data/items';
import { RECEITAS_CRAFT, type ProfissaoCraftId } from '../game/data/receitas';
import { contarItemPorId } from '../game/inventory';
import {
  RECEITAS_PROFISSOES,
  criarEstadoProfissoesPadrao,
  executarReceitaProfissao,
  usarComidaBuff,
  type EstadoProfissoes,
  type ProfissaoId,
} from '../game/professions';
import type { SaveJogo } from '../game/save';

export interface EstadoProfissoesUi {
  aba: 'profissoes' | 'oficina';
  filtroProfissao: 'todas' | ProfissaoCraftId;
  filtroDisponibilidade: 'todas' | 'posso' | 'falta';
  receitaSelecionadaId: string | null;
}

export function criarEstadoProfissoesUi(): EstadoProfissoesUi {
  return {
    aba: 'profissoes',
    filtroProfissao: 'todas',
    filtroDisponibilidade: 'todas',
    receitaSelecionadaId: RECEITAS_CRAFT[0]?.id ?? null,
  };
}

export function renderizarProfissoes(
  container: HTMLElement,
  save: SaveJogo,
  aoAtualizar: () => void,
  aoToast?: (msg: string) => void,
  ui: EstadoProfissoesUi = criarEstadoProfissoesUi()
): void {
  if (!save.profissoes) {
    save.profissoes = criarEstadoProfissoesPadrao();
  }
  const profs = save.profissoes as EstadoProfissoes;
  if (!save.receitasConhecidas) save.receitasConhecidas = [];
  if (!save.filaCraft) save.filaCraft = [];

  const panel = document.createElement('section');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `
    <h2>Profissões & Oficina (Nv. 1–50)</h2>
    <span class="points-pill">Fila: ${save.filaCraft.length}/${limiteFilaCraft(save.isVip)}</span>
  `;
  panel.appendChild(header);

  const abas = document.createElement('div');
  abas.className = 'slot-buttons';
  abas.style.marginBottom = '10px';
  for (const [id, rot] of [
    ['profissoes', 'Coleta & Culinária'],
    ['oficina', 'Oficina de Equipamentos'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.aba === id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = rot;
    b.addEventListener('click', () => {
      ui.aba = id;
      aoAtualizar();
    });
    abas.appendChild(b);
  }
  panel.appendChild(abas);

  const nomes: Record<ProfissaoId, string> = {
    mineracao: '⛏ Mineração',
    herbalismo: '🌿 Herbalismo',
    culinaria: '🍲 Culinária',
    forja: '⚒ Forja',
    costura: '🧵 Costura',
    joalheria: '💎 Joalheria',
  };

  if (ui.aba === 'profissoes') {
    for (const id of [
      'mineracao',
      'herbalismo',
      'culinaria',
      'forja',
      'costura',
      'joalheria',
    ] as ProfissaoId[]) {
      const p = profs.niveis[id] ?? { nivel: 1, xp: 0, xpProximo: 50 };
      const pct = Math.min(100, Math.round((p.xp / Math.max(1, p.xpProximo)) * 100));
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `
        <div class="slot-meta" style="flex:1">
          <strong>${nomes[id]} — Nv. ${p.nivel}/50</strong>
          <div class="bar-track" style="height:6px;margin-top:3px"><div class="bar-fill bar-xp" style="width:${pct}%"></div></div>
        </div>
      `;
      panel.appendChild(row);
    }

    if (profs.comidaAtiva && profs.comidaAtiva.ateMs > Date.now()) {
      const min = Math.ceil((profs.comidaAtiva.ateMs - Date.now()) / 60_000);
      const buffBox = document.createElement('div');
      buffBox.className = 'feedback';
      buffBox.textContent = `Buff de Comida Ativo: ${profs.comidaAtiva.nome} (${min} min restantes)`;
      panel.appendChild(buffBox);
    }

    const list = document.createElement('div');
    list.className = 'slots-list';
    list.style.marginTop = '8px';
    for (const rec of RECEITAS_PROFISSOES) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `
        <div class="slot-meta">
          <strong>${rec.nome}</strong>
          <span>Requer Nv. ${rec.nivelMinimo} · ${rec.materiais
            .map((m) => `${m.quantidade}x ${buscarDefinicaoItem(m.itemId)?.nome ?? m.itemId}`)
            .join(' + ')}</span>
        </div>
      `;
      const btns = document.createElement('div');
      btns.style.display = 'flex';
      btns.style.gap = '6px';
      const bFazer = document.createElement('button');
      bFazer.type = 'button';
      bFazer.className = 'btn';
      bFazer.textContent = 'Criar';
      bFazer.addEventListener('click', () => {
        const r = executarReceitaProfissao(save.personagem, profs, rec.id);
        aoToast?.(r.mensagem);
        aoAtualizar();
      });
      btns.appendChild(bFazer);

      if (rec.profissao === 'culinaria' && contarItemPorId(save.personagem, rec.resultadoItemId) > 0) {
        const bComer = document.createElement('button');
        bComer.type = 'button';
        bComer.className = 'btn btn-tab active';
        bComer.textContent = 'Comer';
        bComer.addEventListener('click', () => {
          const r = usarComidaBuff(save.personagem, profs, rec.resultadoItemId);
          aoToast?.(r.mensagem);
          aoAtualizar();
        });
        btns.appendChild(bComer);
      }
      row.appendChild(btns);
      list.appendChild(row);
    }
    panel.appendChild(list);
    container.appendChild(panel);
    return;
  }

  // === ABA OFICINA ===
  const filtrosBar = document.createElement('div');
  filtrosBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px';
  for (const [id, rot] of [
    ['todas', 'Todas'],
    ['forja', 'Forja'],
    ['costura', 'Costura'],
    ['joalheria', 'Joalheria'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.filtroProfissao === id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = rot;
    b.addEventListener('click', () => {
      ui.filtroProfissao = id;
      aoAtualizar();
    });
    filtrosBar.appendChild(b);
  }
  for (const [id, rot] of [
    ['todas', 'Tudo'],
    ['posso', 'Posso fazer'],
    ['falta', 'Falta material'],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.filtroDisponibilidade === id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = rot;
    b.addEventListener('click', () => {
      ui.filtroDisponibilidade = id;
      aoAtualizar();
    });
    filtrosBar.appendChild(b);
  }
  panel.appendChild(filtrosBar);

  const podeFazerMateriais = (rec: (typeof RECEITAS_CRAFT)[number]): boolean =>
    rec.materiais.every((m) => contarItemPorId(save.personagem, m.itemId) >= m.quantidade) &&
    save.personagem.coroas >= rec.custoCoroas &&
    (profs.niveis[rec.profissao]?.nivel ?? 1) >= rec.nivelMinimo &&
    receitaDesbloqueada(rec, save.receitasConhecidas);

  const filtradas = RECEITAS_CRAFT.filter((rec) => {
    if (ui.filtroProfissao !== 'todas' && rec.profissao !== ui.filtroProfissao) {
      return false;
    }
    const temTudo = rec.materiais.every(
      (m) => contarItemPorId(save.personagem, m.itemId) >= m.quantidade
    );
    if (ui.filtroDisponibilidade === 'posso' && !temTudo) return false;
    if (ui.filtroDisponibilidade === 'falta' && temTudo) return false;
    return true;
  });

  if (!ui.receitaSelecionadaId || !filtradas.some((r) => r.id === ui.receitaSelecionadaId)) {
    ui.receitaSelecionadaId = filtradas[0]?.id ?? null;
  }

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:minmax(220px,1fr) minmax(240px,1.2fr);gap:10px';

  // Esquerda: lista de receitas
  const colEsq = document.createElement('div');
  colEsq.className = 'slots-list';
  colEsq.style.maxHeight = '360px';
  colEsq.style.overflowY = 'auto';

  if (filtradas.length === 0) {
    colEsq.innerHTML = '<div class="bot-hint">Nenhuma receita encontrada com este filtro.</div>';
  } else {
    for (const rec of filtradas) {
      const defRes = buscarDefinicaoItem(rec.resultadoItemId);
      const desbloq = receitaDesbloqueada(rec, save.receitasConhecidas);
      const ok = podeFazerMateriais(rec);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'slot-row';
      row.style.cssText = `width:100%;text-align:left;cursor:pointer;${
        ui.receitaSelecionadaId === rec.id
          ? 'border-color:#ffd75e;background:rgba(255,215,94,0.1)'
          : ''
      }`;
      row.innerHTML = `
        <img src="${iconeItem(rec.resultadoItemId)}" width="24" height="24" style="image-rendering:pixelated" alt="" />
        <div class="slot-meta" style="flex:1">
          <strong>${defRes?.nome ?? rec.resultadoItemId}${!desbloq ? ' 🔒' : ''}</strong>
          <span style="color:${ok ? '#8fdc5a' : '#9aa6c8'}">${nomes[rec.profissao]} Nv.${rec.nivelMinimo} · ${rec.tempoSegundos}s</span>
        </div>
      `;
      row.addEventListener('click', () => {
        ui.receitaSelecionadaId = rec.id;
        aoAtualizar();
      });
      colEsq.appendChild(row);
    }
  }

  // Direita: detalhe da receita + fila de craft
  const colDir = document.createElement('div');
  colDir.style.cssText = 'display:flex;flex-direction:column;gap:10px';

  const recSel = filtradas.find((r) => r.id === ui.receitaSelecionadaId);
  if (recSel) {
    const defRes = buscarDefinicaoItem(recSel.resultadoItemId);
    const nvAtual = profs.niveis[recSel.profissao]?.nivel ?? 1;
    const desbloq = receitaDesbloqueada(recSel, save.receitasConhecidas);

    const detBox = document.createElement('div');
    detBox.className = 'panel';
    detBox.style.padding = '10px';
    detBox.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <img src="${iconeItem(recSel.resultadoItemId)}" width="32" height="32" style="image-rendering:pixelated" alt="" />
        <div>
          <strong>${defRes?.nome ?? recSel.resultadoItemId}</strong>
          <div style="font-size:11px;color:#9aa6c8">${nomes[recSel.profissao]} Nv. ${recSel.nivelMinimo} (seu: ${nvAtual}) · ${recSel.tempoSegundos}s · +${recSel.xp} XP</div>
        </div>
      </div>
      ${
        !desbloq && recSel.requerProjeto
          ? `<div style="color:#ff8080;font-size:12px;margin-bottom:6px">Requer aprender: <strong>${buscarDefinicaoItem(recSel.requerProjeto)?.nome ?? recSel.requerProjeto}</strong></div>`
          : ''
      }
      <div style="font-size:12px;margin-bottom:6px">
        ${recSel.materiais
          .map((m) => {
            const tenho = contarItemPorId(save.personagem, m.itemId);
            const cor = tenho >= m.quantidade ? '#8fdc5a' : '#ff6b6b';
            const nomeM = buscarDefinicaoItem(m.itemId)?.nome ?? m.itemId;
            return `<div style="color:${cor}">${nomeM}: ${tenho}/${m.quantidade}</div>`;
          })
          .join('')}
        <div style="color:${save.personagem.coroas >= recSel.custoCoroas ? '#ffd75e' : '#ff6b6b'}">Custo: ${recSel.custoCoroas.toLocaleString('pt-BR')} Coroas</div>
      </div>
    `;
    const btnCraft = document.createElement('button');
    btnCraft.type = 'button';
    btnCraft.className = 'btn btn-tab active';
    btnCraft.textContent = 'Craftar';
    btnCraft.disabled = !podeFazerMateriais(recSel) || save.filaCraft.length >= limiteFilaCraft(save.isVip);
    btnCraft.addEventListener('click', () => {
      const res = enfileirarCraft(
        save.personagem,
        profs,
        save.receitasConhecidas,
        save.filaCraft!,
        recSel.id,
        save.isVip
      );
      aoToast?.(res.mensagem);
      aoAtualizar();
    });
    detBox.appendChild(btnCraft);
    colDir.appendChild(detBox);
  }

  // Fila de craft
  const filaBox = document.createElement('div');
  filaBox.className = 'panel';
  filaBox.style.padding = '10px';
  filaBox.innerHTML = `<strong style="font-size:12px">Fila de Craft (${save.filaCraft.length}/${limiteFilaCraft(save.isVip)})</strong>`;
  if (save.filaCraft.length === 0) {
    const v = document.createElement('div');
    v.className = 'bot-hint';
    v.textContent = 'Nenhum item sendo forjado no momento.';
    filaBox.appendChild(v);
  } else {
    const agora = Date.now();
    for (const itemFila of save.filaCraft) {
      const recF = RECEITAS_CRAFT.find((r) => r.id === itemFila.receitaId);
      const defF = recF ? buscarDefinicaoItem(recF.resultadoItemId) : null;
      const total = Math.max(1, itemFila.fimMs - itemFila.inicioMs);
      const dec = Math.max(0, Math.min(total, agora - itemFila.inicioMs));
      const pct = Math.round((dec / total) * 100);
      const restSeg = Math.max(0, Math.ceil((itemFila.fimMs - agora) / 1000));
      const rFila = document.createElement('div');
      rFila.style.marginTop = '6px';
      rFila.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span>${defF?.nome ?? itemFila.receitaId}</span>
          <span>${restSeg}s (${pct}%)</span>
        </div>
        <div class="bar-track" style="height:6px;margin-top:2px"><div class="bar-fill bar-xp" style="width:${pct}%"></div></div>
      `;
      filaBox.appendChild(rFila);
    }
  }
  colDir.appendChild(filaBox);

  grid.append(colEsq, colDir);
  panel.appendChild(grid);
  container.appendChild(panel);
}
