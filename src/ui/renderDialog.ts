import type { NpcCidade } from '../game/data/cidade';

export interface RespostaDialogoNpc {
  texto: string;
  aoClicar: () => void;
}

export function renderizarDialogoNpc(
  container: HTMLElement,
  npc: NpcCidade,
  falas: string[],
  respostas: RespostaDialogoNpc[]
): void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.style.cssText =
    'position:fixed;inset:0;background:rgba(10,8,16,0.58);display:flex;align-items:flex-end;justify-content:center;padding:24px;z-index:95';

  const box = document.createElement('div');
  box.className = 'hud-box';
  box.style.cssText =
    'width:min(680px,96vw);display:flex;gap:14px;align-items:flex-start;padding:14px;border:2px solid #b8913a';

  const img = document.createElement('img');
  img.src = npc.faceset;
  img.alt = npc.nome;
  img.width = 64;
  img.height = 64;
  img.style.cssText =
    'image-rendering:pixelated;border:2px solid #5a5248;border-radius:6px;background:#0d0b12;flex-shrink:0';

  const right = document.createElement('div');
  right.style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:8px';

  const title = document.createElement('div');
  title.innerHTML = `<strong style="color:#ffd75e;font-size:1rem">${npc.nome}</strong> <small style="color:#9aa6c8">(${npc.titulo})</small>`;

  const textoEl = document.createElement('p');
  textoEl.style.cssText = 'margin:0;min-height:42px;line-height:1.4;color:#f4efe6;cursor:pointer';

  const textoCompleto = falas.join('\n\n');
  let pos = 0;
  let timer = 0;
  const finalizarDigitacao = () => {
    window.clearInterval(timer);
    textoEl.textContent = textoCompleto;
  };
  timer = window.setInterval(() => {
    pos += 2;
    if (pos >= textoCompleto.length) {
      finalizarDigitacao();
    } else {
      textoEl.textContent = textoCompleto.slice(0, pos);
    }
  }, 20);
  textoEl.addEventListener('click', finalizarDigitacao);

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end';
  for (const r of respostas.slice(0, 3)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = r.texto;
    b.addEventListener('click', () => {
      window.clearInterval(timer);
      overlay.remove();
      r.aoClicar();
    });
    btnRow.appendChild(b);
  }

  right.append(title, textoEl, btnRow);
  box.append(img, right);
  overlay.appendChild(box);
  container.appendChild(overlay);
}
