import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import { encaixarCartaNoEquipamento } from '../game/cards';
import { iconeItem } from '../game/data/itemIcones';
import {
  classeCssRefino,
  desenharBrilhoRefino,
  formatarNomeRefinado,
} from './art/refineGlow';
import {
  ROTULOS_SLOTS,
  buscarDefinicaoItem,
  obterVisualEquipamentoPersonagem,
  type CategoriaItem,
  type SlotEquipamento,
} from '../game/data/items';
import {
  alternarTravaItem,
  calcularPesoAtual,
  calcularPesoMaximo,
  depositarNoArmazem,
  desequiparSlot,
  equiparItem,
  filtrarEOrdenarItens,
  retirarDoArmazem,
  usarConsumivel,
  venderItemMochila,
  type OrdenacaoMochila,
} from '../game/inventory';
import type { ItemNaMochila, Personagem } from '../game/types';
import {
  CUSTO_REMOCAO_RUNA,
  desmontarItem,
  engastarRuna,
  removerRuna,
  slotRunaDoEquipamento,
} from '../game/runes';
import { buscarRunaPorId } from '../game/data/runas';
import { contarItemPorId } from '../game/inventory';
import { criarHtmlIconeItem, vincularTooltipItem } from './art/icons';
import { desenharAtorNinja } from './art/ninjaArt';

const ICONE_VAZIO_SLOT: Record<SlotEquipamento, string> = {
  cabeca: '/assets/ninja/Items/Equipment/Helmet/HelmetKnightIron.png',
  arma: '/assets/ninja/Items/Equipment/Weapon/Sword.png',
  escudo: '/assets/ninja/Items/Equipment/Weapon/Shield.png',
  armadura: '/assets/ninja/Items/Equipment/Armor/ArmorIron.png',
  capa: '/assets/ninja/Items/Equipment/Accessories/ScarfRed.png',
  botas: '/assets/ninja/Items/Equipment/Shoes/Boots.png',
  acessorio1: '/assets/ninja/Items/Equipment/Ring/RingJewelGold.png',
  acessorio2: '/assets/ninja/Items/Equipment/Ring/RingJewelGold.png',
};

function bordaRaridadeUrl(raridade: string): string {
  const base = `${import.meta.env.BASE_URL}assets/ui/`;
  if (raridade === 'incomum') return `${base}ui_borda_incomum.png`;
  if (raridade === 'raro') return `${base}ui_borda_raro.png`;
  if (raridade === 'epico') return `${base}ui_borda_epico.png`;
  if (raridade === 'lendario') return `${base}ui_borda_lendario.png`;
  return `${base}ui_borda_comum.png`;
}

export interface EstadoMochilaUi {
  categoria: 'todos' | CategoriaItem;
  busca: string;
  ordenarPor: OrdenacaoMochila;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoMochilaUi(): EstadoMochilaUi {
  return {
    categoria: 'todos',
    busca: '',
    ordenarPor: 'raridade',
    mensagem: 'Arraste para equipar ou clique com botão direito para opções.',
    erro: false,
  };
}

const POSICOES_BONECO: Array<{
  slot: SlotEquipamento;
  col: number;
  row: number;
  silhueta: string;
}> = [
  { slot: 'cabeca', col: 2, row: 1, silhueta: 'Elmo' },
  { slot: 'arma', col: 1, row: 2, silhueta: 'Arma' },
  { slot: 'escudo', col: 3, row: 2, silhueta: 'Escudo' },
  { slot: 'armadura', col: 1, row: 3, silhueta: 'Peito' },
  { slot: 'capa', col: 3, row: 3, silhueta: 'Capa' },
  { slot: 'acessorio1', col: 1, row: 4, silhueta: 'Anel 1' },
  { slot: 'botas', col: 2, row: 4, silhueta: 'Botas' },
  { slot: 'acessorio2', col: 3, row: 4, silhueta: 'Anel 2' },
];

let ctxMenuAtual: HTMLDivElement | null = null;
function fecharMenuContexto(): void {
  if (ctxMenuAtual) {
    ctxMenuAtual.remove();
    ctxMenuAtual = null;
  }
}

export function renderizarMochila(
  container: HTMLElement,
  personagem: Personagem,
  ui: EstadoMochilaUi,
  aoAtualizar: () => void,
  armazem: ItemNaMochila[] = [],
  isVip = false,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void,
  aoLerProjeto?: (uid: number) => { sucesso: boolean; mensagem: string },
  aoExecutarAcao?: (acao: AcaoJogo) => RespostaAcaoServidor
): void {
  container.innerHTML = '';
  fecharMenuContexto();

  const pesoAtual = calcularPesoAtual(personagem);
  const pesoMax = calcularPesoMaximo(personagem);
  const pesoPercent =
    pesoMax > 0 ? Math.min(100, Math.round((pesoAtual / pesoMax) * 100)) : 0;

  const abrirMenuItem = (
    x: number,
    y: number,
    item: ItemNaMochila
  ): void => {
    fecharMenuContexto();
    const menu = document.createElement('div');
    menu.className = 'inv-ctx-menu';
    menu.style.left = `${Math.min(window.innerWidth - 150, x)}px`;
    menu.style.top = `${Math.min(window.innerHeight - 170, y)}px`;

    const addAcao = (label: string, fn: () => void, disabled = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.style.textAlign = 'left';
      b.style.padding = '5px 8px';
      b.textContent = label;
      b.disabled = disabled;
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        fecharMenuContexto();
        fn();
      });
      menu.appendChild(b);
    };

