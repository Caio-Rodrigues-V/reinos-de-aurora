import {
  gerarTabelaBalanceamento,
  simularTodasClasses,
  simularUmaHoraCaca,
  type RelatorioJornada,
  type ResultadoSimulacao1Hora,
} from '../game/balance';
import type { ConfiguracaoBot } from '../game/bot';
import { ganharXpBase, ganharXpClasse } from '../game/character';
import type { EstadoCaca } from '../game/combat';
import { MAPAS } from '../game/data/maps';
import {
  exportarColisaoMapaJson,
  obterCelulasBloqueadasMapa,
} from '../game/data/colisoes';
import type { Personagem } from '../game/types';
import { desenharMiniaturaMapaNinja } from './art/ninjaArt';

export interface EstadoDebugUi {
  velocidade10x: boolean;
  editorColisaoAtivo: boolean;
  ultimoResultado1h: ResultadoSimulacao1Hora | null;
  relatoriosJornada?: RelatorioJornada[] | null;
  mensagem: string;
}

export function criarEstadoDebugUi(): EstadoDebugUi {
  return {
    velocidade10x: false,
    editorColisaoAtivo: false,
    ultimoResultado1h: null,
    mensagem: 'Modo Debug ativo (?debug na URL).',
  };
}

export function renderizarPainelDebug(
  container: HTMLElement,
  personagem: Personagem,
  estadoCaca: EstadoCaca,
  configBot: ConfiguracaoBot,
  ui: EstadoDebugUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.style.borderColor = '#f5b942';

  panel.innerHTML = `
    <div class="panel-header">
      <h2>Modo Debug e Balanceamento (?debug)</h2>
      <span class="points-pill">Velocidade: ${ui.velocidade10x ? '10x' : '1x'}</span>
    </div>
  `;

  const btnsRow = document.createElement('div');
  btnsRow.className = 'actions-row';

  const criarBotao = (texto: string, ativo: boolean, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ativo ? 'btn btn-tab active' : 'btn';
    b.textContent = texto;
    b.addEventListener('click', onClick);
    return b;
  };

  btnsRow.append(
    criarBotao('+1 Nv. Base', false, () => {
      ganharXpBase(personagem, personagem.xpBaseProximo);
      ui.mensagem = `Nível Base agora é ${personagem.nivelBase}.`;
      aoAtualizar();
    }),
    criarBotao('+10 Nv. Base', false, () => {
      for (let i = 0; i < 10; i += 1) {
        ganharXpBase(personagem, personagem.xpBaseProximo);
      }
      ui.mensagem = `Nível Base agora é ${personagem.nivelBase}.`;
      aoAtualizar();
    }),
    criarBotao('+1 Nv. Classe', false, () => {
      ganharXpClasse(personagem, personagem.xpClasseProximo);
      ui.mensagem = `Nível de Classe agora é ${personagem.nivelClasse}.`;
      aoAtualizar();
    }),
    criarBotao('+10 Nv. Classe', false, () => {
      for (let i = 0; i < 10; i += 1) {
        ganharXpClasse(personagem, personagem.xpClasseProximo);
      }
      ui.mensagem = `Nível de Classe agora é ${personagem.nivelClasse}.`;
      aoAtualizar();
    }),
    criarBotao('+5.000 Coroas', false, () => {
      personagem.coroas += 5000;
      ui.mensagem = '+5.000 Coroas adicionadas.';
      aoAtualizar();
    }),
    criarBotao(
      ui.velocidade10x ? 'Desativar 10x' : 'Acelerar Tempo 10x',
      ui.velocidade10x,
      () => {
        ui.velocidade10x = !ui.velocidade10x;
        ui.mensagem = ui.velocidade10x
          ? 'Tempo acelerado em 10x.'
          : 'Velocidade normal (1x) restaurada.';
        aoAtualizar();
      }
    ),
    criarBotao('Simular 1 hora de caça', true, () => {
      ui.ultimoResultado1h = simularUmaHoraCaca(
        personagem,
        estadoCaca,
        configBot
      );
      ui.mensagem = 'Simulação de 1 hora (14.400 ticks) concluída.';
      aoAtualizar();
    }),
    criarBotao('Simular Jornada 1–99 (6 classes)', false, () => {
      ui.relatoriosJornada = simularTodasClasses({ maxHoras: 60 });
      ui.mensagem = 'Simulação de jornada 1–99 concluída para as 6 classes.';
      aoAtualizar();
    })
  );

  panel.appendChild(btnsRow);

  if (ui.ultimoResultado1h) {
    const r = ui.ultimoResultado1h;
    const resBox = document.createElement('div');
    resBox.className = 'tooltip-box';
    resBox.innerHTML = `
      <div class="tooltip-title">Resultado da Simulação de 1 Hora</div>
      <div class="tooltip-deltas">
        <span class="delta-chip">Abates: ${r.abates}</span>
        <span class="delta-chip">+${r.niveisBaseGanhos} Nv. Base</span>
        <span class="delta-chip">+${r.niveisClasseGanhos} Nv. Classe</span>
        <span class="delta-chip">+${r.coroasGanhas} Coroas</span>
        <span class="delta-chip">Mortes: ${r.mortes}</span>
      </div>
    `;
    panel.appendChild(resBox);
  }

  // Tabela de tempo estimado
  const colisaoRow = document.createElement('div');
  colisaoRow.className = 'actions-row';
  colisaoRow.style.marginTop = '8px';
  const mapaColisaoId = estadoCaca.emCidade ? 'cidade-aurora' : estadoCaca.mapaAtualId;
  const qtdBloq = obterCelulasBloqueadasMapa(mapaColisaoId).length;
  colisaoRow.append(
    criarBotao(
      ui.editorColisaoAtivo
        ? `Editar colisão: ON (${qtdBloq} blq)`
        : `Editar colisão: OFF (${qtdBloq} blq)`,
      ui.editorColisaoAtivo,
      () => {
        ui.editorColisaoAtivo = !ui.editorColisaoAtivo;
        ui.mensagem = ui.editorColisaoAtivo
          ? `Editor de colisão ativo em ${mapaColisaoId}. Clique ou arraste no mapa para marcar/desmarcar.`
          : 'Editor de colisão desativado.';
        aoAtualizar();
      }
    ),
    criarBotao('Exportar JSON', false, () => {
      const json = exportarColisaoMapaJson(mapaColisaoId);
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(json).catch(() => {});
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${mapaColisaoId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      ui.mensagem = `Colisão de ${mapaColisaoId} exportada (${qtdBloq} células bloqueadas).`;
      aoAtualizar();
    })
  );
  panel.appendChild(colisaoRow);

  const tabela = gerarTabelaBalanceamento();
  const tableWrap = document.createElement('div');
  tableWrap.className = 'debug-table-wrap';
  tableWrap.innerHTML = `
    <table class="debug-table">
      <thead>
        <tr>
          <th>Marco</th>
          <th>XP Total</th>
          <th>Mapa Ref.</th>
          <th>XP/h Est.</th>
          <th>Tempo Est.</th>
        </tr>
      </thead>
      <tbody>
        ${tabela
          .map(
            (l) => `
          <tr>
            <td>${l.marco}</td>
            <td>${l.xpNecessariaTotal.toLocaleString('pt-BR')}</td>
            <td>${l.mapaReferencia}</td>
            <td>${l.xpHoraEstimada.toLocaleString('pt-BR')}</td>
            <td><strong>${l.tempoEstimadoHoras} h</strong></td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
  panel.appendChild(tableWrap);

  if (ui.relatoriosJornada && ui.relatoriosJornada.length > 0) {
    const jWrap = document.createElement('div');
    jWrap.className = 'debug-table-wrap';
    jWrap.style.marginTop = '12px';
    jWrap.innerHTML = `
      <h3 style="margin-bottom:6px">Comparativo Jornada 1–99 (6 classes)</h3>
      <table class="debug-table">
        <thead>
          <tr>
            <th>Classe</th>
            <th>Nv. Final</th>
            <th>Horas</th>
            <th>Mortes</th>
            <th>Coroas</th>
            <th>Raros</th>
            <th>Cartas</th>
          </tr>
        </thead>
        <tbody>
          ${ui.relatoriosJornada
            .map(
              (r) => `
            <tr>
              <td><strong>${r.classeNome}</strong></td>
              <td>${r.nivelFinal}</td>
              <td><strong>${r.horasTotal} h</strong></td>
              <td>${r.mortesTotal}</td>
              <td>${r.coroasTotal.toLocaleString('pt-BR')}</td>
              <td>${r.dropsRarosTotal}</td>
              <td>${r.cartasTotal}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
    panel.appendChild(jWrap);
  }

  const msg = document.createElement('div');
  msg.className = 'feedback';
  msg.textContent = ui.mensagem;
  panel.appendChild(msg);

  // Galeria de miniaturas de todos os mapas para conferência visual
  const galeriaTitulo = document.createElement('h3');
  galeriaTitulo.textContent = 'Conferência visual dos mapas';
  galeriaTitulo.style.marginTop = '12px';
  panel.appendChild(galeriaTitulo);

  const galeria = document.createElement('div');
  galeria.style.display = 'grid';
  galeria.style.gridTemplateColumns = 'repeat(auto-fill, minmax(150px, 1fr))';
  galeria.style.gap = '8px';
  for (const mapa of MAPAS) {
    const card = document.createElement('div');
    card.className = 'map-card';
    card.style.padding = '6px';
    const cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 90;
    cv.style.width = '100%';
    cv.style.imageRendering = 'pixelated';
    desenharMiniaturaMapaNinja(cv, mapa);
    const lbl = document.createElement('div');
    lbl.style.fontSize = '12px';
    lbl.style.marginTop = '4px';
    lbl.innerHTML = `<strong>${mapa.nome}</strong> (Nv.${mapa.nivelMinimo})`;
    card.append(cv, lbl);
    galeria.appendChild(card);
  }
  panel.appendChild(galeria);

  container.appendChild(panel);
}
