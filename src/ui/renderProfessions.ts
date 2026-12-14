import { contarItemPorId } from '../game/inventory';
import {
  RECEITAS_PROFISSOES,
  criarEstadoProfissoesPadrao,
  executarReceitaProfissao,
  usarComidaBuff,
  type EstadoProfissoes,
  type ProfissaoId,
} from '../game/professions';
import type { SaveJogo } from '../game/save';

export function renderizarProfissoes(
  container: HTMLElement,
  save: SaveJogo,
  aoAtualizar: () => void,
  aoToast?: (msg: string) => void
): void {
  if (!save.profissoes) {
    save.profissoes = criarEstadoProfissoesPadrao();
  }
  const profs = save.profissoes as EstadoProfissoes;

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="panel-header">
      <h2>Profissões (Nv. 1–50)</h2>
      <span class="points-pill">Mineração · Herbalismo · Culinária</span>
    </div>
  `;

  const nomes: Record<ProfissaoId, string> = {
    mineracao: '⛏ Mineração',
    herbalismo: '🌿 Herbalismo',
    culinaria: '🍲 Culinária',
  };

  for (const id of ['mineracao', 'herbalismo', 'culinaria'] as ProfissaoId[]) {
    const p = profs.niveis[id];
    const pct = Math.min(100, Math.round((p.xp / Math.max(1, p.xpProximo)) * 100));
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.innerHTML = `
      <div class="slot-meta" style="flex:1">
        <strong>${nomes[id]} — Nv. ${p.nivel}/50</strong>
        <div class="bar-track" style="height:6px;margin-top:3px"><div class="bar-fill bar-xp" style="width:${pct}%"></div></div>
      </div>
    `;
    panel.appendChild(row);
  }

  if (profs.comidaAtiva && profs.comidaAtiva.ateMs > Date.now()) {
    const min = Math.ceil((profs.comidaAtiva.ateMs - Date.now()) / 60_000);
    const buffBox = document.createElement('div');
    buffBox.className = 'feedback';
    buffBox.textContent = `Buff de Comida Ativo: ${profs.comidaAtiva.nome} (${min} min restantes)`;
    panel.appendChild(buffBox);
  }

  const list = document.createElement('div');
  list.className = 'slots-list';
  list.style.marginTop = '8px';
  for (const rec of RECEITAS_PROFISSOES) {
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.innerHTML = `
      <div class="slot-meta">
        <strong>${rec.nome}</strong>
        <span>Requer Nv. ${rec.nivelMinimo} · ${rec.materiais.map((m) => `${m.quantidade}x ${m.itemId}`).join(' + ')}</span>
      </div>
    `;
    const btns = document.createElement('div');
    btns.style.display = 'flex';
    btns.style.gap = '6px';
    const bFazer = document.createElement('button');
    bFazer.type = 'button';
    bFazer.className = 'btn';
    bFazer.textContent = 'Criar';
    bFazer.addEventListener('click', () => {
      const r = executarReceitaProfissao(save.personagem, profs, rec.id);
      aoToast?.(r.mensagem);
      aoAtualizar();
    });
    btns.appendChild(bFazer);

    if (rec.profissao === 'culinaria' && contarItemPorId(save.personagem, rec.resultadoItemId) > 0) {
      const bComer = document.createElement('button');
      bComer.type = 'button';
      bComer.className = 'btn btn-tab active';
      bComer.textContent = 'Comer';
      bComer.addEventListener('click', () => {
        const r = usarComidaBuff(save.personagem, profs, rec.resultadoItemId);
        aoToast?.(r.mensagem);
        aoAtualizar();
      });
      btns.appendChild(bComer);
    }
    row.appendChild(btns);
    list.appendChild(row);
  }
  panel.appendChild(list);
  container.appendChild(panel);
}
