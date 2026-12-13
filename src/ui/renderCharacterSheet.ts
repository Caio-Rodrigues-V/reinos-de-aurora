import {
  aumentarAtributo,
  aplicarSlotDistribuicao,
  resetarAtributos,
  salvarSlotDistribuicao,
  simularIncrementoAtributo,
} from '../game/character';
import {
  DEFINICOES_ATRIBUTOS,
  VALOR_MAXIMO_ATRIBUTO,
} from '../game/data/attributes';
import { CATALOGO_CLASSES } from '../game/data/classes';
import { buscarDefinicaoItem } from '../game/data/items';
import { iconeItem } from '../game/data/itemIcones';
import { bonusAtributoClasse, calcularEstatisticas } from '../game/formulas';
import { desenharAtorNinja } from './art/ninjaArt';
import type {
  AtributoId,
  EstatisticasDerivadas,
  Personagem,
} from '../game/types';

export interface EstadoFichaUi {
  atributoFocado: AtributoId;
  mensagem: string;
  erro: boolean;
}

const ROTULOS_ESTATISTICAS: Array<{
  chave: keyof EstatisticasDerivadas;
  nome: string;
  sufixo?: string;
}> = [
  { chave: 'ataqueFisico', nome: 'Ataque Físico' },
  { chave: 'ataqueMagico', nome: 'Ataque Mágico' },
  { chave: 'precisao', nome: 'Precisão' },
  { chave: 'esquiva', nome: 'Esquiva' },
  { chave: 'critico', nome: 'Crítico', sufixo: '%' },
  { chave: 'defesaFisica', nome: 'Defesa Física' },
  { chave: 'defesaMagica', nome: 'Defesa Mágica' },
  { chave: 'velocidadeAtaque', nome: 'Vel. de Ataque', sufixo: '/s' },
  { chave: 'hpMaximo', nome: 'HP Máximo' },
  { chave: 'spMaximo', nome: 'SP Máximo' },
];

