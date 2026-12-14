import {
  MARCOS_BAU_DIARIO,
  garantirMissoesDoDia,
  pontosAtividadeDiaria,
  pontosAtividadeSemanal,
  resgatarBauDiario,
  resgatarBauSemanal,
  type EstadoMissoesDoDia,
} from '../game/dailyTasks';
import {
  garantirQuadroDoDia,
  entregarContrato,
  progressoContrato,
  type EstadoQuadroContratos,
} from '../game/contracts';
import type { Personagem } from '../game/types';

export function renderizarMissoesDoDia(
  container: HTMLElement,
  personagem: Personagem,
  estadoDia: EstadoMissoesDoDia,
  contratos: EstadoQuadroContratos,
  isVip: boolean,
  aoAtualizar: () => void,
  aoToast?: (msg: string) => void
): void {
  garantirMissoesDoDia(estadoDia);
  garantirQuadroDoDia(personagem, contratos, isVip);

  const panel = document.createElement('section');
  panel.className = 'panel';

  const ptsD = pontosAtividadeDiaria(estadoDia);
  const ptsS = pontosAtividadeSemanal(estadoDia);

  panel.innerHTML = `
    <div class="panel-header">
      <h2>Missões do Dia</h2>
      <span class="points-pill">Atividade: ${ptsD}/100</span>
    </div>
  `;

  // Barra de atividade diária com baús 20/40/60/80/100
  const barBox = document.createElement('div');
  barBox.className = 'slot-row';
  barBox.style.flexDirection = 'column';
  barBox.style.alignItems = 'stretch';
  barBox.innerHTML = `
    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
      <strong>Baús Diários (reset 00:00 BRT)</strong>
      <span>${ptsD} / 100 pts</span>
    </div>
    <div class="bar-track" style="height:10px;margin-bottom:8px">
      <div class="bar-fill bar-xp" style="width:${Math.min(100, ptsD)}%"></div>
    </div>
  `;
  const bausRow = document.createElement('div');
  bausRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
  for (const m of MARCOS_BAU_DIARIO) {
    const aberto = estadoDia.bausDiariosResgatados.includes(m);
    const pronto = ptsD >= m && !aberto;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = pronto ? 'btn btn-tab active' : 'btn';
    b.disabled = !pronto;
    b.textContent = aberto ? `✓ ${m}` : pronto ? `🎁 Abrir ${m}` : `🔒 ${m}`;
    b.addEventListener('click', () => {
      const r = resgatarBauDiario(personagem, estadoDia, m);
      aoToast?.(r.mensagem);
      aoAtualizar();
    });
    bausRow.appendChild(b);
  }
  barBox.appendChild(bausRow);
  panel.appendChild(barBox);

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';
  grid.style.marginTop = '10px';

  // Diárias
  const colD = document.createElement('div');
  colD.className = 'slots-list';
  colD.innerHTML = '<h3>Diárias (5 tarefas · +20 pts cada)</h3>';
  for (const t of estadoDia.diarias) {
    const r = document.createElement('div');
    r.className = 'slot-row';
    r.innerHTML = `
      <div class="slot-meta">
        <strong>${t.concluida ? '✓ ' : ''}${t.titulo}</strong>
        <span>Progresso: ${t.progresso}/${t.meta} (+${t.pontos} pts)</span>
      </div>
    `;
    colD.appendChild(r);
  }

  // Semanais + Quadro de Caça
  const colS = document.createElement('div');
  colS.className = 'slots-list';
  colS.innerHTML = `<h3>Semanais (reset segunda · ${ptsS}/100 pts)</h3>`;
  for (const t of estadoDia.semanais) {
    const r = document.createElement('div');
    r.className = 'slot-row';
    r.innerHTML = `
      <div class="slot-meta">
        <strong>${t.concluida ? '✓ ' : ''}${t.titulo}</strong>
        <span>Progresso: ${t.progresso}/${t.meta} (+${t.pontos} pts)</span>
      </div>
    `;
    colS.appendChild(r);
  }
  const btnSemanal = document.createElement('button');
  btnSemanal.type = 'button';
  btnSemanal.className =
    ptsS >= 100 && !estadoDia.bauSemanalResgatado ? 'btn btn-tab active' : 'btn';
  btnSemanal.disabled = ptsS < 100 || estadoDia.bauSemanalResgatado;
  btnSemanal.textContent = estadoDia.bauSemanalResgatado
    ? 'Baú Semanal Resgatado ✓'
    : 'Resgatar Baú Semanal (5.000 Coroas + 15 Selos + 2 Min. Brilhante)';
  btnSemanal.addEventListener('click', () => {
    const r = resgatarBauSemanal(personagem, estadoDia);
    aoToast?.(r.mensagem);
    aoAtualizar();
  });
  colS.appendChild(btnSemanal);

  const cTitle = document.createElement('h3');
  cTitle.style.marginTop = '12px';
  cTitle.textContent = 'Quadro de Caça (Contratos)';
  colS.appendChild(cTitle);
  for (const c of contratos.contratos) {
    const atual = progressoContrato(personagem, c);
    const concluido = atual >= c.quantidadeNecessaria;
    const r = document.createElement('div');
    r.className = 'slot-row';
    r.innerHTML = `
      <div class="slot-meta">
        <strong>${c.tipo === 'abate' ? `Abater ${c.monstroNome}` : `Entregar ${c.itemNome}`}</strong>
        <span>${atual}/${c.quantidadeNecessaria} · +${c.recompensaCoroas} Coroas · +${c.recompensaSelos} Selo</span>
      </div>
    `;
    const bEnt = document.createElement('button');
    bEnt.type = 'button';
    bEnt.className = 'btn';
    bEnt.disabled = c.entregue || !concluido;
    bEnt.textContent = c.entregue ? 'Entregue' : 'Entregar';
    bEnt.addEventListener('click', () => {
      const res = entregarContrato(personagem, contratos, c.id);
      if (res.sucesso) {
        for (const tit of res.sucesso ? [] : []) void tit;
      }
      aoToast?.(res.mensagem);
      aoAtualizar();
    });
    r.appendChild(bEnt);
    colS.appendChild(r);
  }

  grid.append(colD, colS);
  panel.appendChild(grid);
  container.appendChild(panel);
}
