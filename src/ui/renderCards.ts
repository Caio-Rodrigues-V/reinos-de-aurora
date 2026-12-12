import {
  calcularBonusAlbum,
  encaixarCartaNoEquipamento,
} from '../game/cards';
import { CATALOGO_CARTAS } from '../game/data/cards';
import { ROTULOS_RARIDADE } from '../game/data/items';
import type { ItemNaMochila, Personagem } from '../game/types';

export interface EstadoCartasUi {
  cartaSelecionadaId: string;
  equipamentoUid: number | null;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoCartasUi(): EstadoCartasUi {
  return {
    cartaSelecionadaId: '',
    equipamentoUid: null,
    mensagem: 'Cartas caem de monstros (0,01% a 0,05%) e ficam permanentes no slot.',
    erro: false,
  };
}

export function renderizarCartas(
  container: HTMLElement,
  personagem: Personagem,
  ui: EstadoCartasUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Álbum de Cartas
  const albumPanel = document.createElement('section');
  albumPanel.className = 'panel';

  const descobertas = CATALOGO_CARTAS.filter(
    (c) => (personagem.albumCartas[c.id] ?? 0) > 0
  ).length;

  albumPanel.innerHTML = `
    <div class="panel-header">
      <h2>Álbum de Cartas</h2>
      <span class="points-pill">${descobertas} / ${CATALOGO_CARTAS.length} encontradas</span>
    </div>
  `;

  const bonusAlbum = calcularBonusAlbum(personagem);
  const albumBonusBox = document.createElement('div');
  albumBonusBox.className = 'tooltip-box';
  albumBonusBox.innerHTML = `
    <div class="tooltip-title">Conjuntos por Mapa (bônus permanentes)</div>
    <div class="tooltip-deltas">
      ${bonusAlbum.mapas
        .map(
          (m) =>
            `<span class="delta-chip" style="${
              m.completo ? 'border-color:#5fae4f;color:#8fdc5a' : ''
            }">${m.mapaNome}: ${m.encontradas}/${m.total} (${m.descricao})</span>`
        )
        .join('')}
    </div>
  `;
  albumPanel.appendChild(albumBonusBox);

  const albumList = document.createElement('div');
  albumList.className = 'slots-list';

  for (const carta of CATALOGO_CARTAS) {
    const totalEncontradas = personagem.albumCartas[carta.id] ?? 0;
    const livres = personagem.cartasLivres[carta.id] ?? 0;
    const encontrada = totalEncontradas > 0;

    const row = document.createElement('div');
    row.className = encontrada ? 'map-card selected' : 'map-card';
    const semCarta = personagem.abatesSemCarta?.[carta.monstroId] ?? 0;
    const multAcum = Math.min(8, 2 ** Math.floor(semCarta / 2500));
    const progPity = Math.min(100, Math.round(((semCarta % 2500) / 2500) * 100));
    const barraSorteHtml = !encontrada
      ? `
        <div class="map-desc" style="margin-top:4px">Sorte acumulada: <strong>${multAcum}x</strong> (${semCarta} abates sem carta)</div>
        <div class="bar-track" style="height:6px;margin-top:2px"><div class="bar-fill bar-xp" style="width:${multAcum >= 8 ? 100 : progPity}%"></div></div>
      `
      : '';
    row.innerHTML = `
      <div class="map-head">
        <strong>${encontrada ? carta.nome : `??? (${carta.monstroNome})`}</strong>
        <span class="risk-badge ${encontrada ? 'risk-safe' : 'risk-warn'}">${
          encontrada ? `${livres} livre(s) · ${totalEncontradas}x` : `${carta.chanceDropPercent}%`
        }</span>
      </div>
      <p class="map-desc">Slot: ${carta.slotPermitido} · ${carta.efeitoDescricao}</p>
      ${barraSorteHtml}
    `;
    albumList.appendChild(row);
  }

  albumPanel.appendChild(albumList);
  grid.appendChild(albumPanel);

  // Direita: Encaixar Carta em Equipamento
  const socketPanel = document.createElement('section');
  socketPanel.className = 'panel';
  socketPanel.innerHTML = `
    <div class="panel-header">
      <h2>Encaixar Carta</h2>
    </div>
    <div class="tooltip-box">
      <div class="tooltip-title">Regra permanente</div>
      <div>Escolha uma carta livre e um equipamento com slot disponível. Depois de encaixada, a carta não pode ser removida.</div>
    </div>
  `;

  const cartasDisponiveis = CATALOGO_CARTAS.filter(
    (c) => (personagem.cartasLivres[c.id] ?? 0) > 0
  );

  const equipamentosComSlot: Array<{ item: ItemNaMochila; origem: string }> = [];
  for (const eq of Object.values(personagem.equipamentos)) {
    if (eq && eq.cartasEncaixadas.length < eq.slotsCarta) {
      equipamentosComSlot.push({ item: eq, origem: 'Equipado' });
    }
  }
  for (const bag of personagem.mochila) {
    if (
      bag.categoria === 'equipamento' &&
      bag.cartasEncaixadas.length < bag.slotsCarta
    ) {
      equipamentosComSlot.push({ item: bag, origem: 'Mochila' });
    }
  }

  if (cartasDisponiveis.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent =
      'Você ainda não possui cartas livres na mochila para encaixar.';
    socketPanel.appendChild(empty);
  } else if (equipamentosComSlot.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent =
      'Nenhum equipamento com slot de carta livre disponível.';
    socketPanel.appendChild(empty);
  } else {
    if (!cartasDisponiveis.some((c) => c.id === ui.cartaSelecionadaId)) {
      ui.cartaSelecionadaId = cartasDisponiveis[0].id;
    }
    if (
      !equipamentosComSlot.some((e) => e.item.uid === ui.equipamentoUid)
    ) {
      ui.equipamentoUid = equipamentosComSlot[0].item.uid;
    }

    const selCarta = document.createElement('select');
    selCarta.className = 'name-input';
    selCarta.style.width = '100%';
    for (const c of cartasDisponiveis) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.nome} (${personagem.cartasLivres[c.id]}x · ${c.slotPermitido})`;
      opt.selected = c.id === ui.cartaSelecionadaId;
      selCarta.appendChild(opt);
    }
    selCarta.addEventListener('change', () => {
      ui.cartaSelecionadaId = selCarta.value;
      aoAtualizar();
    });

    const selEquip = document.createElement('select');
    selEquip.className = 'name-input';
    selEquip.style.width = '100%';
    for (const e of equipamentosComSlot) {
      const opt = document.createElement('option');
      opt.value = String(e.item.uid);
      opt.textContent = `[${e.origem}] ${e.item.nome} (${ROTULOS_RARIDADE[e.item.raridade]} · ${e.item.cartasEncaixadas.length}/${e.item.slotsCarta} cartas)`;
      opt.selected = e.item.uid === ui.equipamentoUid;
      selEquip.appendChild(opt);
    }
    selEquip.addEventListener('change', () => {
      ui.equipamentoUid = Number(selEquip.value);
      aoAtualizar();
    });

    const btnEncaixar = document.createElement('button');
    btnEncaixar.type = 'button';
    btnEncaixar.className = 'btn btn-tab active';
    btnEncaixar.textContent = 'Encaixar Carta Permanentemente';
    btnEncaixar.addEventListener('click', () => {
      if (!ui.cartaSelecionadaId || ui.equipamentoUid === null) return;
      const res = encaixarCartaNoEquipamento(
        personagem,
        ui.cartaSelecionadaId,
        ui.equipamentoUid
      );
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });

    socketPanel.append(selCarta, selEquip, btnEncaixar);
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  socketPanel.appendChild(feedback);

  grid.appendChild(socketPanel);
  container.appendChild(grid);
}