export function renderizarConteudoFicha(
  container: HTMLElement,
  personagem: Personagem,
  estado: EstadoFichaUi,
  aoAtualizar: () => void,
  isVip = false
): void {
  const stats = calcularEstatisticas(personagem);
  container.innerHTML = '';

  // Retrato animado do personagem + equipamentos no topo
  const heroCard = document.createElement('div');
  heroCard.className = 'sheet-hero-card';
  const canvasHero = document.createElement('canvas');
  canvasHero.width = 64;
  canvasHero.height = 64;
  canvasHero.className = 'sheet-hero-canvas';
  const ctxHero = canvasHero.getContext('2d');
  if (ctxHero) {
    ctxHero.imageSmoothingEnabled = false;
    ctxHero.scale(3, 3);
    desenharAtorNinja(ctxHero, {
      tipo: 'classe',
      id: personagem.classe,
      visualAprendizId: personagem.visualAprendizId,
      x: 10.5,
      y: 16,
      direcao: 0,
      anim: 'parado',
      tempoSeg: performance.now() / 1000,
    });
  }
  const heroInfo = document.createElement('div');
  heroInfo.className = 'sheet-hero-info';
  const clDef = CATALOGO_CLASSES[personagem.classe];
  const eqItems = Object.values(personagem.equipamentos ?? {})
    .filter((eq): eq is NonNullable<typeof eq> => Boolean(eq))
    .slice(0, 8);
  const eqHtml =
    eqItems.length > 0
      ? eqItems
          .map((eq) => {
            const defI = buscarDefinicaoItem(eq.itemId);
            return `<span class="delta-chip" style="padding:2px 5px;display:inline-flex;align-items:center;gap:4px"><img src="${iconeItem(eq.itemId)}" width="16" height="16" style="image-rendering:pixelated" alt="" />${defI?.nome ?? eq.itemId}${eq.nivelRefino > 0 ? ` +${eq.nivelRefino}` : ''}</span>`;
          })
          .join('')
      : '<span style="font-size:11px;color:#9ca3b8">Sem equipamentos equipados</span>';
  heroInfo.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <strong style="font-size:15px;color:#ffd75e">${personagem.nome}</strong>
      <span class="points-pill">${clDef?.nome ?? personagem.classe} · Nv.${personagem.nivelBase} (Cl.${personagem.nivelClasse})</span>
    </div>
    <div class="tooltip-deltas" style="margin-top:4px">${eqHtml}</div>
  `;
  heroCard.append(canvasHero, heroInfo);
  container.appendChild(heroCard);

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Left: Attributes + inline non-overlapping tooltip box
  const attrPanel = document.createElement('section');
  attrPanel.className = 'panel';

  const attrHeader = document.createElement('div');
  attrHeader.className = 'panel-header';
  attrHeader.innerHTML = `
    <h2>Atributos</h2>
    <span class="points-pill">Pontos livres: ${personagem.pontosAtributoLivres}</span>
  `;
  attrPanel.appendChild(attrHeader);

  const attrList = document.createElement('div');
  attrList.className = 'attr-list';

  for (const def of DEFINICOES_ATRIBUTOS) {
    const valor = personagem.atributos[def.id];
    const simItem = simularIncrementoAtributo(personagem, def.id);

    const row = document.createElement('div');
    row.className = 'attr-row';
    row.addEventListener('mouseenter', () => {
      if (estado.atributoFocado !== def.id) {
        estado.atributoFocado = def.id;
        renderTooltipOnly();
      }
    });

    const info = document.createElement('div');
    info.className = 'attr-info';

    const tag = document.createElement('span');
    tag.className = 'attr-tag';
    tag.textContent = def.sigla;

    const nomeEl = document.createElement('span');
    nomeEl.className = 'attr-name';
    nomeEl.textContent = def.nome;

    const btnInfo = document.createElement('button');
    btnInfo.type = 'button';
    btnInfo.className = 'btn btn-info';
    btnInfo.textContent = '?';
    btnInfo.setAttribute('aria-label', `Detalhes de ${def.nome}`);
    btnInfo.addEventListener('click', () => {
      estado.atributoFocado = def.id;
      renderTooltipOnly();
    });

    info.append(tag, nomeEl, btnInfo);

    const valEl = document.createElement('span');
    valEl.className = 'attr-value';
    const bClasse = bonusAtributoClasse(personagem)[def.id];
    valEl.innerHTML =
      bClasse > 0
        ? `${valor} <span style="color:#8fdc5a;font-size:0.78rem">+${bClasse} (classe)</span>`
        : String(valor);

    const costEl = document.createElement('span');
    costEl.className = 'attr-cost';
    costEl.textContent =
      valor >= VALOR_MAXIMO_ATRIBUTO ? 'Máx (99)' : `Custo: ${simItem.custo}`;

    const btnPlus = document.createElement('button');
    btnPlus.type = 'button';
    btnPlus.className = 'btn btn-plus';
    btnPlus.textContent = '+';
    btnPlus.disabled = !simItem.podeAumentar;
    btnPlus.setAttribute('aria-label', `Aumentar ${def.nome}`);
    btnPlus.addEventListener('click', () => {
      const res = aumentarAtributo(personagem, def.id);
      estado.atributoFocado = def.id;
      estado.mensagem = res.mensagem;
      estado.erro = !res.sucesso;
      aoAtualizar();
    });

    row.append(info, valEl, costEl, btnPlus);

    const barWrap = document.createElement('div');
    barWrap.className = 'bar-track';
    barWrap.style.cssText = 'grid-column:1 / -1;height:5px;margin-top:3px';
    const pctAttr = Math.min(100, Math.round(((valor + bClasse) / VALOR_MAXIMO_ATRIBUTO) * 100));
    barWrap.innerHTML = `<div class="bar-fill bar-xp" style="width:${pctAttr}%"></div>`;
    row.appendChild(barWrap);

    attrList.appendChild(row);
  }

  attrPanel.appendChild(attrList);

  const tooltipBox = document.createElement('div');
  tooltipBox.className = 'tooltip-box';
  tooltipBox.id = 'attr-tooltip-box';
  attrPanel.appendChild(tooltipBox);

  function renderTooltipOnly(): void {
    const def =
      DEFINICOES_ATRIBUTOS.find((a) => a.id === estado.atributoFocado) ??
      DEFINICOES_ATRIBUTOS[0];
    const s = simularIncrementoAtributo(personagem, def.id);

    const deltasHtml = ROTULOS_ESTATISTICAS.filter(
      (item) => s.deltas[item.chave] !== 0
    )
      .map((item) => {
        const d = s.deltas[item.chave];
        const sinal = d > 0 ? '+' : '';
        return `<span class="delta-chip">${item.nome}: ${sinal}${d}${item.sufixo ?? ''}</span>`;
      })
      .join('');

    tooltipBox.innerHTML = `
      <div class="tooltip-title">${def.nome} (${def.sigla}) — ${
        s.noMaximo ? 'No máximo' : `Prévias de +1 (custa ${s.custo} pts)`
      }</div>
      <div>${def.descricao}</div>
      <div class="tooltip-deltas">${
        s.noMaximo
          ? '<span class="delta-chip">Limite 99 atingido</span>'
          : deltasHtml || '<span class="delta-chip">Sem variação imediata</span>'
      }</div>
    `;
  }

  renderTooltipOnly();

  const actionsRow = document.createElement('div');
  actionsRow.className = 'actions-row';

  const ehAprendiz =
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste';

  const btnReset = document.createElement('button');
  btnReset.type = 'button';
  btnReset.className = 'btn';
  btnReset.textContent = ehAprendiz
    ? 'Resetar atributos (Grátis)'
    : 'Reset pago (Aprendiz é grátis)';
  btnReset.disabled = !ehAprendiz;
  btnReset.addEventListener('click', () => {
    const res = resetarAtributos(personagem);
    estado.mensagem = res.mensagem;
    estado.erro = !res.sucesso;
    aoAtualizar();
  });

  const btnSugerido = document.createElement('button');
  btnSugerido.type = 'button';
  btnSugerido.className =
    personagem.pontosAtributoLivres > 0
      ? 'btn btn-tab active btn-highlight-pulse'
      : 'btn btn-tab active';
  btnSugerido.textContent =
    personagem.pontosAtributoLivres > 0
      ? `Distribuir sugerido (${personagem.pontosAtributoLivres})`
      : 'Distribuir sugerido';
  btnSugerido.disabled = personagem.pontosAtributoLivres <= 0;
  btnSugerido.addEventListener('click', () => {
    const classeRef =
      (personagem.classe === 'aprendiz' ||
        personagem.classe === 'aprendiz-celeste') &&
      personagem.caminhoClassePretendido
        ? personagem.caminhoClassePretendido
        : personagem.classe;
    const attrs =
      CATALOGO_CLASSES[classeRef]?.atributosClasse ?? [
        'forca',
        'vitalidade',
      ];
    let idx = 0;
    let gastos = 0;
    while (idx < 200) {
      const a = attrs[idx % attrs.length];
      const res = aumentarAtributo(personagem, a);
      if (!res.sucesso) {
        const outro = attrs[(idx + 1) % attrs.length];
        if (!aumentarAtributo(personagem, outro).sucesso) break;
      }
      gastos += 1;
      idx += 1;
    }
    estado.mensagem =
      gastos > 0
        ? `Distribuição sugerida aplicada (${gastos} incremento(s)).`
        : 'Pontos insuficientes para o próximo incremento sugerido.';
    estado.erro = gastos === 0;
    aoAtualizar();
  });

  const feedback = document.createElement('span');
  feedback.className = estado.erro ? 'feedback error' : 'feedback';
  feedback.textContent = estado.mensagem;

  actionsRow.append(btnSugerido, btnReset, feedback);
  attrPanel.appendChild(actionsRow);
  grid.appendChild(attrPanel);

  // Right: Derived Stats + 3 Distribution Slots
  const rightCol = document.createElement('div');
  rightCol.className = 'stack-col';

  const statsPanel = document.createElement('section');
  statsPanel.className = 'panel';
  statsPanel.innerHTML = `<div class="panel-header"><h2>Estatísticas de Combate</h2></div>`;

  const statsGrid = document.createElement('div');
  statsGrid.className = 'stats-grid';
  for (const item of ROTULOS_ESTATISTICAS) {
    const div = document.createElement('div');
    div.className = 'stat-item';
    div.innerHTML = `<span>${item.nome}</span><strong>${stats[item.chave]}${
      item.sufixo ?? ''
    }</strong>`;
    statsGrid.appendChild(div);
  }
  statsPanel.appendChild(statsGrid);
  rightCol.appendChild(statsPanel);

  const slotsPanel = document.createElement('section');
  slotsPanel.className = 'panel';
  slotsPanel.innerHTML = `
    <div class="panel-header">
      <h2>Slots de Distribuição (${isVip ? '4 — Bônus VIP' : '3 + 1 VIP'})</h2>
    </div>
  `;

  const slotsList = document.createElement('div');
  slotsList.className = 'slots-list';

  const slotsLista = [...personagem.slotsDistribuicao];
  if (!slotsLista.some((s) => s.id === 4)) {
    slotsLista.push({ id: 4, atributos: null, salvoEm: null });
  }

  for (const slot of slotsLista) {
    const bloqueadoVip = slot.id === 4 && !isVip;
    const row = document.createElement('div');
    row.className = 'slot-row';

    const meta = document.createElement('div');
    meta.className = 'slot-meta';
    const resumo = bloqueadoVip
      ? 'Exclusivo VIP'
      : slot.atributos
        ? `FOR ${slot.atributos.forca} · AGI ${slot.atributos.agilidade} · VIT ${slot.atributos.vitalidade} · INT ${slot.atributos.inteligencia} · DES ${slot.atributos.destreza} · SOR ${slot.atributos.sorte}`
        : 'Vazio';
    meta.innerHTML = `<strong>Slot ${slot.id}${slot.id === 4 ? ' [VIP]' : ''}${
      slot.salvoEm ? ` (${slot.salvoEm})` : ''
    }</strong><span>${resumo}</span>`;

    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnSalvar = document.createElement('button');
    btnSalvar.type = 'button';
    btnSalvar.className = 'btn';
    btnSalvar.textContent = 'Salvar';
    btnSalvar.disabled = bloqueadoVip;
    btnSalvar.addEventListener('click', () => {
      const res = salvarSlotDistribuicao(personagem, slot.id, isVip);
      estado.mensagem = res.mensagem;
      estado.erro = !res.sucesso;
      aoAtualizar();
    });

    const btnAplicar = document.createElement('button');
    btnAplicar.type = 'button';
    btnAplicar.className = 'btn';
    btnAplicar.textContent = 'Aplicar';
    btnAplicar.disabled = bloqueadoVip || !slot.atributos;
    btnAplicar.addEventListener('click', () => {
      const res = aplicarSlotDistribuicao(personagem, slot.id, isVip);
      estado.mensagem = res.mensagem;
      estado.erro = !res.sucesso;
      aoAtualizar();
    });

    btns.append(btnSalvar, btnAplicar);
    row.append(meta, btns);
    slotsList.appendChild(row);
  }

  slotsPanel.appendChild(slotsList);
  rightCol.appendChild(slotsPanel);
  grid.appendChild(rightCol);

  container.appendChild(grid);
}
