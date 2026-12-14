import {
  CATALOGO_CONQUISTAS,
  avaliarConquistas,
  type CategoriaConquista,
} from '../game/data/conquistas';
import type { SaveJogo } from '../game/save';

export interface EstadoConquistasUi {
  categoria: 'todas' | CategoriaConquista;
}

export function criarEstadoConquistasUi(): EstadoConquistasUi {
  return { categoria: 'todas' };
}

const ROTULOS_CAT: Record<'todas' | CategoriaConquista, string> = {
  todas: 'Todas',
  caca: 'Caça',
  progressao: 'Progressão',
  colecao: 'Coleção',
  riqueza: 'Riqueza',
  forja: 'Forja',
  social: 'Social',
  desafio: 'Desafio',
};

export function renderizarConquistas(
  container: HTMLElement,
  save: SaveJogo,
  ui: EstadoConquistasUi,
  aoAtualizar: () => void
): void {
  const res = avaliarConquistas(save);
  save.conquistasDesbloqueadas = res.desbloqueadas;
  save.personagem.bonusConquistaXpPercent = res.bonusXpPercent;

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Conquistas &amp; Títulos</h2>
      <span class="points-pill">${res.pontosTotais} pts · +${res.bonusXpPercent}% XP permanente</span>
    </div>
  `;

  // Seletor de título ativo
  const titRow = document.createElement('div');
  titRow.className = 'slot-row';
  titRow.innerHTML = `<strong>Título exibido:</strong>`;
  const selTit = document.createElement('select');
  selTit.className = 'name-input';
  selTit.innerHTML = `<option value="">Nenhum</option>${res.titulosDisponiveis
    .map(
      (t) =>
        `<option value="${t}" ${
          save.personagem.titulo === t ? 'selected' : ''
        }>${t}</option>`
    )
    .join('')}`;
  selTit.addEventListener('change', () => {
    save.personagem.titulo = selTit.value || null;
    aoAtualizar();
  });
  titRow.appendChild(selTit);
  panel.appendChild(titRow);

  // Filtros
  const tabs = document.createElement('div');
  tabs.className = 'nav-tabs';
  tabs.style.marginTop = '8px';
  for (const cat of Object.keys(ROTULOS_CAT) as Array<keyof typeof ROTULOS_CAT>) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = ui.categoria === cat ? 'btn btn-tab active' : 'btn btn-tab';
    b.textContent = ROTULOS_CAT[cat];
    b.addEventListener('click', () => {
      ui.categoria = cat;
      aoAtualizar();
    });
    tabs.appendChild(b);
  }
  panel.appendChild(tabs);

  const lista = document.createElement('div');
  lista.className = 'slots-list';
  lista.style.marginTop = '8px';
  const filtradas =
    ui.categoria === 'todas'
      ? CATALOGO_CONQUISTAS
      : CATALOGO_CONQUISTAS.filter((c) => c.categoria === ui.categoria);

  for (const c of filtradas) {
    const p = c.progresso(save);
    const desb = res.desbloqueadas.includes(c.id);
    const pct = Math.min(100, Math.round((p.atual / Math.max(1, p.meta)) * 100));
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.style.opacity = desb ? '1' : '0.82';
    row.innerHTML = `
      <div class="slot-meta" style="flex:1">
        <strong>${desb ? '🏆 ' : ''}${c.nome} <small style="color:#ffd75e">(${c.pontos} pts${
      c.tituloRecompensa ? ` · Título: ${c.tituloRecompensa}` : ''
    })</small></strong>
        <span>${c.descricao} (${p.atual}/${p.meta})</span>
        <div class="bar-track" style="height:5px;margin-top:3px"><div class="bar-fill bar-xp" style="width:${pct}%"></div></div>
      </div>
    `;
    lista.appendChild(row);
  }

  panel.appendChild(lista);
  container.appendChild(panel);
}
