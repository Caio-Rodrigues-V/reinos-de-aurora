import {
  calcularBonusAlbum,
  encaixarCartaNoEquipamento,
} from '../game/cards';
import { obterArteMonstro } from '../game/data/arte';
import { obterUrlSpriteMonstro } from './art/monstros';
import { CATALOGO_CARTAS, type DefinicaoCarta } from '../game/data/cards';
import {
  COMBOS_DE_CARTAS,
  combosAtivosNoEquipamento,
  fundirCartaBrilhante,
} from '../game/data/comboCartas';
import { ROTULOS_RARIDADE } from '../game/data/items';
import { MAPAS } from '../game/data/maps';
import { chanceRealDropJogador } from '../game/drops';
import type { ItemNaMochila, Personagem } from '../game/types';

export interface EstadoCartasUi {
  cartaSelecionadaId: string;
  equipamentoUid: number | null;
  cartasVistas?: Record<string, boolean>;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoCartasUi(): EstadoCartasUi {
  return {
    cartaSelecionadaId: '',
    equipamentoUid: null,
    cartasVistas: {},
    mensagem: 'Cartas caem de monstros e podem ser encaixadas arrastando para o equipamento.',
    erro: false,
  };
}

const COR_MAPA_CARTA: Record<string, string> = {
  'campos-de-aurora': '#5fae4f',
  'bosque-nebuloso': '#3d8a6c',
  'ruinas-de-solis': '#c99b42',
  'desfiladeiro-da-bruma': '#5b78e0',
  'pantano-de-cinza': '#678f48',
  'dunas-de-ambar': '#d98c2b',
  'cidadela-de-vidro': '#5fd3f5',
  'catacumbas-esquecidas': '#8a5fd1',
  'forja-vulcanica': '#e8505b',
  'pico-estelar': '#ffd75e',
};

export function renderizarCartas(
  container: HTMLElement,
  personagem: Personagem,
  ui: EstadoCartasUi,
  aoAtualizar: () => void,
  isVip = false
): void {
  container.innerHTML = '';
  if (!ui.cartasVistas) ui.cartasVistas = {};

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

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
  const cartasPorId = new Map<string, DefinicaoCarta>(
    CATALOGO_CARTAS.map((c) => [c.id, c])
  );

  for (const mapa of MAPAS) {
    const infoMapa = bonusAlbum.mapas.find((m) => m.mapaId === mapa.id);
    const monstrosDoMapa = [...mapa.monstros, mapa.chefe];
    const cartasDoMapa = monstrosDoMapa
      .map((m) => CATALOGO_CARTAS.find((c) => c.monstroId === m.id))
      .filter((c): c is DefinicaoCarta => Boolean(c));

    if (cartasDoMapa.length === 0) continue;

    const encMapa = cartasDoMapa.filter(
      (c) => (personagem.albumCartas[c.id] ?? 0) > 0
    ).length;
    const pctMapa = Math.round((encMapa / cartasDoMapa.length) * 100);
    const corMapa = COR_MAPA_CARTA[mapa.id] ?? '#6b6f8a';

    const sec = document.createElement('div');
    sec.className = 'tooltip-box';
    sec.style.marginBottom = '10px';
    sec.style.borderColor = infoMapa?.completo ? '#5fae4f' : corMapa;
    sec.innerHTML = `
      <div class="panel-header" style="margin-bottom:4px">
        <strong style="color:${corMapa}">${mapa.nome}</strong>
        <span style="font-size:12px;color:${
          infoMapa?.completo ? '#8fdc5a' : '#cbd5f0'
        }">${encMapa}/${cartasDoMapa.length} · Bônus: ${
          infoMapa?.descricao ?? '-'
        }</span>
      </div>
      <div class="bar-track" style="height:6px;margin-bottom:6px">
        <div class="bar-fill bar-xp" style="width:${pctMapa}%"></div>
      </div>
    `;

    const cardsGrid = document.createElement('div');
    cardsGrid.className = 'rpg-cards-grid';

    for (const carta of cartasDoMapa) {
      const total = personagem.albumCartas[carta.id] ?? 0;
      const livres = personagem.cartasLivres[carta.id] ?? 0;
      const encontrada = total > 0;
      const ehChefe = carta.monstroId.startsWith('chefe-');
      const ehNova = encontrada && !ui.cartasVistas[carta.id];
      if (encontrada) ui.cartasVistas[carta.id] = true;

      const monstroDef = monstrosDoMapa.find((m) => m.id === carta.monstroId);
      const nivelM = monstroDef?.nivel ?? 1;
      const chanceAtual = chanceRealDropJogador(
        carta.chanceDropPercent,
        nivelM,
        personagem,
        isVip
      );
      const arteM = obterArteMonstro(carta.monstroId);

      const cardEl = document.createElement('div');
      cardEl.className = `rpg-card${ehChefe ? ' rpg-card-boss' : ''}`;
      cardEl.style.borderColor =
        ui.cartaSelecionadaId === carta.id
          ? '#5fd3f5'
          : ehChefe
            ? '#ffd75e'
            : encontrada
              ? corMapa
              : '#2c3760';

      if (livres > 0) {
        cardEl.draggable = true;
        cardEl.style.cursor = 'grab';
        cardEl.addEventListener('dragstart', (ev) => {
          ev.dataTransfer?.setData('text/plain', `card:${carta.id}`);
        });
      }

      const semCarta = personagem.abatesSemCarta?.[carta.monstroId] ?? 0;
      const multAcum = Math.min(8, 2 ** Math.floor(semCarta / 2500));

      cardEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:11px">
          <strong style="color:${
            encontrada ? (ehChefe ? '#ffd75e' : '#fbf6ea') : '#7e8ba8'
          };overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${
            encontrada ? carta.nome : '???'
          }</strong>
          <span style="font-size:9px;padding:1px 4px;border-radius:3px;background:${
            ehChefe ? '#b8913a' : '#2c3760'
          };color:#fff">${ehChefe ? 'Chefe' : 'Comum'}</span>
        </div>
        <div class="rpg-card-art" style="background:${
          mapa.filtroCor ?? 'rgba(17,22,42,0.9)'
        }">
          <img src="${obterUrlSpriteMonstro(carta.monstroId)}" onerror="this.onerror=null;this.src='${arteM.faceset}'" alt="${
            encontrada ? carta.monstroNome : 'Desconhecida'
          }" width="52" height="52" class="${
            encontrada ? '' : 'rpg-card-silhouette'
          }" style="image-rendering:pixelated;object-fit:contain" />
          ${ehNova ? '<span class="rpg-card-badge-new">NOVA!</span>' : ''}
        </div>
        <div style="font-size:11px;color:#cbd5f0;line-height:1.25">
          <div>${carta.efeitoDescricao}</div>
          <div style="margin-top:3px;font-size:10px;color:#9aa6c8">
            Slot: ${carta.slotPermitido} · ${
              encontrada
                ? `<strong style="color:#8fdc5a">${livres} livre(s)</strong>`
                : `Chance: ${chanceAtual}% (${multAcum}x)`
            }
          </div>
        </div>
      `;

      if (livres > 0) {
        const btnSel = document.createElement('button');
        btnSel.type = 'button';
        btnSel.className =
          ui.cartaSelecionadaId === carta.id ? 'btn btn-tab active' : 'btn';
        btnSel.style.marginTop = '4px';
        btnSel.style.padding = '3px 6px';
        btnSel.style.fontSize = '11px';
        btnSel.textContent =
          ui.cartaSelecionadaId === carta.id ? 'Selecionada' : 'Selecionar';
        btnSel.addEventListener('click', () => {
          ui.cartaSelecionadaId = carta.id;
          aoAtualizar();
        });
        cardEl.appendChild(btnSel);
      }

      cardsGrid.appendChild(cardEl);
    }

    sec.appendChild(cardsGrid);
    albumPanel.appendChild(sec);
  }

  // Direita: Encaixar Carta em Equipamento
  const socketPanel = document.createElement('section');
  socketPanel.className = 'panel';
  socketPanel.innerHTML = `
    <div class="panel-header">
      <h2>Encaixar Carta</h2>
      <span class="points-pill">Arraste ou selecione</span>
    </div>
  `;

  const selDef = cartasPorId.get(ui.cartaSelecionadaId);
  if (selDef) {
    const infoSel = document.createElement('div');
    infoSel.className = 'tooltip-box';
    infoSel.innerHTML = `
      <div class="tooltip-title">${selDef.nome} (${
        personagem.cartasLivres[selDef.id] ?? 0
      } livre(s))</div>
      <div>Slot: <strong>${selDef.slotPermitido}</strong> · ${selDef.efeitoDescricao}</div>
    `;
    socketPanel.appendChild(infoSel);
  }

  const equipamentos: Array<{ item: ItemNaMochila; local: string }> = [];
  for (const eq of Object.values(personagem.equipamentos)) {
    if (eq && eq.slotsCarta > 0) equipamentos.push({ item: eq, local: 'Equipado' });
  }
  for (const bagItem of personagem.mochila) {
    if (bagItem.categoria === 'equipamento' && bagItem.slotsCarta > 0) {
      equipamentos.push({ item: bagItem, local: 'Mochila' });
    }
  }

  if (equipamentos.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent = 'Nenhum equipamento com slot de carta disponível.';
    socketPanel.appendChild(empty);
  } else {
    const eqList = document.createElement('div');
    eqList.className = 'slots-list';
    for (const entry of equipamentos) {
      const { item, local } = entry;
      const livresSlot = item.slotsCarta - (item.cartasEncaixadas?.length ?? 0);
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.addEventListener('dragover', (ev) => ev.preventDefault());
      row.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const raw = ev.dataTransfer?.getData('text/plain') ?? '';
        if (raw.startsWith('card:')) {
          const cid = raw.slice(5);
          const res = encaixarCartaNoEquipamento(personagem, cid, item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        }
      });

      const encTxt =
        item.cartasEncaixadas && item.cartasEncaixadas.length > 0
          ? item.cartasEncaixadas
              .map((id) => cartasPorId.get(id)?.nome ?? id)
              .join(', ')
          : 'Nenhuma';

      row.innerHTML = `
        <div class="slot-meta">
          <strong>[${local}] <span class="rarity-${item.raridade}">${item.nome}</span> (${ROTULOS_RARIDADE[item.raridade]})</strong>
          <span>Slots livres: ${livresSlot}/${item.slotsCarta} · Encaixadas: ${encTxt}</span>
        </div>
      `;

      const btnEncaixar = document.createElement('button');
      btnEncaixar.type = 'button';
      btnEncaixar.className = 'btn btn-tab active';
      btnEncaixar.textContent = 'Encaixar';
      btnEncaixar.disabled =
        !ui.cartaSelecionadaId ||
        livresSlot <= 0 ||
        (personagem.cartasLivres[ui.cartaSelecionadaId] ?? 0) <= 0;
      btnEncaixar.addEventListener('click', () => {
        const res = encaixarCartaNoEquipamento(
          personagem,
          ui.cartaSelecionadaId,
          item.uid
        );
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });

      row.appendChild(btnEncaixar);
      eqList.appendChild(row);
    }
    socketPanel.appendChild(eqList);
  }

  // E16: Fusão Brilhante e Combos de Cartas
  const ativosCombos = combosAtivosNoEquipamento(personagem);
  for (const c of ativosCombos) {
    if (!personagem.combosDescobertos) personagem.combosDescobertos = [];
    if (!personagem.combosDescobertos.includes(c.id)) {
      personagem.combosDescobertos.push(c.id);
    }
  }
  const selLivres = ui.cartaSelecionadaId
    ? (personagem.cartasLivres[ui.cartaSelecionadaId] ?? 0)
    : 0;
  const btnFundir = document.createElement('button');
  btnFundir.type = 'button';
  btnFundir.className = 'btn';
  btnFundir.style.marginTop = '8px';
  btnFundir.disabled = !ui.cartaSelecionadaId || selLivres < 3;
  btnFundir.textContent = `Fundir 3 → Brilhante (+50% efeito) [${selLivres}/3]`;
  btnFundir.addEventListener('click', () => {
    if (!ui.cartaSelecionadaId) return;
    const r = fundirCartaBrilhante(personagem, ui.cartaSelecionadaId);
    ui.mensagem = r.mensagem;
    ui.erro = !r.sucesso;
    aoAtualizar();
  });
  socketPanel.appendChild(btnFundir);

  const combosBox = document.createElement('div');
  combosBox.className = 'tooltip-box';
  combosBox.style.marginTop = '8px';
  const descCount = personagem.combosDescobertos?.length ?? 0;
  combosBox.innerHTML = `<div class="tooltip-title">Combos de Cartas (${descCount}/${COMBOS_DE_CARTAS.length} descobertos · ${ativosCombos.length} ativos)</div>${COMBOS_DE_CARTAS.slice(
    0,
    8
  )
    .map((c) => {
      const ativo = ativosCombos.some((a) => a.id === c.id);
      const desc = personagem.combosDescobertos?.includes(c.id) || ativo;
      return `<div style="font-size:11px;color:${ativo ? '#ffd75e' : '#9aa6c8'}">${
        desc ? `${c.nome}: ${c.efeitoDescricao}` : '??? (Combo não descoberto)'
      }</div>`;
    })
    .join('')}`;
  socketPanel.appendChild(combosBox);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  socketPanel.appendChild(feedback);

  grid.append(albumPanel, socketPanel);
  container.appendChild(grid);
}
