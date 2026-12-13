import { MASMORRAS } from '../game/data/dungeons';
import {
  comprarChaveMasmorraComSelos,
  garantirDiaMasmorras,
  limiteEntradasGratisMasmorra,
  tentarIniciarMasmorra,
} from '../game/dungeons';
import type { EstadoMasmorras } from '../game/data/dungeons';
import { contarItemPorId } from '../game/inventory';
import type { Personagem } from '../game/types';

export function renderizarMasmorras(
  container: HTMLElement,
  personagem: Personagem,
  estadoMasmorras: EstadoMasmorras,
  isVip: boolean,
  membrosGrupo: number,
  mensagem: string,
  erro: boolean,
  aoAtualizar: (msg?: string, err?: boolean) => void,
  aoEntrarMasmorra: (masmorraId: string, membros: number) => void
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
      aoEntrarMasmorra(d.id, Math.min(4, Math.max(1, membrosGrupo)));
    });

    btns.append(btnChave, btnEntrar);
    row.appendChild(btns);
    list.appendChild(row);
  }

  panel.appendChild(list);
  container.appendChild(panel);
}