    if (item.categoria === 'consumivel') {
      if (item.itemId.startsWith('projeto-') && aoLerProjeto) {
        addAcao('Ler Projeto', () => {
          const res = aoLerProjeto(item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
      } else {
        addAcao('Usar', () => {
          const res = aoExecutarAcao
            ? aoExecutarAcao({ tipo: 'usar_consumivel', uid: item.uid })
            : usarConsumivel(personagem, item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
      }
    }
    if (item.categoria === 'equipamento') {
      addAcao('Equipar', () => {
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'equipar', uid: item.uid })
          : equiparItem(personagem, item.uid);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      addAcao(
        'Desmontar (Pó Rúnico)',
        () => {
          const res = desmontarItem(personagem, item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        },
        Boolean(item.travado)
      );
      if ((item.slotsRuna ?? 0) > (item.runas?.length ?? 0)) {
        const defEq = buscarDefinicaoItem(item.itemId);
        const slotPerm = slotRunaDoEquipamento(defEq?.slotEquipamento);
        const runasDisp = personagem.mochila.filter((m) => {
          const rDef = buscarRunaPorId(m.itemId);
          return rDef && slotPerm && rDef.slotsPermitidos.includes(slotPerm);
        });
        for (const rItem of runasDisp.slice(0, 4)) {
          addAcao(`Engastar: ${rItem.nome}`, () => {
            const res = engastarRuna(personagem, item.uid, rItem.itemId);
            ui.mensagem = res.mensagem;
            ui.erro = !res.sucesso;
            aoAtualizar();
          });
        }
      }
      if ((item.runas?.length ?? 0) > 0) {
        const temMartelo = contarItemPorId(personagem, 'martelo-artesao') > 0;
        item.runas!.forEach((rid, idx) => {
          const rDef = buscarRunaPorId(rid);
          const custo = CUSTO_REMOCAO_RUNA[rDef?.tier ?? 'menor'];
          addAcao(`Remover ${rDef?.nome ?? rid} (${custo}c)`, () => {
            const res = removerRuna(personagem, item.uid, idx, temMartelo);
            ui.mensagem = res.mensagem;
            ui.erro = !res.sucesso;
            aoAtualizar();
          });
        });
      }
    }
    addAcao(item.travado ? 'Destravar' : 'Travar', () => {
      const res = alternarTravaItem(personagem, item.uid);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });
    addAcao(
      'Vender 1',
      () => {
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'vender', uid: item.uid, quantidade: 1 })
          : venderItemMochila(personagem, item.uid, 1);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      },
      Boolean(item.travado)
    );
    if (isVip) {
      addAcao('Guardar no Armazém', () => {
        const res = depositarNoArmazem(personagem, armazem, item.uid, isVip);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
    }

    document.body.appendChild(menu);
    ctxMenuAtual = menu;
    const fecharAoClicarFora = () => {
      fecharMenuContexto();
      window.removeEventListener('click', fecharAoClicarFora);
    };
    window.setTimeout(() => window.addEventListener('click', fecharAoClicarFora), 0);
  };

  const layout = document.createElement('div');
  layout.className = 'inv-layout';

  // Esquerda: Boneco de Equipamentos
  const equipPanel = document.createElement('section');
  equipPanel.className = 'panel';
  equipPanel.innerHTML = `
    <div class="panel-header">
      <h2>Equipamento</h2>
      <span class="points-pill">${personagem.coroas} Coroas</span>
    </div>
  `;

  const paperdoll = document.createElement('div');
  paperdoll.className = 'inv-paperdoll';

  const centerBox = document.createElement('div');
  centerBox.className = 'inv-doll-center';
  const charCanvas = document.createElement('canvas');
  charCanvas.width = 116;
  charCanvas.height = 124;
  charCanvas.style.imageRendering = 'pixelated';
  const desenharBoneco = () => {
    const c = charCanvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, charCanvas.width, charCanvas.height);
    c.save();
    c.imageSmoothingEnabled = false;
    const refArma = personagem.equipamentos.arma?.nivelRefino ?? 0;
    if (refArma >= 4) {
      desenharBrilhoRefino(c, 58, 70, 44, refArma, performance.now());
    }
    desenharAtorNinja(c, {
      tipo: 'classe',
      id: personagem.classe,
      visualAprendizId: personagem.visualAprendizId,
      x: 58,
      y: 78,
      direcao: 0,
      anim: 'parado',
      tempoSeg: performance.now() / 1000,
      escala: 6,
      visualEquipado: obterVisualEquipamentoPersonagem(personagem.equipamentos),
    });
    c.restore();
  };
  desenharBoneco();
  centerBox.appendChild(charCanvas);
  paperdoll.appendChild(centerBox);

  for (const pos of POSICOES_BONECO) {
    const eq = personagem.equipamentos[pos.slot];
    const slotEl = document.createElement('div');
    slotEl.className = `inv-doll-slot${
      eq ? ` rarity-bg-${eq.raridade}` : ''
    }`;
    slotEl.style.gridColumn = String(pos.col);
    slotEl.style.gridRow = String(pos.row);
    slotEl.title = ROTULOS_SLOTS[pos.slot];

    // Aceita drop da mochila para equipar
    slotEl.addEventListener('dragover', (ev) => ev.preventDefault());
    slotEl.addEventListener('drop', (ev) => {
      ev.preventDefault();
      const raw = ev.dataTransfer?.getData('text/plain') ?? '';
      if (raw.startsWith('bag:')) {
        const uid = Number(raw.slice(4));
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'equipar', uid })
          : equiparItem(personagem, uid);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      } else if (raw.startsWith('card:') && eq) {
        const cartaId = raw.slice(5);
        const res = encaixarCartaNoEquipamento(personagem, cartaId, eq.uid);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      }
    });

    if (eq) {
      slotEl.draggable = true;
      slotEl.addEventListener('dragstart', (ev) => {
        ev.dataTransfer?.setData('text/plain', `eq:${pos.slot}`);
      });

      const refHtml =
        eq.nivelRefino > 0
          ? `<span class="inv-slot-ref ${classeCssRefino(eq.nivelRefino)}">+${eq.nivelRefino}</span>`
          : '';
      slotEl.title = formatarNomeRefinado(eq.nome, eq.nivelRefino);
      const totalSockets = eq.slotsCarta ?? 0;
      const cheios = eq.cartasEncaixadas?.length ?? 0;
      const socketsHtml =
        totalSockets > 0
          ? `<div class="inv-sockets">${Array.from({ length: totalSockets })
              .map(
                (_, i) =>
                  `<span class="inv-socket-dot${i < cheios ? ' filled' : ''}"></span>`
              )
              .join('')}</div>`
          : '';

      slotEl.innerHTML = `
        ${refHtml}
        <img src="${iconeItem(eq.itemId)}" alt="${eq.nome}" width="32" height="32" style="image-rendering:pixelated" />
        ${socketsHtml}
        <img class="rarity-overlay" src="${bordaRaridadeUrl(eq.raridade)}" alt="" />
      `;
      vincularTooltipItem(slotEl, eq.itemId, personagem, isVip, aoCacarAqui, eq);
      slotEl.addEventListener('click', () => {
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'desequipar', slot: pos.slot })
          : desequiparSlot(personagem, pos.slot);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
    } else {
      slotEl.innerHTML = `<img src="${ICONE_VAZIO_SLOT[pos.slot]}" alt="${ROTULOS_SLOTS[pos.slot]}" width="28" height="28" style="image-rendering:pixelated;filter:grayscale(1);opacity:0.3" />`;
    }

    paperdoll.appendChild(slotEl);
  }

  equipPanel.appendChild(paperdoll);

  // Direita: Mochila em grade
  const bagPanel = document.createElement('section');
  bagPanel.className = 'panel';
  bagPanel.innerHTML = `
    <div class="panel-header">
      <h2>Mochila (${personagem.mochila.length} itens)</h2>
      <span class="points-pill" style="${
        pesoPercent >= 90 ? 'border-color:#e8505b;color:#ff6b6b' : ''
      }">Peso: ${pesoAtual}/${pesoMax} (${pesoPercent}%)</span>
    </div>
  `;

  // Aceita arrastar do boneco para desequipar
  bagPanel.addEventListener('dragover', (ev) => ev.preventDefault());
  bagPanel.addEventListener('drop', (ev) => {
    ev.preventDefault();
    const raw = ev.dataTransfer?.getData('text/plain') ?? '';
    if (raw.startsWith('eq:')) {
      const slot = raw.slice(3) as SlotEquipamento;
      const res = aoExecutarAcao
        ? aoExecutarAcao({ tipo: 'desequipar', slot })
        : desequiparSlot(personagem, slot);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    }
  });

  const tabs = document.createElement('div');
  tabs.className = 'tabs-bar';
  const categorias: Array<{ id: 'todos' | CategoriaItem; label: string }> = [
    { id: 'todos', label: 'Todos' },
    { id: 'consumivel', label: 'Consumíveis' },
    { id: 'equipamento', label: 'Equipamentos' },
    { id: 'material', label: 'Materiais' },
  ];
  for (const cat of categorias) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.categoria === cat.id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = cat.label;
    b.addEventListener('click', () => {
      ui.categoria = cat.id;
      aoAtualizar();
    });
    tabs.appendChild(b);
  }
  bagPanel.appendChild(tabs);

  const controls = document.createElement('div');
  controls.className = 'actions-row';

  const buscaInp = document.createElement('input');
  buscaInp.className = 'name-input';
  buscaInp.type = 'search';
  buscaInp.placeholder = 'Buscar item...';
  buscaInp.value = ui.busca;
  buscaInp.addEventListener('input', () => {
    ui.busca = buscaInp.value;
    aoAtualizar();
  });

  const ordSelect = document.createElement('select');
  ordSelect.className = 'name-input';
  for (const op of [
    { v: 'raridade', l: 'Ordenar: Raridade' },
    { v: 'nome', l: 'Ordenar: Nome' },
    { v: 'valor', l: 'Ordenar: Valor' },
    { v: 'peso', l: 'Ordenar: Peso' },
  ]) {
    const o = document.createElement('option');
    o.value = op.v;
    o.textContent = op.l;
    o.selected = ui.ordenarPor === op.v;
    ordSelect.appendChild(o);
  }
  ordSelect.addEventListener('change', () => {
    ui.ordenarPor = ordSelect.value as OrdenacaoMochila;
    aoAtualizar();
  });

  const btnEquiparMelhor = document.createElement('button');
  btnEquiparMelhor.type = 'button';
  btnEquiparMelhor.className = 'btn btn-tab active';
  btnEquiparMelhor.textContent = 'Equipar melhor';
  btnEquiparMelhor.addEventListener('click', () => {
    const pontuar = (item: ItemNaMochila): number => {
      const def = buscarDefinicaoItem(item.itemId);
      if (!def) return 0;
      const atrSoma = Object.values(def.bonusAtributos ?? {}).reduce(
        (acc, v) => acc + (v ?? 0),
        0
      );
      return (
        (def.ataqueBonus ?? 0) * 2 +
        (def.defesaBonus ?? 0) * 2 +
        atrSoma * 3 +
        item.nivelRefino * 10
      );
    };
    let equipou = 0;
    for (const item of [...personagem.mochila]) {
      if (item.categoria !== 'equipamento') continue;
      const def = buscarDefinicaoItem(item.itemId);
      if (!def?.slotEquipamento) continue;
      const slotAlvo: SlotEquipamento =
        def.slotEquipamento === 'acessorio' ? 'acessorio1' : def.slotEquipamento;
      const atual = personagem.equipamentos[slotAlvo];
      if (!atual || pontuar(item) > pontuar(atual)) {
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'equipar', uid: item.uid })
          : equiparItem(personagem, item.uid);
        if (res.sucesso) equipou += 1;
      }
    }
    ui.mensagem =
      equipou > 0
        ? `Equipou ${equipou} item(ns) melhor(es)!`
        : 'Você já está com os melhores itens equipados.';
    ui.erro = false;
    aoAtualizar();
  });

