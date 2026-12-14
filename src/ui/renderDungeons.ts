import { MASMORRAS } from '../game/data/dungeons';
import {
  comprarChaveMasmorraComSelos,
  garantirDiaMasmorras,
  limiteEntradasGratisMasmorra,
  tentarIniciarMasmorra,
} from '../game/dungeons';
import type { EstadoMasmorras } from '../game/data/dungeons';
import { contarItemPorId } from '../game/inventory';
import {
  RAIDE_COLOSSO_ECLIPSE,
  garantirSemanaRaide,
  type EstadoRaideSemanal,
} from '../game/raids';
import {
  CONFIG_DIFICULDADE,
  obterModificadoresPesadeloSemana,
  pesadeloLiberado,
  type DificuldadeEndgame,
} from '../game/endgame';
import type { Personagem } from '../game/types';

let dificuldadeSelecionada: DificuldadeEndgame = 'normal';

export function renderizarMasmorras(
  container: HTMLElement,
  personagem: Personagem,
  estadoMasmorras: EstadoMasmorras,
  isVip: boolean,
  membrosGrupo: number,
  mensagem: string,
  erro: boolean,
  aoAtualizar: (msg?: string, err?: boolean) => void,
  aoEntrarMasmorra: (masmorraId: string, membros: number, dif?: DificuldadeEndgame) => void,
  raideSemanal?: EstadoRaideSemanal,
  aoEntrarRaide?: (membros: number, dif?: DificuldadeEndgame) => void
): void {
  container.innerHTML = '';
  garantirDiaMasmorras(estadoMasmorras);

  const limite = limiteEntradasGratisMasmorra(isVip);
  const restantes = Math.max(0, limite - estadoMasmorras.entradasGratisUsadas);

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Masmorras de Farm (3 Salas · 15 min)</h2>
      <span class="points-pill">Grátis hoje: ${restantes}/${limite} · Selos: ${personagem.selosCaca ?? 0}</span>
    </div>
    <p class="bot-hint" style="margin-bottom:8px">
      Grupo de até 4 membros (+60% HP dos monstros por membro; cada um rola seu próprio baú S/A/B/C).
    </p>
  `;

  const difRow = document.createElement('div');
  difRow.className = 'nav-tabs';
  difRow.style.marginBottom = '8px';
  for (const d of ['normal', 'dificil', 'pesadelo'] as DificuldadeEndgame[]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = dificuldadeSelecionada === d ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = CONFIG_DIFICULDADE[d].nome;
    b.addEventListener('click', () => {
      dificuldadeSelecionada = d;
      aoAtualizar();
    });
    difRow.appendChild(b);
  }
  panel.appendChild(difRow);

  if (dificuldadeSelecionada === 'pesadelo') {
    const mods = obterModificadoresPesadeloSemana();
    const modBox = document.createElement('div');
    modBox.className = 'tooltip-box';
    modBox.style.marginBottom = '8px';
    modBox.style.borderColor = '#ff384c';
    modBox.innerHTML = `<div class="tooltip-title" style="color:#ff6b6b">Modificadores Pesadelo da Semana (libera após nota A no Difícil)</div>${mods
      .map((m) => `<div style="font-size:11px">• <strong>${m.nome}:</strong> ${m.descricao}</div>`)
      .join('')}`;
    panel.appendChild(modBox);
  }

  if (mensagem) {
    const fb = document.createElement('div');
    fb.className = erro ? 'feedback error' : 'feedback ok';
    fb.textContent = mensagem;
    panel.appendChild(fb);
  }

  const list = document.createElement('div');
  list.className = 'slot-list';

  for (const d of MASMORRAS) {
    const chaves = contarItemPorId(personagem, d.chaveItemId);
    const rec = estadoMasmorras.recordes[d.id];
    const desbloqueada = personagem.nivelBase >= d.nivelMinimo;

    const row = document.createElement('div');
    row.className = 'slot-row';
    row.innerHTML = `
      <div class="slot-meta">
        <strong>${d.nome} (Nv. ${d.nivelMinimo}+)</strong>
        <span>Chaves: ${chaves} · Melhor nota: ${
          rec ? `${rec.melhorNota} (${rec.melhorTempoSeg}s)` : '—'
        }</span>
      </div>
    `;
    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnChave = document.createElement('button');
    btnChave.type = 'button';
    btnChave.className = 'btn';
    btnChave.textContent = `Chave (${d.custoSelosChave} Selos)`;
    btnChave.disabled = (personagem.selosCaca ?? 0) < d.custoSelosChave;
    btnChave.addEventListener('click', () => {
      const r = comprarChaveMasmorraComSelos(personagem, d.id);
      aoAtualizar(r.mensagem, !r.sucesso);
    });

    const btnEntrar = document.createElement('button');
    btnEntrar.type = 'button';
    btnEntrar.className = 'btn btn-tab active';
    btnEntrar.textContent = desbloqueada
      ? 'Entrar'
      : `Nv. ${d.nivelMinimo}`;
    btnEntrar.disabled = !desbloqueada || (restantes <= 0 && chaves <= 0);
    btnEntrar.addEventListener('click', () => {
      if (
        dificuldadeSelecionada === 'pesadelo' &&
        !pesadeloLiberado(estadoMasmorras, d.id)
      ) {
        aoAtualizar('Libere o Pesadelo conseguindo nota A ou S no Difícil.', true);
        return;
      }
      const r = tentarIniciarMasmorra(
        personagem,
        estadoMasmorras,
        d.id,
        isVip,
        Math.min(4, Math.max(1, membrosGrupo))
      );
      if (!r.sucesso) {
        aoAtualizar(r.mensagem, true);
        return;
      }
      aoEntrarMasmorra(d.id, Math.min(4, Math.max(1, membrosGrupo)), dificuldadeSelecionada);
    });

    btns.append(btnChave, btnEntrar);
    row.appendChild(btns);
    list.appendChild(row);
  }

  panel.appendChild(list);

  if (raideSemanal) {
    garantirSemanaRaide(raideSemanal);
    const raidHeader = document.createElement('div');
    raidHeader.className = 'panel-header';
    raidHeader.style.marginTop = '12px';
    raidHeader.innerHTML = `<h2>Raide Semanal (Reset Seg 00:00)</h2><span class="points-pill">${
      raideSemanal.bauSemanalResgatado ? 'Baú semanal: Resgatado ✓' : 'Baú semanal: Disponível!'
    }</span>`;
    panel.appendChild(raidHeader);

    const raidBox = document.createElement('div');
    raidBox.className = 'slot-row';
    raidBox.innerHTML = `
      <div class="slot-meta">
        <strong>${RAIDE_COLOSSO_ECLIPSE.nome} (Nv. ${RAIDE_COLOSSO_ECLIPSE.nivelMinimo}+)</strong>
        <span>3 Fases · Grupo 1–6 (solo muito difícil) · Set Épico do Eclipse</span>
      </div>
    `;
    const btnRaid = document.createElement('button');
    btnRaid.type = 'button';
    btnRaid.className = 'btn btn-tab active';
    btnRaid.textContent =
      personagem.nivelBase >= RAIDE_COLOSSO_ECLIPSE.nivelMinimo
        ? 'Entrar na Raide'
        : `Nv. ${RAIDE_COLOSSO_ECLIPSE.nivelMinimo}`;
    btnRaid.disabled = personagem.nivelBase < RAIDE_COLOSSO_ECLIPSE.nivelMinimo;
    btnRaid.addEventListener('click', () => {
      aoEntrarRaide?.(Math.min(6, Math.max(1, membrosGrupo)));
    });
    raidBox.appendChild(btnRaid);
    panel.appendChild(raidBox);

    if (raideSemanal.rankingSemanal.length > 0) {
      const rankR = document.createElement('div');
      rankR.className = 'tooltip-box';
      rankR.style.marginTop = '6px';
      rankR.innerHTML = `
        <div class="tooltip-title">Ranking da Semana</div>
        ${raideSemanal.rankingSemanal
          .slice(0, 5)
          .map(
            (r, i) =>
              `<div style="font-size:11px">#${i + 1} ${r.nome} (${r.membros} jog.) — ${r.tempoSeg}s</div>`
          )
          .join('')}
      `;
      panel.appendChild(rankR);
    }
  }

  container.appendChild(panel);
}
