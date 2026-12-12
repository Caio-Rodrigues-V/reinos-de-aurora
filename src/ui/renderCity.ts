import type { EstadoCaca } from '../game/combat';
import {
  ITENS_LOJA_CIDADE,
  ROTULOS_RARIDADE,
  buscarDefinicaoItem,
} from '../game/data/items';
import {
  NIVEL_REFINO_MAXIMO,
  comprarItemLoja,
  contarItemPorId,
  obterRequisitosRefino,
  refinarItem,
  venderTodosMateriais,
} from '../game/inventory';
import type { ItemNaMochila, Personagem } from '../game/types';
import { criarHtmlIconeItem } from './art/icons';

export interface EstadoCidadeUi {
  itemRefinoUid: number | null;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoCidadeUi(): EstadoCidadeUi {
  return {
    itemRefinoUid: null,
    mensagem: 'Compre suprimentos, venda drops ou refine seus equipamentos.',
    erro: false,
  };
}

export function renderizarCidade(
  container: HTMLElement,
  personagem: Personagem,
  estadoCaca: EstadoCaca,
  ui: EstadoCidadeUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Loja da Cidade
  const shopPanel = document.createElement('section');
  shopPanel.className = 'panel';
  shopPanel.innerHTML = `
    <div class="panel-header">
      <h2>Loja da Cidade</h2>
      <span class="points-pill">Coroas: ${personagem.coroas}</span>
    </div>
  `;

  const sellAllRow = document.createElement('div');
  sellAllRow.className = 'actions-row';

  const btnSellAll = document.createElement('button');
  btnSellAll.type = 'button';
  btnSellAll.className = 'btn';
  btnSellAll.textContent = 'Vender todos os materiais (exceto minérios)';
  btnSellAll.addEventListener('click', () => {
    const res = venderTodosMateriais(personagem);
    ui.mensagem =
      res.quantidade > 0
        ? `Vendeu ${res.quantidade} materiais por ${res.coroas} Coroas.`
        : 'Nenhum material comum para vender.';
    ui.erro = false;
    aoAtualizar();
  });
  sellAllRow.appendChild(btnSellAll);
  shopPanel.appendChild(sellAllRow);

  const shopList = document.createElement('div');
  shopList.className = 'slots-list';

  for (const itemId of ITENS_LOJA_CIDADE) {
    const def = buscarDefinicaoItem(itemId);
    if (!def) continue;

    const row = document.createElement('div');
    row.className = 'slot-row';

    const meta = document.createElement('div');
    meta.className = 'slot-meta';
    meta.innerHTML = `
      <strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
        def.id,
        def.raridade
      )} <span class="rarity-${def.raridade}">${def.nome}</span> · ${def.valorCompra} Coroas</strong>
      <span>${def.descricao}</span>
    `;

    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnComprar1 = document.createElement('button');
    btnComprar1.type = 'button';
    btnComprar1.className = 'btn';
    btnComprar1.textContent = 'Comprar 1';
    btnComprar1.disabled = personagem.coroas < def.valorCompra;
    btnComprar1.addEventListener('click', () => {
      const res = comprarItemLoja(personagem, itemId, 1);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });
    btns.appendChild(btnComprar1);

    if (def.categoria !== 'equipamento') {
      const btnComprar5 = document.createElement('button');
      btnComprar5.type = 'button';
      btnComprar5.className = 'btn';
      btnComprar5.textContent = 'x5';
      btnComprar5.disabled = personagem.coroas < def.valorCompra * 5;
      btnComprar5.addEventListener('click', () => {
        const res = comprarItemLoja(personagem, itemId, 5);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      btns.appendChild(btnComprar5);
    }

    row.append(meta, btns);
    shopList.appendChild(row);
  }

  shopPanel.appendChild(shopList);
  grid.appendChild(shopPanel);

  // Direita: Forja e Refino (+1 até +10)
  const forgePanel = document.createElement('section');
  forgePanel.className = 'panel';

  const qtdForja = contarItemPorId(personagem, 'minerio-forja');
  const qtdBrilhante = contarItemPorId(personagem, 'minerio-brilhante');

  forgePanel.innerHTML = `
    <div class="panel-header">
      <h2>Forja de Refino (+1 até +10)</h2>
      <span class="points-pill">Minérios: ${qtdForja} Forja · ${qtdBrilhante} Brilhante</span>
    </div>
  `;

  const regra = document.createElement('div');
  regra.className = 'tooltip-box';
  regra.innerHTML = `
    <div class="tooltip-title">Regra segura de refino</div>
    <div>De +1 a +4: sempre funciona (100%). De +5 a +10: se falhar, perde apenas 1 nível de refino e o item nunca quebra.</div>
  `;
  forgePanel.appendChild(regra);

  const equipamentosDisponiveis: Array<{
    item: ItemNaMochila;
    origem: string;
  }> = [];

  for (const eq of Object.values(personagem.equipamentos)) {
    if (eq) equipamentosDisponiveis.push({ item: eq, origem: 'Equipado' });
  }
  for (const bagItem of personagem.mochila) {
    if (bagItem.categoria === 'equipamento') {
      equipamentosDisponiveis.push({ item: bagItem, origem: 'Mochila' });
    }
  }

  if (equipamentosDisponiveis.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'bot-hint';
    empty.textContent =
      'Você ainda não possui equipamentos. Compre na loja ou drope em combate.';
    forgePanel.appendChild(empty);
  } else {
    const selecionado =
      equipamentosDisponiveis.find((e) => e.item.uid === ui.itemRefinoUid) ??
      equipamentosDisponiveis[0];
    ui.itemRefinoUid = selecionado.item.uid;

    const select = document.createElement('select');
    select.className = 'name-input';
    select.style.width = '100%';
    for (const entry of equipamentosDisponiveis) {
      const opt = document.createElement('option');
      opt.value = String(entry.item.uid);
      const ref =
        entry.item.nivelRefino > 0 ? `+${entry.item.nivelRefino} ` : '';
      opt.textContent = `[${entry.origem}] ${ref}${entry.item.nome} (${
        ROTULOS_RARIDADE[entry.item.raridade]
      })`;
      opt.selected = entry.item.uid === selecionado.item.uid;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      ui.itemRefinoUid = Number(select.value);
      aoAtualizar();
    });
    forgePanel.appendChild(select);

    const itemAlvo = selecionado.item;
    const noMax = itemAlvo.nivelRefino >= NIVEL_REFINO_MAXIMO;
    const req = obterRequisitosRefino(itemAlvo.nivelRefino);

    const infoBox = document.createElement('div');
    infoBox.className = 'slot-row';
    infoBox.innerHTML = noMax
      ? `<div class="slot-meta"><strong>+${itemAlvo.nivelRefino} ${itemAlvo.nome}</strong><span>Refino máximo atingido!</span></div>`
      : `<div class="slot-meta">
          <strong>${itemAlvo.nome} (+${itemAlvo.nivelRefino} → +${
            itemAlvo.nivelRefino + 1
          })</strong>
          <span>Chance: ${req.chancePercent}% · Requer: 1x ${
            req.nomeMinerio
          } + ${req.custoCoroas} Coroas</span>
        </div>`;

    const btnRefinar = document.createElement('button');
    btnRefinar.type = 'button';
    btnRefinar.className = 'btn btn-tab active';
    btnRefinar.textContent = noMax ? 'Máximo' : 'Refinar';
    btnRefinar.disabled =
      noMax ||
      personagem.coroas < req.custoCoroas ||
      contarItemPorId(personagem, req.minerioId) < 1;
    btnRefinar.addEventListener('click', () => {
      const res = refinarItem(personagem, itemAlvo.uid, estadoCaca.seed);
      estadoCaca.seed = res.proximaSeed;
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });

    infoBox.appendChild(btnRefinar);
    forgePanel.appendChild(infoBox);
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  forgePanel.appendChild(feedback);

  grid.appendChild(forgePanel);
  container.appendChild(grid);
}
