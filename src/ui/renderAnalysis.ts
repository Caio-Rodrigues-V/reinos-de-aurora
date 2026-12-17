import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import {
  calcularTaxaUltimos10Min,
  calcularTaxasSessao,
  type SessaoAnalise,
} from '../game/analytics';
import {
  acionarModoDormir,
  finalizarModoDormirSeAtivo,
  type ResumoModoDormir,
  type SaveJogo,
} from '../game/save';

export interface EstadoAnaliseUi {
  confirmarApagar: boolean;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoAnaliseUi(): EstadoAnaliseUi {
  return {
    confirmarApagar: false,
    mensagem: 'Save automático ativo a cada 10 segundos e ao fechar a aba.',
    erro: false,
  };
}

export function renderizarAnalise(
  container: HTMLElement,
  save: SaveJogo,
  ui: EstadoAnaliseUi,
  aoAtualizar: () => void,
  aoSalvarAgora: () => void,
  aoApagarSave: () => void,
  aoMostrarResumoDormir: (resumo: ResumoModoDormir) => void,
  aoExecutarAcao?: (acao: AcaoJogo) => RespostaAcaoServidor
): void {
  container.innerHTML = '';
  const agoraMs = Date.now();
  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Análise de caça (atual + 2 anteriores)
  const statsPanel = document.createElement('section');
  statsPanel.className = 'panel';
  statsPanel.innerHTML = `<div class="panel-header"><h2>Análise de Caça</h2></div>`;

  const list = document.createElement('div');
  list.className = 'maps-list';

  const sessoes: Array<{ titulo: string; sessao: SessaoAnalise | null }> = [
    { titulo: 'Sessão Atual', sessao: save.analise.sessaoAtual },
    {
      titulo: 'Sessão Anterior 1',
      sessao: save.analise.sessoesAnteriores[0] ?? null,
    },
    {
      titulo: 'Sessão Anterior 2',
      sessao: save.analise.sessoesAnteriores[1] ?? null,
    },
  ];

  for (const item of sessoes) {
    const card = document.createElement('div');
    card.className = 'map-card';

    if (!item.sessao) {
      card.innerHTML = `<strong>${item.titulo}</strong><p class="map-desc">Sem dados registrados.</p>`;
    } else {
      const taxas = calcularTaxasSessao(item.sessao, agoraMs);
      card.innerHTML = `
        <div class="map-head">
          <strong>${item.titulo} — ${item.sessao.mapaNome}</strong>
          <span class="map-req">${taxas.duracaoMinutos} min</span>
        </div>
        <div class="stats-grid">
          <div class="stat-item"><span>XP Base/h</span><strong>${taxas.xpBaseHora}</strong></div>
          <div class="stat-item"><span>XP Classe/h</span><strong>${taxas.xpClasseHora}</strong></div>
          <div class="stat-item"><span>Abates/h</span><strong>${taxas.abatesHora}</strong></div>
          <div class="stat-item"><span>Drops/h</span><strong>${taxas.dropsHora}</strong></div>
        </div>
      `;
    }
    list.appendChild(card);
  }
  statsPanel.appendChild(list);
  grid.appendChild(statsPanel);

  // Direita: Modo Dormir + Save / Apagar Save
  const rightCol = document.createElement('div');
  rightCol.className = 'stack-col';

  const sleepPanel = document.createElement('section');
  sleepPanel.className = 'panel';
  const limiteHoras = save.isVip ? 8 : 4;
  const taxa10Min = calcularTaxaUltimos10Min(save.analise, agoraMs);

  sleepPanel.innerHTML = `
    <div class="panel-header">
      <h2>Modo Dormir</h2>
      <span class="points-pill">Limite: ${limiteHoras}h ${
        save.isVip ? '(VIP)' : '(Padrão)'
      }</span>
    </div>
    <div class="tooltip-box">
      <div class="tooltip-title">Regra do descanso offline</div>
      <div>Rende 70% da XP/h medida nos últimos 10 minutos no mapa (somente XP, sem Coroas nem drops).</div>
      <div class="tooltip-deltas">
        <span class="delta-chip">Taxa 10m: ${taxa10Min.xpBaseHora} XP/h</span>
        <span class="delta-chip">Classe 10m: ${taxa10Min.xpClasseHora} XP/h</span>
      </div>
    </div>
  `;

  if (save.modoDormir?.ativo) {
    const btnAcordar = document.createElement('button');
    btnAcordar.type = 'button';
    btnAcordar.className = 'btn btn-tab active';
    btnAcordar.textContent = `Acordar de ${save.modoDormir.mapaNome}`;
    btnAcordar.addEventListener('click', () => {
      const resp = aoExecutarAcao ? aoExecutarAcao({ tipo: 'acordar' }) : null;
      const resumo = resp
        ? resp.resumoDormir ?? null
        : finalizarModoDormirSeAtivo(save, Date.now());
      aoSalvarAgora();
      if (resumo) {
        aoMostrarResumoDormir(resumo);
      }
      aoAtualizar();
    });
    sleepPanel.appendChild(btnAcordar);
  } else {
    const btnDormir = document.createElement('button');
    btnDormir.type = 'button';
    btnDormir.className = 'btn btn-tab active';
    btnDormir.textContent = 'Acionar Dormir neste mapa';
    btnDormir.disabled = save.estadoCaca.emCidade || !save.estadoCaca.cacando;
    btnDormir.addEventListener('click', () => {
      const res = aoExecutarAcao
        ? aoExecutarAcao({ tipo: 'dormir' })
        : acionarModoDormir(save, Date.now());
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) {
        aoSalvarAgora();
      }
      aoAtualizar();
    });
    sleepPanel.appendChild(btnDormir);
  }

