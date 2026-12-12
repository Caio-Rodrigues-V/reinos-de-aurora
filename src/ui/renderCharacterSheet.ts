import {
  aumentarAtributo,
  aplicarSlotDistribuicao,
  resetarAtributos,
  salvarSlotDistribuicao,
  simularIncrementoAtributo,
} from '../game/character';
import {
  DEFINICOES_ATRIBUTOS,
  DEFINICOES_CLASSES,
  VALOR_MAXIMO_ATRIBUTO,
} from '../game/data/attributes';
import { calcularEstatisticas } from '../game/formulas';
import type {
  AtributoId,
  EstatisticasDerivadas,
  Personagem,
} from '../game/types';

interface EstadoUi {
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

export function montarFichaPersonagem(
  container: HTMLElement,
  personagem: Personagem
): void {
  const estado: EstadoUi = {
    atributoFocado: 'forca',
    mensagem: 'Passe o mouse ou toque em "?" para ver o impacto de +1 ponto.',
    erro: false,
  };

  function render(): void {
    const stats = calcularEstatisticas(personagem);
    const classe = DEFINICOES_CLASSES[personagem.classe];
    const hpPct = Math.min(100, Math.round((personagem.hp / stats.hpMaximo) * 100));
    const spPct = Math.min(100, Math.round((personagem.sp / stats.spMaximo) * 100));
    const xpBasePct =
      personagem.xpBaseProximo > 0
        ? Math.min(100, Math.round((personagem.xpBase / personagem.xpBaseProximo) * 100))
        : 100;
    const xpClassePct =
      personagem.xpClasseProximo > 0
        ? Math.min(100, Math.round((personagem.xpClasse / personagem.xpClasseProximo) * 100))
        : 100;

    container.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'aurora-shell';

    // Topbar
    const topbar = document.createElement('header');
    topbar.className = 'topbar';

    const title = document.createElement('h1');
    title.textContent = 'Reinos de Aurora';
    topbar.appendChild(title);

    const summary = document.createElement('div');
    summary.className = 'char-summary';

    const nameInput = document.createElement('input');
    nameInput.className = 'name-input';
    nameInput.type = 'text';
    nameInput.maxLength = 20;
    nameInput.value = personagem.nome;
    nameInput.setAttribute('aria-label', 'Nome do personagem');
    nameInput.addEventListener('change', () => {
      personagem.nome = nameInput.value.trim() || 'Viajante';
      render();
    });
    summary.appendChild(nameInput);

    const badgeClasse = document.createElement('span');
    badgeClasse.className = 'badge';
    badgeClasse.innerHTML = `Classe: <strong>${classe.nome}</strong>`;
    summary.appendChild(badgeClasse);

    const badgeNivel = document.createElement('span');
    badgeNivel.className = 'badge';
    badgeNivel.innerHTML = `Base <strong>Nv. ${personagem.nivelBase}</strong> · Classe <strong>Nv. ${personagem.nivelClasse}</strong>`;
    summary.appendChild(badgeNivel);

    const badgeSkill = document.createElement('span');
    badgeSkill.className = 'badge';
    badgeSkill.innerHTML = `Pts Habilidade: <strong>${personagem.pontosHabilidadeLivres}</strong>`;
    summary.appendChild(badgeSkill);

    topbar.appendChild(summary);
    shell.appendChild(topbar);

    // Vitals
    const vitals = document.createElement('section');
    vitals.className = 'vitals-grid';
    vitals.innerHTML = `
      <div class="vital-card">
        <div class="vital-head"><span>HP</span><strong>${personagem.hp} / ${stats.hpMaximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>SP</span><strong>${personagem.sp} / ${stats.spMaximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-sp" style="width:${spPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>XP Base (Nv. ${personagem.nivelBase}/99)</span><strong>${personagem.xpBase} / ${personagem.xpBaseProximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-xp" style="width:${xpBasePct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>XP Classe (Nv. ${personagem.nivelClasse}/${classe.nivelClasseMaximo})</span><strong>${personagem.xpClasse} / ${personagem.xpClasseProximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-job" style="width:${xpClassePct}%"></div></div>
      </div>
    `;
    shell.appendChild(vitals);

    // Main 2-column sheet
    const grid = document.createElement('main');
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
      valEl.textContent = String(valor);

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
        render();
      });