  controls.append(buscaInp, ordSelect, btnEquiparMelhor);
  bagPanel.appendChild(controls);

  const itensFiltrados = filtrarEOrdenarItens(
    personagem.mochila,
    ui.categoria,
    ui.busca,
    ui.ordenarPor
  );

  const bagGrid = document.createElement('div');
  bagGrid.className = 'inv-grid';

  if (itensFiltrados.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state-box';
    empty.style.gridColumn = '1 / -1';
    empty.innerHTML = `
      <img src="/assets/ninja/Items/Treasure/BigTreasureChest.png" width="36" height="36" style="image-rendering:pixelated;opacity:0.85" alt="" />
      <strong>Mochila vazia neste filtro</strong>
      <span>Cace monstros no mapa ou visite o Mercador na Cidade para conseguir itens.</span>
    `;
    bagGrid.appendChild(empty);
  } else {
    for (const item of itensFiltrados) {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `inv-slot rarity-bg-${item.raridade}${
        item.pesadelo ? ' item-pesadelo' : ''
      }`;
      slot.draggable = true;
      slot.addEventListener('dragstart', (ev) => {
        ev.dataTransfer?.setData('text/plain', `bag:${item.uid}`);
      });

      const refHtml =
        item.nivelRefino > 0
          ? `<span class="inv-slot-ref ${classeCssRefino(item.nivelRefino)}">+${item.nivelRefino}</span>`
          : '';
      slot.title = formatarNomeRefinado(item.nome, item.nivelRefino);
      const qtyHtml =
        item.quantidade > 1
          ? `<span class="inv-slot-qty">${item.quantidade}</span>`
          : '';
      const lockHtml = item.travado
        ? `<span class="inv-slot-lock" title="Travado">🔒</span>`
        : '';

      const totalSockets = item.slotsCarta ?? 0;
      const cheios = item.cartasEncaixadas?.length ?? 0;
      const socketsHtml =
        item.categoria === 'equipamento' && totalSockets > 0
          ? `<div class="inv-sockets">${Array.from({ length: totalSockets })
              .map(
                (_, i) =>
                  `<span class="inv-socket-dot${i < cheios ? ' filled' : ''}"></span>`
              )
              .join('')}</div>`
          : '';

      slot.innerHTML = `
        ${refHtml}
        ${lockHtml}
        <img src="${iconeItem(item.itemId)}" alt="${item.nome}" width="32" height="32" style="image-rendering:pixelated;object-fit:contain" />
        ${socketsHtml}
        ${qtyHtml}
        <img class="rarity-overlay" src="${bordaRaridadeUrl(item.raridade)}" alt="" />
      `;

      vincularTooltipItem(slot, item.itemId, personagem, isVip, aoCacarAqui, item);

      slot.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        abrirMenuItem(ev.clientX, ev.clientY, item);
      });
      slot.addEventListener('click', (ev) => {
        const rect = slot.getBoundingClientRect();
        abrirMenuItem(ev.clientX || rect.left, ev.clientY || rect.bottom, item);
      });