  rightCol.appendChild(sleepPanel);

  // Save & Apagar Save
  const savePanel = document.createElement('section');
  savePanel.className = 'panel';
  const salvoHora = new Date(save.salvoEmMs).toLocaleTimeString('pt-BR');
  savePanel.innerHTML = `
    <div class="panel-header">
      <h2>Save Local (v${save.version})</h2>
      <span class="points-pill">Salvo às ${salvoHora}</span>
    </div>
  `;

  const saveBtns = document.createElement('div');
  saveBtns.className = 'actions-row';

  const btnSalvarAgora = document.createElement('button');
  btnSalvarAgora.type = 'button';
  btnSalvarAgora.className = 'btn';
  btnSalvarAgora.textContent = 'Salvar agora';
  btnSalvarAgora.addEventListener('click', () => {
    aoSalvarAgora();
    ui.mensagem = 'Progresso salvo no localStorage.';
    ui.erro = false;
    aoAtualizar();
  });
  saveBtns.appendChild(btnSalvarAgora);

  if (!ui.confirmarApagar) {
    const btnApagar = document.createElement('button');
    btnApagar.type = 'button';
    btnApagar.className = 'btn btn-hunt active';
    btnApagar.style.width = 'auto';
    btnApagar.style.padding = '6px 12px';
    btnApagar.style.fontSize = '0.85rem';
    btnApagar.textContent = 'Apagar save';
    btnApagar.addEventListener('click', () => {
      ui.confirmarApagar = true;
      aoAtualizar();
    });
    saveBtns.appendChild(btnApagar);
  } else {
    const confirmWrap = document.createElement('div');
    confirmWrap.className = 'slot-buttons';

    const btnConfirmar = document.createElement('button');
    btnConfirmar.type = 'button';
    btnConfirmar.className = 'btn btn-hunt active';
    btnConfirmar.style.width = 'auto';
    btnConfirmar.style.padding = '6px 12px';
    btnConfirmar.style.fontSize = '0.85rem';
    btnConfirmar.textContent = 'Confirmar apagar tudo';
    btnConfirmar.addEventListener('click', () => {
      ui.confirmarApagar = false;
      aoApagarSave();
    });

    const btnCancelar = document.createElement('button');
    btnCancelar.type = 'button';
    btnCancelar.className = 'btn';
    btnCancelar.textContent = 'Cancelar';
    btnCancelar.addEventListener('click', () => {
      ui.confirmarApagar = false;
      aoAtualizar();
    });

    confirmWrap.append(btnConfirmar, btnCancelar);
    saveBtns.appendChild(confirmWrap);
  }

  savePanel.appendChild(saveBtns);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  savePanel.appendChild(feedback);

  rightCol.appendChild(savePanel);
  grid.appendChild(rightCol);
  container.appendChild(grid);
}