      row.append(info, valEl, costEl, btnPlus);
      attrList.appendChild(row);
    }

    attrPanel.appendChild(attrList);

    // Dedicated tooltip/preview box (never overlaps anything on desktop or mobile)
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

    // Reset + Feedback
    const actionsRow = document.createElement('div');
    actionsRow.className = 'actions-row';

    const btnReset = document.createElement('button');
    btnReset.type = 'button';
    btnReset.className = 'btn';
    btnReset.textContent =
      personagem.classe === 'aprendiz'
        ? 'Resetar atributos (Grátis)'
        : 'Reset pago (Aprendiz é grátis)';
    btnReset.disabled = personagem.classe !== 'aprendiz';
    btnReset.addEventListener('click', () => {
      const res = resetarAtributos(personagem);
      estado.mensagem = res.mensagem;
      estado.erro = !res.sucesso;
      render();
    });

    const feedback = document.createElement('span');
    feedback.className = estado.erro ? 'feedback error' : 'feedback';
    feedback.textContent = estado.mensagem;

    actionsRow.append(btnReset, feedback);
    attrPanel.appendChild(actionsRow);

    grid.appendChild(attrPanel);

    // Right: Derived Stats + 3 Distribution Slots
    const rightCol = document.createElement('div');
    rightCol.style.display = 'flex';
    rightCol.style.flexDirection = 'column';
    rightCol.style.gap = '16px';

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

    // 3 Slots
    const slotsPanel = document.createElement('section');
    slotsPanel.className = 'panel';
    slotsPanel.innerHTML = `
      <div class="panel-header">
        <h2>Slots de Distribuição (3)</h2>
      </div>
    `;

    const slotsList = document.createElement('div');
    slotsList.className = 'slots-list';

    for (const slot of personagem.slotsDistribuicao) {
      const row = document.createElement('div');
      row.className = 'slot-row';

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      const resumo = slot.atributos
        ? `FOR ${slot.atributos.forca} · AGI ${slot.atributos.agilidade} · VIT ${slot.atributos.vitalidade} · INT ${slot.atributos.inteligencia} · DES ${slot.atributos.destreza} · SOR ${slot.atributos.sorte}`
        : 'Vazio';
      meta.innerHTML = `<strong>Slot ${slot.id}${
        slot.salvoEm ? ` (${slot.salvoEm})` : ''
      }</strong><span>${resumo}</span>`;

      const btns = document.createElement('div');
      btns.className = 'slot-buttons';

      const btnSalvar = document.createElement('button');
      btnSalvar.type = 'button';
      btnSalvar.className = 'btn';
      btnSalvar.textContent = 'Salvar';
      btnSalvar.addEventListener('click', () => {
        const res = salvarSlotDistribuicao(personagem, slot.id);
        estado.mensagem = res.mensagem;
        estado.erro = !res.sucesso;
        render();
      });

      const btnAplicar = document.createElement('button');
      btnAplicar.type = 'button';
      btnAplicar.className = 'btn';
      btnAplicar.textContent = 'Aplicar';
      btnAplicar.disabled = !slot.atributos;
      btnAplicar.addEventListener('click', () => {
        const res = aplicarSlotDistribuicao(personagem, slot.id);
        estado.mensagem = res.mensagem;
        estado.erro = !res.sucesso;
        render();
      });

      btns.append(btnSalvar, btnAplicar);
      row.append(meta, btns);
      slotsList.appendChild(row);
    }

    slotsPanel.appendChild(slotsList);
    rightCol.appendChild(slotsPanel);
    grid.appendChild(rightCol);

    shell.appendChild(grid);
    container.appendChild(shell);
  }

  render();
}
