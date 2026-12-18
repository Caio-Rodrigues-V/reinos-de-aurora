import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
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

interface FichaDomRefs {
  atualizar: (p: Personagem) => void;
}

export function renderizarConteudoFicha(
  container: HTMLElement,
  personagem: Personagem,
  estado: EstadoFichaUi,
  aoAtualizar: () => void,
  isVip = false,
  aoExecutarAcao?: (acao: AcaoJogo) => Pick<RespostaAcaoServidor, 'sucesso' | 'mensagem'>
): void {
  const existente = container.querySelector('[data-ficha-root="1"]') as
    | (HTMLElement & { __fichaRefs?: FichaDomRefs })
    | null;
  if (existente?.__fichaRefs) {
    existente.__fichaRefs.atualizar(personagem);
    return;
  }

  let personagemAtual = personagem;
  const stats = calcularEstatisticas(personagemAtual);
  container.innerHTML = '';

  const root = document.createElement('div');
  root.setAttribute('data-ficha-root', '1');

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
      id: personagemAtual.classe,
      visualAprendizId: personagemAtual.visualAprendizId,
      x: 10.5,
      y: 16,
      direcao: 0,
      anim: 'parado',
      tempoSeg: performance.now() / 1000,
    });
  }
  const heroInfo = document.createElement('div');
  heroInfo.className = 'sheet-hero-info';
  const clDef = CATALOGO_CLASSES[personagemAtual.classe];
  const eqItems = Object.values(personagemAtual.equipamentos ?? {})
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
      : '<span style="font-size:12px;color:var(--text-muted)">Sem equipamentos equipados</span>';

  const heroTitleRow = document.createElement('div');
  heroTitleRow.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  const heroNameEl = document.createElement('strong');
  heroNameEl.style.cssText = 'font-family:var(--font-title);font-size:16px;color:var(--gold)';
  heroNameEl.textContent = personagemAtual.nome;
  const heroLevelPill = document.createElement('span');
  heroLevelPill.className = 'points-pill';
  heroLevelPill.textContent = `${clDef?.nome ?? personagemAtual.classe} · Nv.${personagemAtual.nivelBase} (Cl.${personagemAtual.nivelClasse})`;
  heroTitleRow.append(heroNameEl, heroLevelPill);

  const heroEqWrap = document.createElement('div');
  heroEqWrap.className = 'tooltip-deltas';
  heroEqWrap.style.marginTop = '4px';
  heroEqWrap.innerHTML = eqHtml;
  heroInfo.append(heroTitleRow, heroEqWrap);
  heroCard.append(canvasHero, heroInfo);
  root.appendChild(heroCard);

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Left: Attributes + inline non-overlapping tooltip box
  const attrPanel = document.createElement('section');
  attrPanel.className = 'panel';

  const attrHeader = document.createElement('div');
  attrHeader.className = 'panel-header';
  const h2Attr = document.createElement('h2');
  h2Attr.textContent = 'Atributos';
  const pontosLivresPill = document.createElement('span');
  pontosLivresPill.className = 'points-pill';
  pontosLivresPill.textContent = `Pontos livres: ${personagemAtual.pontosAtributoLivres}`;
  attrHeader.append(h2Attr, pontosLivresPill);
  attrPanel.appendChild(attrHeader);

  const attrList = document.createElement('div');
  attrList.className = 'attr-list';

  const attrRefs = new Map<
    AtributoId,
    {
      valNumEl: HTMLSpanElement;
      classBonusEl: HTMLSpanElement;
      costEl: HTMLSpanElement;
      btnPlus: HTMLButtonElement;
      barFill: HTMLDivElement;
    }
  >();

  for (const def of DEFINICOES_ATRIBUTOS) {
    const valor = personagemAtual.atributos[def.id];
    const simItem = simularIncrementoAtributo(personagemAtual, def.id);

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
    tag.setAttribute('data-icone', `icone_${def.sigla.toLowerCase()}`);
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
    const bClasse = bonusAtributoClasse(personagemAtual)[def.id];
    const valNumEl = document.createElement('span');
    valNumEl.textContent = String(valor);
    const classBonusEl = document.createElement('span');
    classBonusEl.style.cssText = 'color:#8fdc5a;font-size:0.78rem;margin-left:4px';
    classBonusEl.textContent = bClasse > 0 ? `+${bClasse} (classe)` : '';
    valEl.append(valNumEl, classBonusEl);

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
      const res = aoExecutarAcao
        ? aoExecutarAcao({ tipo: 'distribuir_atributo', atributo: def.id })
        : aumentarAtributo(personagemAtual, def.id);
      estado.atributoFocado = def.id;
      estado.mensagem = res.mensagem;
      estado.erro = !res.sucesso;
      atualizarValoresEmLugar(personagemAtual);
      aoAtualizar();
    });

    row.append(info, valEl, costEl, btnPlus);

    const barWrap = document.createElement('div');
    barWrap.className = 'bar-track';
    barWrap.style.cssText = 'grid-column:1 / -1;height:5px;margin-top:3px';
    const pctAttr = Math.min(100, Math.round(((valor + bClasse) / VALOR_MAXIMO_ATRIBUTO) * 100));
    const barFill = document.createElement('div');
    barFill.className = 'bar-fill bar-xp';
    barFill.style.width = `${pctAttr}%`;
    barWrap.appendChild(barFill);
    row.appendChild(barWrap);

    attrRefs.set(def.id, { valNumEl, classBonusEl, costEl, btnPlus, barFill });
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
    const s = simularIncrementoAtributo(personagemAtual, def.id);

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
    personagemAtual.classe === 'aprendiz' ||
    personagemAtual.classe === 'aprendiz-celeste';

  const btnReset = document.createElement('button');
  btnReset.type = 'button';
  btnReset.className = 'btn';
  btnReset.textContent = ehAprendiz
    ? 'Resetar atributos (Grátis)'
    : 'Reset pago (Aprendiz é grátis)';
  btnReset.disabled = !ehAprendiz;
  btnReset.addEventListener('click', () => {
    const res = aoExecutarAcao
      ? aoExecutarAcao({ tipo: 'resetar_atributos' })
      : resetarAtributos(personagemAtual);
    estado.mensagem = res.mensagem;
    estado.erro = !res.sucesso;
    atualizarValoresEmLugar(personagemAtual);
    aoAtualizar();
  });

  const btnSugerido = document.createElement('button');
  btnSugerido.type = 'button';
  btnSugerido.className =
    personagemAtual.pontosAtributoLivres > 0
      ? 'btn btn-tab active btn-highlight-pulse'
      : 'btn btn-tab active';
  btnSugerido.textContent =
    personagemAtual.pontosAtributoLivres > 0
      ? `Distribuir sugerido (${personagemAtual.pontosAtributoLivres})`
      : 'Distribuir sugerido';
  btnSugerido.disabled = personagemAtual.pontosAtributoLivres <= 0;
  btnSugerido.addEventListener('click', () => {
    let res: { sucesso: boolean; mensagem: string };
    if (aoExecutarAcao) {
      res = aoExecutarAcao({ tipo: 'distribuir_sugerido_atributos' });
    } else {
      const classeRef =
        (personagemAtual.classe === 'aprendiz' ||
          personagemAtual.classe === 'aprendiz-celeste') &&
        personagemAtual.caminhoClassePretendido
          ? personagemAtual.caminhoClassePretendido
          : personagemAtual.classe;
      const attrs =
        CATALOGO_CLASSES[classeRef]?.atributosClasse ?? [
          'forca',
          'vitalidade',
        ];
      let idx = 0;
      let gastos = 0;
      while (idx < 200) {
        const a = attrs[idx % attrs.length];
        const rInc = aumentarAtributo(personagemAtual, a);
        if (!rInc.sucesso) {
          const outro = attrs[(idx + 1) % attrs.length];
          if (!aumentarAtributo(personagemAtual, outro).sucesso) break;
        }
        gastos += 1;
        idx += 1;
      }
      res = {
        sucesso: gastos > 0,
        mensagem:
          gastos > 0
            ? `Distribuição sugerida aplicada (${gastos} incremento(s)).`
            : 'Pontos insuficientes para o próximo incremento sugerido.',
      };
    }
    estado.mensagem = res.mensagem;
    estado.erro = !res.sucesso;
    atualizarValoresEmLugar(personagemAtual);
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
  const statsRefs = new Map<keyof EstatisticasDerivadas, HTMLElement>();
  for (const item of ROTULOS_ESTATISTICAS) {
    const div = document.createElement('div');
    div.className = 'stat-item';
    const labelSpan = document.createElement('span');
    labelSpan.textContent = item.nome;
    const valStrong = document.createElement('strong');
    valStrong.textContent = `${stats[item.chave]}${item.sufixo ?? ''}`;
    statsRefs.set(item.chave, valStrong);
    div.append(labelSpan, valStrong);
    statsGrid.appendChild(div);
  }
  statsPanel.appendChild(statsGrid);
  rightCol.appendChild(statsPanel);

  function atualizarValoresEmLugar(p: Personagem): void {
    personagemAtual = p;
    const cl = CATALOGO_CLASSES[p.classe];
    heroLevelPill.textContent = `${cl?.nome ?? p.classe} · Nv.${p.nivelBase} (Cl.${p.nivelClasse})`;
    pontosLivresPill.textContent = `Pontos livres: ${p.pontosAtributoLivres}`;

    const bClasseAll = bonusAtributoClasse(p);
    for (const def of DEFINICOES_ATRIBUTOS) {
      const ref = attrRefs.get(def.id);
      if (!ref) continue;
      const valor = p.atributos[def.id];
      const bClasse = bClasseAll[def.id];
      const sim = simularIncrementoAtributo(p, def.id);
      ref.valNumEl.textContent = String(valor);
      ref.classBonusEl.textContent = bClasse > 0 ? `+${bClasse} (classe)` : '';
      ref.costEl.textContent =
        valor >= VALOR_MAXIMO_ATRIBUTO ? 'Máx (99)' : `Custo: ${sim.custo}`;
      ref.btnPlus.disabled = !sim.podeAumentar;
      const pctAttr = Math.min(
        100,
        Math.round(((valor + bClasse) / VALOR_MAXIMO_ATRIBUTO) * 100)
      );
      ref.barFill.style.width = `${pctAttr}%`;
    }

    const novosStats = calcularEstatisticas(p);
    for (const item of ROTULOS_ESTATISTICAS) {
      const el = statsRefs.get(item.chave);
      if (el) {
        el.textContent = `${novosStats[item.chave]}${item.sufixo ?? ''}`;
      }
    }

    const ehApr = p.classe === 'aprendiz' || p.classe === 'aprendiz-celeste';
    btnReset.disabled = !ehApr;
    btnReset.textContent = ehApr
      ? 'Resetar atributos (Grátis)'
      : 'Reset pago (Aprendiz é grátis)';
    btnSugerido.disabled = p.pontosAtributoLivres <= 0;
    btnSugerido.className =
      p.pontosAtributoLivres > 0
        ? 'btn btn-tab active btn-highlight-pulse'
        : 'btn btn-tab active';
    btnSugerido.textContent =
      p.pontosAtributoLivres > 0
        ? `Distribuir sugerido (${p.pontosAtributoLivres})`
        : 'Distribuir sugerido';
    feedback.className = estado.erro ? 'feedback error' : 'feedback';
    feedback.textContent = estado.mensagem;
    renderTooltipOnly();
  }

  (root as HTMLElement & { __fichaRefs?: FichaDomRefs }).__fichaRefs = {
    atualizar: atualizarValoresEmLugar,
  };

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

  root.appendChild(grid);
  container.appendChild(root);
}
