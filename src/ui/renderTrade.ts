import { iconeItem } from '../game/data/itemIcones';
import {
  MAX_ITENS_TROCA,
  adicionarItemTroca,
  confirmarTrocaLado,
  definirCoroasTroca,
  itemPodeSerTrocado,
  removerItemTroca,
  type EstadoTrocaDireta,
} from '../game/trade';
import type { Personagem } from '../game/types';

export function renderizarJanelaTroca(
  container: HTMLElement,
  personagem: Personagem,
  troca: EstadoTrocaDireta,
  mensagem: string,
  erro: boolean,
  aoAtualizar: (msg?: string, err?: boolean) => void,
  aoConcluir: () => void,
  aoCancelar: () => void
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Troca Direta: ${troca.ladoA.nick} ⇄ ${troca.ladoB.nick}</h2>
      <button type="button" class="btn" id="btn-troca-cancelar">Cancelar</button>
    </div>
  `;

  if (mensagem) {
    const fb = document.createElement('div');
    fb.className = erro ? 'feedback error' : 'feedback ok';
    fb.textContent = mensagem;
    panel.appendChild(fb);
  }

  const cols = document.createElement('div');
  cols.style.cssText =
    'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:10px';

  const renderLado = (lado: 'A' | 'B') => {
    const l = lado === 'A' ? troca.ladoA : troca.ladoB;
    const box = document.createElement('div');
    box.className = 'tooltip-box';
    box.innerHTML = `
      <div class="tooltip-title" style="display:flex;justify-content:space-between">
        <span>${l.nick}</span>
        <span style="color:${l.confirmado ? '#8fdc5a' : l.travado ? '#ffd75e' : '#9ca3b8'}">${
          l.confirmado ? 'Confirmado' : l.travado ? 'Travado' : 'Editando'
        }</span>
      </div>
      <div style="font-size:11px;margin-bottom:6px">Itens (${l.itens.length}/${MAX_ITENS_TROCA}) · Coroas: <strong>${l.coroas}</strong></div>
    `;
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,44px);gap:4px;margin-bottom:8px';
    for (let i = 0; i < MAX_ITENS_TROCA; i += 1) {
      const it = l.itens[i];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'inv-slot';
      if (it) {
        cell.innerHTML = `<img src="${iconeItem(it.itemId)}" width="28" height="28" style="image-rendering:pixelated" alt="${it.nome}" />`;
        cell.title = `${it.nome} (clique para remover)`;
        if (lado === 'A') {
          cell.addEventListener('click', () => {
            removerItemTroca(troca, 'A', it.uid);
            aoAtualizar('Item removido; ambos destravados.', false);
          });
        }
      } else {
        cell.disabled = true;
      }
      grid.appendChild(cell);
    }
    box.appendChild(grid);

    if (lado === 'A') {
      const rowC = document.createElement('div');
      rowC.className = 'actions-row';
      const inpC = document.createElement('input');
      inpC.type = 'number';
      inpC.min = '0';
      inpC.max = String(personagem.coroas);
      inpC.className = 'name-input';
      inpC.style.width = '110px';
      inpC.value = String(l.coroas);
      inpC.addEventListener('change', () => {
        definirCoroasTroca(troca, 'A', Math.min(personagem.coroas, Number(inpC.value) || 0));
        aoAtualizar('Coroas atualizadas; ambos destravados.', false);
      });
      const btnTravar = document.createElement('button');
      btnTravar.type = 'button';
      btnTravar.className = l.travado ? 'btn btn-tab active' : 'btn';
      btnTravar.textContent = l.travado ? 'Travado ✓' : 'Travar';
      btnTravar.addEventListener('click', () => {
        troca.ladoA.travado = !troca.ladoA.travado;
        if (!troca.ladoA.travado) troca.ladoA.confirmado = false;
        aoAtualizar();
      });
      const btnConf = document.createElement('button');
      btnConf.type = 'button';
      btnConf.className = 'btn btn-tab active';
      btnConf.textContent = 'Confirmar';
      btnConf.disabled = !troca.ladoA.travado || !troca.ladoB.travado;
      btnConf.addEventListener('click', () => {
        const res = confirmarTrocaLado(troca, 'A');
        if (!res.sucesso) {
          aoAtualizar(res.mensagem, true);
          return;
        }
        aoConcluir();
      });
      rowC.append(inpC, btnTravar, btnConf);
      box.appendChild(rowC);
    }
    return box;
  };

  cols.append(renderLado('A'), renderLado('B'));
  panel.appendChild(cols);

  const bagBox = document.createElement('div');
  bagBox.className = 'tooltip-box';
  bagBox.innerHTML = `<div class="tooltip-title">Sua mochila (clique para oferecer; travados/missão ocultos)</div>`;
  const bagGrid = document.createElement('div');
  bagGrid.className = 'inv-grid';
  for (const item of personagem.mochila.filter(itemPodeSerTrocado)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `inv-slot rarity-bg-${item.raridade}`;
    b.title = item.nome;
    b.innerHTML = `<img src="${iconeItem(item.itemId)}" width="30" height="30" style="image-rendering:pixelated" alt="" /><span class="inv-slot-qty">${item.quantidade > 1 ? item.quantidade : ''}</span>`;
    b.addEventListener('click', () => {
      const r = adicionarItemTroca(troca, 'A', item);
      aoAtualizar(r.mensagem, !r.sucesso);
    });
    bagGrid.appendChild(b);
  }
  bagBox.appendChild(bagGrid);
  panel.appendChild(bagBox);

  container.appendChild(panel);
  panel.querySelector('#btn-troca-cancelar')?.addEventListener('click', aoCancelar);
}
