import {
  ROTULOS_RARIDADE,
  ROTULOS_SLOTS,
  buscarDefinicaoItem,
  type CategoriaItem,
  type SlotEquipamento,
} from '../game/data/items';
import {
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
import { criarHtmlIconeItem, vincularTooltipItem } from './art/icons';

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
    mensagem: 'Gerencie seus equipamentos, consumíveis e materiais.',
    erro: false,
  };
}

const SLOTS_ORDEM: SlotEquipamento[] = [
  'arma',
  'escudo',
  'cabeca',
  'armadura',
  'capa',
  'botas',
  'acessorio1',
  'acessorio2',
];

export function renderizarMochila(
  container: HTMLElement,
  personagem: Personagem,
  ui: EstadoMochilaUi,
  aoAtualizar: () => void,
  armazem: ItemNaMochila[] = [],
  isVip = false,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void
): void {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: 8 slots de equipamento
  const equipPanel = document.createElement('section');
  equipPanel.className = 'panel';
  equipPanel.innerHTML = `<div class="panel-header"><h2>Equipamentos (8 Slots)</h2></div>`;

  const equipList = document.createElement('div');
  equipList.className = 'slots-list';

  for (const slot of SLOTS_ORDEM) {
    const item = personagem.equipamentos[slot];
    const row = document.createElement('div');
    row.className = 'slot-row';

    if (!item) {
      row.innerHTML = `<div class="slot-meta"><strong>${ROTULOS_SLOTS[slot]}</strong><span>Vazio</span></div>`;
    } else {
      const def = buscarDefinicaoItem(item.itemId);
      const refinoTxt = item.nivelRefino > 0 ? `+${item.nivelRefino} ` : '';
      const cartasTxt = `${item.cartasEncaixadas.length}/${item.slotsCarta} cartas`;
      const raridadeTxt = ROTULOS_RARIDADE[item.raridade];

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      meta.innerHTML = `
        <strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
          item.itemId,
          item.raridade
        )} ${ROTULOS_SLOTS[slot]}: <span class="rarity-${item.raridade}">${refinoTxt}${item.nome}</span></strong>
        <span>${raridadeTxt} · ${cartasTxt} · ${def?.descricao ?? ''}</span>
      `;

      const btnDes = document.createElement('button');
      btnDes.type = 'button';
      btnDes.className = 'btn';
      btnDes.textContent = 'Desequipar';
      btnDes.addEventListener('click', () => {
        const res = desequiparSlot(personagem, slot);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });

      row.append(meta, btnDes);
    }

    equipList.appendChild(row);
  }
  equipPanel.appendChild(equipList);
  grid.appendChild(equipPanel);

  // Direita: Mochila com abas, busca, ordenação e peso
  const bagPanel = document.createElement('section');
  bagPanel.className = 'panel';

  const pesoAtual = calcularPesoAtual(personagem);
  const pesoMax = calcularPesoMaximo(personagem);
  const pesoPct = pesoMax > 0 ? Math.round((pesoAtual / pesoMax) * 100) : 0;

  bagPanel.innerHTML = `
    <div class="panel-header">
      <h2>Mochila</h2>
      <span class="points-pill" style="${
        pesoPct >= 90 ? 'border-color:#e8505b;color:#ff8f8f' : ''
      }">Peso: ${pesoAtual} / ${pesoMax} (${pesoPct}%)</span>
    </div>
  `;

  if (pesoPct >= 90) {
    const avisoPeso = document.createElement('div');
    avisoPeso.className = 'feedback error';
    avisoPeso.style.marginBottom = '8px';
    avisoPeso.textContent =
      'Aviso: mochila acima de 90% do peso! Venda ou guarde itens.';
    bagPanel.appendChild(avisoPeso);
  }

  const tabs = document.createElement('div');
  tabs.className = 'nav-tabs';
  const cats: Array<{ id: 'todos' | CategoriaItem; label: string }> = [
    { id: 'todos', label: 'Todos' },
    { id: 'consumivel', label: 'Consumíveis' },
    { id: 'equipamento', label: 'Equipamentos' },
    { id: 'material', label: 'Materiais' },
  ];
  for (const c of cats) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.categoria === c.id ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = c.label;
    b.addEventListener('click', () => {
      ui.categoria = c.id;
      aoAtualizar();
    });
    tabs.appendChild(b);
  }
  bagPanel.appendChild(tabs);

  const controls = document.createElement('div');
  controls.className = 'actions-row';

  const buscaInp = document.createElement('input');
  buscaInp.id = 'mochila-busca';
  buscaInp.type = 'text';
  buscaInp.className = 'name-input';
  buscaInp.style.flex = '1';
  buscaInp.placeholder = 'Buscar item na mochila...';
  buscaInp.value = ui.busca;
  buscaInp.addEventListener('input', () => {
    ui.busca = buscaInp.value;
    aoAtualizar();
  });

  const ordSelect = document.createElement('select');
  ordSelect.className = 'name-input';
  ordSelect.style.width = '145px';
  const opcoes: Array<{ id: OrdenacaoMochila; label: string }> = [
    { id: 'raridade', label: 'Por Raridade' },
    { id: 'nome', label: 'Por Nome' },
    { id: 'peso', label: 'Por Peso' },
    { id: 'valor', label: 'Por Valor' },
  ];
  for (const op of opcoes) {
    const o = document.createElement('option');
    o.value = op.id;
    o.textContent = op.label;
    o.selected = ui.ordenarPor === op.id;
    ordSelect.appendChild(o);
  }
  ordSelect.addEventListener('change', () => {
    ui.ordenarPor = ordSelect.value as OrdenacaoMochila;
    aoAtualizar();
  });

  const pontuacaoEquip = (it: ItemNaMochila): number => {
    const d = buscarDefinicaoItem(it.itemId);
    const atr = Object.values(d?.bonusAtributos ?? {}).reduce(
      (a, b) => a + (b ?? 0),
      0
    );
    return (
      (d?.ataqueBonus ?? 0) +
      (d?.defesaBonus ?? 0) +
      atr * 3 +
      it.nivelRefino * 5 +
      it.slotsCarta * 4
    );
  };

  const btnEquiparMelhor = document.createElement('button');
  btnEquiparMelhor.type = 'button';
  btnEquiparMelhor.className = 'btn btn-tab active';
  btnEquiparMelhor.textContent = 'Equipar melhor';
  btnEquiparMelhor.addEventListener('click', () => {
    let equipados = 0;
    const candidatos = personagem.mochila
      .filter((it) => it.categoria === 'equipamento')
      .sort((a, b) => pontuacaoEquip(b) - pontuacaoEquip(a));
    for (const cand of candidatos) {
      const defC = buscarDefinicaoItem(cand.itemId);
      const slotRaw = defC?.slotEquipamento;
      if (!slotRaw) continue;
      const slot: SlotEquipamento =
        slotRaw === 'acessorio'
          ? !personagem.equipamentos.acessorio1
            ? 'acessorio1'
            : !personagem.equipamentos.acessorio2
              ? 'acessorio2'
              : pontuacaoEquip(personagem.equipamentos.acessorio1) <=
                  pontuacaoEquip(personagem.equipamentos.acessorio2)
                ? 'acessorio1'
                : 'acessorio2'
          : slotRaw;
      const atual = personagem.equipamentos[slot];
      if (!atual || pontuacaoEquip(cand) > pontuacaoEquip(atual)) {
        if (equiparItem(personagem, cand.uid).sucesso) {
          equipados += 1;
        }
      }
    }
    ui.mensagem =
      equipados > 0
        ? `${equipados} equipamento(s) melhorado(s) equipado(s)!`
        : 'Você já está com os melhores equipamentos disponíveis.';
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

  const bagList = document.createElement('div');
  bagList.className = 'slots-list';

  if (itensFiltrados.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent = 'Nenhum item encontrado com esse filtro.';
    bagList.appendChild(empty);
  } else {
    for (const item of itensFiltrados) {
      const def = buscarDefinicaoItem(item.itemId);
      const refinoTxt = item.nivelRefino > 0 ? `+${item.nivelRefino} ` : '';
      const qtdTxt = item.quantidade > 1 ? ` x${item.quantidade}` : '';
      const encantoTxt = item.encanto
        ? ` · <span style="color:#b57cf0">+${item.encanto.valor} ${item.encanto.atributo.slice(0, 3).toUpperCase()} (Encanto)</span>`
        : '';
      const infoExtras =
        item.categoria === 'equipamento'
          ? ` · ${item.slotsCarta} slots carta${encantoTxt}`
          : '';

      const row = document.createElement('div');
      row.className = 'slot-row';

      let compHtml = '';
      if (item.categoria === 'equipamento' && def?.slotEquipamento) {
        const slotComp: SlotEquipamento =
          def.slotEquipamento === 'acessorio' ? 'acessorio1' : def.slotEquipamento;
        const atualEq = personagem.equipamentos[slotComp];
        const dAtq =
          (def.ataqueBonus ?? 0) -
          (atualEq ? (buscarDefinicaoItem(atualEq.itemId)?.ataqueBonus ?? 0) : 0);
        const dDef =
          (def.defesaBonus ?? 0) -
          (atualEq ? (buscarDefinicaoItem(atualEq.itemId)?.defesaBonus ?? 0) : 0);
        const partes: string[] = [];
        if (dAtq !== 0) {
          partes.push(
            `<span style="color:${dAtq > 0 ? '#8fdc5a' : '#ff6b6b'}">ATQ ${
              dAtq > 0 ? `+${dAtq} ▲` : `${dAtq} ▼`
            }</span>`
          );
        }
        if (dDef !== 0) {
          partes.push(
            `<span style="color:${dDef > 0 ? '#8fdc5a' : '#ff6b6b'}">DEF ${
              dDef > 0 ? `+${dDef} ▲` : `${dDef} ▼`
            }</span>`
          );
        }
        if (partes.length > 0) {
          compHtml = `<span>Comparação: ${partes.join(' · ')}</span>`;
        }
      }

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      meta.innerHTML = `
        <strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
          item.itemId,
          item.raridade
        )} <span class="rarity-${item.raridade}">${refinoTxt}${item.nome}</span>${qtdTxt}</strong>
        <span>${ROTULOS_RARIDADE[item.raridade]} · Peso ${
          item.pesoUnitario * item.quantidade
        }${infoExtras} · Venda: ${
          (def?.valorVenda ?? 5) + item.nivelRefino * 15
        } Coroas</span>
        ${compHtml}
      `;

      const btns = document.createElement('div');
      btns.className = 'slot-buttons';

      if (item.categoria === 'consumivel') {
        const btnUsar = document.createElement('button');
        btnUsar.type = 'button';
        btnUsar.className = 'btn';
        btnUsar.textContent = 'Usar';
        btnUsar.addEventListener('click', () => {
          const res = usarConsumivel(personagem, item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        btns.appendChild(btnUsar);
      }

      if (item.categoria === 'equipamento') {
        const btnEquip = document.createElement('button');
        btnEquip.type = 'button';
        btnEquip.className = 'btn';
        btnEquip.textContent = 'Equipar';
        btnEquip.addEventListener('click', () => {
          const res = equiparItem(personagem, item.uid);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        btns.appendChild(btnEquip);
      }

      const btnVender = document.createElement('button');
      btnVender.type = 'button';
      btnVender.className = 'btn';
      btnVender.textContent = 'Vender 1';
      btnVender.addEventListener('click', () => {
        const res = venderItemMochila(personagem, item.uid, 1);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      btns.appendChild(btnVender);

      if (isVip) {
        const btnGuardar = document.createElement('button');
        btnGuardar.type = 'button';
        btnGuardar.className = 'btn';
        btnGuardar.textContent = 'Guardar';
        btnGuardar.addEventListener('click', () => {
          const res = depositarNoArmazem(personagem, armazem, item.uid, isVip);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        btns.appendChild(btnGuardar);
      }

      row.append(meta, btns);
      vincularTooltipItem(row, item.itemId, personagem, isVip, aoCacarAqui);
      bagList.appendChild(row);
    }
  }

  bagPanel.appendChild(bagList);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  bagPanel.appendChild(feedback);

  // Armazém Remoto (VIP)
  const storageBox = document.createElement('div');
  storageBox.className = 'panel';
  storageBox.innerHTML = `<div class="panel-header"><h2>Armazém Remoto ${
    isVip ? '(VIP Ativo)' : '(Exclusivo VIP)'
  }</h2></div>`;

  if (!isVip) {
    const h = document.createElement('div');
    h.className = 'bot-hint';
    h.textContent = 'Assine o VIP na aba VIP para guardar e retirar itens de qualquer lugar.';
    storageBox.appendChild(h);
  } else if (armazem.length === 0) {
    const h = document.createElement('div');
    h.className = 'bot-hint';
    h.textContent = 'Armazém vazio.';
    storageBox.appendChild(h);
  } else {
    const stList = document.createElement('div');
    stList.className = 'slots-list';
    for (const st of armazem) {
      const r = document.createElement('div');
      r.className = 'slot-row';
      r.innerHTML = `<div class="slot-meta"><strong>${st.nome}${
        st.quantidade > 1 ? ` x${st.quantidade}` : ''
      }</strong><span>${ROTULOS_RARIDADE[st.raridade]}</span></div>`;
      const btnRet = document.createElement('button');
      btnRet.type = 'button';
      btnRet.className = 'btn';
      btnRet.textContent = 'Retirar';
      btnRet.addEventListener('click', () => {
        const res = retirarDoArmazem(personagem, armazem, st.uid, isVip);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      r.appendChild(btnRet);
      stList.appendChild(r);
    }
    storageBox.appendChild(stList);
  }
  bagPanel.appendChild(storageBox);

  grid.appendChild(bagPanel);
  container.appendChild(grid);
}