      bagGrid.appendChild(slot);
    }
  }

  bagPanel.appendChild(bagGrid);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  bagPanel.appendChild(feedback);

  // Armazém Remoto (VIP)
  const storageBox = document.createElement('div');
  storageBox.className = 'panel';
  storageBox.style.marginTop = '10px';
  storageBox.innerHTML = `<div class="panel-header"><h2>Armazém Remoto ${
    isVip ? '(VIP Ativo)' : '(Exclusivo VIP)'
  }</h2></div>`;

  if (!isVip) {
    const h = document.createElement('div');
    h.className = 'bot-hint';
    h.textContent = 'Assine o VIP na aba Mais > VIP para guardar itens de qualquer lugar.';
    storageBox.appendChild(h);
  } else if (armazem.length === 0) {
    const h = document.createElement('div');
    h.className = 'bot-hint';
    h.textContent = 'Armazém vazio. Use "Guardar" no menu do item.';
    storageBox.appendChild(h);
  } else {
    const stList = document.createElement('div');
    stList.className = 'slots-list';
    for (const item of armazem) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `<div class="slot-meta"><strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
        item.itemId,
        item.raridade
      )} <span class="rarity-${item.raridade}">${item.nome}</span> x${
        item.quantidade
      }</strong></div>`;
      const btnRet = document.createElement('button');
      btnRet.type = 'button';
      btnRet.className = 'btn';
      btnRet.textContent = 'Retirar';
      btnRet.addEventListener('click', () => {
        const res = retirarDoArmazem(personagem, armazem, item.uid, isVip);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      row.appendChild(btnRet);
      stList.appendChild(row);
    }
    storageBox.appendChild(stList);
  }
  bagPanel.appendChild(storageBox);

  layout.append(equipPanel, bagPanel);
  container.appendChild(layout);
}
