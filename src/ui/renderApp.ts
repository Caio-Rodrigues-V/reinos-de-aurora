import {
  DURACAO_TICK_MS,
  TICKS_RECUPERACAO_MORTE,
  alternarCaca,
  calcularRiscoMapa,
  processarTickCombate,
  selecionarMapa,
  type EstadoCaca,
} from '../game/combat';
import { DEFINICOES_CLASSES } from '../game/data/attributes';
import { MAPAS, buscarMapaPorId } from '../game/data/maps';
import { calcularEstatisticas } from '../game/formulas';
import type { Personagem } from '../game/types';
import {
  renderizarConteudoFicha,
  type EstadoFichaUi,
} from './renderCharacterSheet';

type AbaAtiva = 'caca' | 'ficha';

export function montarAplicacao(
  container: HTMLElement,
  personagem: Personagem,
  estadoCaca: EstadoCaca
): void {
  let abaAtiva: AbaAtiva = 'caca';
  const estadoFicha: EstadoFichaUi = {
    atributoFocado: 'forca',
    mensagem: 'Passe o mouse ou toque em "?" para ver o impacto de +1 ponto.',
    erro: false,
  };

  function render(): void {
    const elementoFocado = document.activeElement;
    const editandoNome =
      elementoFocado instanceof HTMLInputElement &&
      elementoFocado.id === 'input-nome-personagem';
    const selecaoInicio = editandoNome ? elementoFocado.selectionStart : null;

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
    nameInput.id = 'input-nome-personagem';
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

    const badgeCoroas = document.createElement('span');
    badgeCoroas.className = 'badge';
    badgeCoroas.innerHTML = `Coroas: <strong>${personagem.coroas}</strong>`;
    summary.appendChild(badgeCoroas);

    const navTabs = document.createElement('nav');
    navTabs.className = 'nav-tabs';

    const btnTabCaca = document.createElement('button');
    btnTabCaca.type = 'button';
    btnTabCaca.className = abaAtiva === 'caca' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabCaca.textContent = 'Caça';
    btnTabCaca.addEventListener('click', () => {
      abaAtiva = 'caca';
      render();
    });

    const btnTabFicha = document.createElement('button');
    btnTabFicha.type = 'button';
    btnTabFicha.className = abaAtiva === 'ficha' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabFicha.textContent = `Ficha (${personagem.pontosAtributoLivres} pts)`;
    btnTabFicha.addEventListener('click', () => {
      abaAtiva = 'ficha';
      render();
    });

    navTabs.append(btnTabCaca, btnTabFicha);
    summary.appendChild(navTabs);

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

    // Tab content
    const contentHost = document.createElement('main');
    if (abaAtiva === 'ficha') {
      renderizarConteudoFicha(contentHost, personagem, estadoFicha, render);
    } else {
      renderizarTelaCaca(contentHost);
    }
    shell.appendChild(contentHost);
    container.appendChild(shell);

    if (editandoNome) {
      const novoInput = document.getElementById(
        'input-nome-personagem'
      ) as HTMLInputElement | null;
      if (novoInput) {
        novoInput.focus();
        if (selecaoInicio !== null) {
          novoInput.setSelectionRange(selecaoInicio, selecaoInicio);
        }
      }
    }
  }

  function renderizarTelaCaca(host: HTMLElement): void {
    const mapaAtual = buscarMapaPorId(estadoCaca.mapaAtualId);
    const grid = document.createElement('div');
    grid.className = 'sheet-grid';

    // Left: Combat & Hunt Controls
    const huntPanel = document.createElement('section');
    huntPanel.className = 'panel';

    const statusTexto =
      estadoCaca.ticksRecuperacaoRestantes > 0
        ? `Recuperando na cidade (${Math.ceil(
            (estadoCaca.ticksRecuperacaoRestantes * DURACAO_TICK_MS) / 1000
          )}s)`
        : estadoCaca.cacando
          ? `Caçando em ${mapaAtual.nome}`
          : 'Descansando na cidade';

    const progressoElite = estadoCaca.monstrosComunsMortos % 100;

    huntPanel.innerHTML = `
      <div class="panel-header">
        <h2>${statusTexto}</h2>
        <span class="points-pill">Elite: ${progressoElite}/100</span>
      </div>
    `;

    // Active monster box
    const monsterBox = document.createElement('div');
    monsterBox.className = 'monster-box';

    if (estadoCaca.ticksRecuperacaoRestantes > 0) {
      const pctRec = Math.round(
        ((TICKS_RECUPERACAO_MORTE - estadoCaca.ticksRecuperacaoRestantes) /
          TICKS_RECUPERACAO_MORTE) *
          100
      );
      monsterBox.innerHTML = `
        <div class="monster-head">
          <strong>Recuperando forças na cidade...</strong>
          <span>${pctRec}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill bar-job" style="width:${pctRec}%"></div></div>
      `;
    } else if (estadoCaca.monstroAtual) {
      const m = estadoCaca.monstroAtual;
      const mPct = Math.max(0, Math.round((m.hpAtual / m.hpMaximo) * 100));
      monsterBox.innerHTML = `
        <div class="monster-head">
          <strong>${m.isElite ? '<span class="elite-tag">ELITE</span> ' : ''}${m.definicao.nome} (Nv. ${m.definicao.nivel})</strong>
          <span>${m.hpAtual} / ${m.hpMaximo} HP</span>
        </div>
        <div class="bar-track"><div class="bar-fill bar-hp" style="width:${mPct}%"></div></div>
      `;
    } else {
      monsterBox.innerHTML = `
        <div class="monster-head">
          <strong>Nenhum monstro em combate</strong>
          <span>Total de abates: ${estadoCaca.totalAbates}</span>
        </div>
      `;
    }
    huntPanel.appendChild(monsterBox);

    // Big toggle button
    const btnHunt = document.createElement('button');
    btnHunt.type = 'button';
    btnHunt.className = estadoCaca.cacando
      ? 'btn btn-hunt active'
      : 'btn btn-hunt';
    btnHunt.disabled = estadoCaca.ticksRecuperacaoRestantes > 0;
    btnHunt.textContent = estadoCaca.cacando
      ? 'Desligar Caça Automática'
      : 'Ligar Caça Automática';
    btnHunt.addEventListener('click', () => {
      alternarCaca(personagem, estadoCaca);
      render();
    });
    huntPanel.appendChild(btnHunt);

    // Drops summary
    const drops = Object.values(estadoCaca.itensColetados);
    if (drops.length > 0) {
      const dropsBox = document.createElement('div');
      dropsBox.className = 'drops-box';
      dropsBox.innerHTML = `<div class="drops-title">Itens coletados (${drops.length})</div>`;
      const chips = document.createElement('div');
      chips.className = 'tooltip-deltas';
      for (const item of drops) {
        const chip = document.createElement('span');
        chip.className = 'delta-chip';
        chip.textContent = `${item.nome} x${item.quantidade}`;
        chips.appendChild(chip);
      }
      dropsBox.appendChild(chips);
      huntPanel.appendChild(dropsBox);
    }

    // Short combat log
    const logBox = document.createElement('div');
    logBox.className = 'combat-log';
    for (const linha of estadoCaca.logCombate.slice(0, 10)) {
      const p = document.createElement('div');
      p.className = 'log-line';
      p.textContent = linha;
      logBox.appendChild(p);
    }
    huntPanel.appendChild(logBox);
    grid.appendChild(huntPanel);

    // Right: 4 Maps with risk badges
    const mapsPanel = document.createElement('section');
    mapsPanel.className = 'panel';
    mapsPanel.innerHTML = `
      <div class="panel-header">
        <h2>Mapas de Caça</h2>
      </div>
    `;

    const mapsList = document.createElement('div');
    mapsList.className = 'maps-list';

    for (const mapa of MAPAS) {
      const desbloqueado = personagem.nivelBase >= mapa.nivelMinimo;
      const selecionado = mapa.id === estadoCaca.mapaAtualId;
      const risco = calcularRiscoMapa(personagem, mapa);
      const classeRisco =
        risco === 'Seguro'
          ? 'risk-safe'
          : risco === 'Cuidado'
            ? 'risk-warn'
            : 'risk-danger';

      const card = document.createElement('div');
      card.className = selecionado ? 'map-card selected' : 'map-card';

      const monstrosResumo = mapa.monstros
        .map((m) => `${m.nome} (Nv.${m.nivel})`)
        .join(' · ');

      const head = document.createElement('div');
      head.className = 'map-head';
      head.innerHTML = `
        <div>
          <strong>${mapa.nome}</strong>
          <span class="map-req">Nv. ${mapa.nivelMinimo}+</span>
        </div>
        <span class="risk-badge ${classeRisco}">${risco}</span>
      `;

      const desc = document.createElement('p');
      desc.className = 'map-desc';
      desc.textContent = `${mapa.descricao} Monstros: ${monstrosResumo}.`;

      const btnSelect = document.createElement('button');
      btnSelect.type = 'button';
      btnSelect.className = 'btn';
      btnSelect.disabled = !desbloqueado || selecionado;
      btnSelect.textContent = !desbloqueado
        ? `Bloqueado (Nv. ${mapa.nivelMinimo})`
        : selecionado
          ? 'Selecionado'
          : 'Ir para este mapa';
      btnSelect.addEventListener('click', () => {
        selecionarMapa(personagem, estadoCaca, mapa.id);
        render();
      });

      card.append(head, desc, btnSelect);
      mapsList.appendChild(card);
    }

    mapsPanel.appendChild(mapsList);
    grid.appendChild(mapsPanel);
    host.appendChild(grid);
  }

  render();

  window.setInterval(() => {
    processarTickCombate(personagem, estadoCaca);
    render();
  }, DURACAO_TICK_MS);
}
