import {
  ENTIDADES_RIG_PADRAO,
  carregarRigs,
  desenharEntidade,
  listarClipesDoRig,
  listarRigsDisponiveis,
  obterDuracaoClipe,
  type AnimRig,
} from './art/rig';

export interface EstadoRigStudioUi {
  entidadeId: string;
  clipe: AnimRig;
  velocidade: number;
  pausado: boolean;
  tempoSeg: number;
  mostrarOssos: boolean;
  ultimoFrameMs: number;
}

export function criarEstadoRigStudioUi(): EstadoRigStudioUi {
  return {
    entidadeId: 'aprendiz',
    clipe: 'parado',
    velocidade: 1,
    pausado: false,
    tempoSeg: 0,
    mostrarOssos: true,
    ultimoFrameMs: performance.now(),
  };
}

export function renderizarEstudioRig(
  container: HTMLElement,
  estado: EstadoRigStudioUi,
  aoVoltar: () => void
): () => void {
  void carregarRigs(import.meta.env.BASE_URL + 'assets/rig/');
  container.innerHTML = '';

  const shell = document.createElement('div');
  shell.className = 'aurora-shell';

  const header = document.createElement('header');
  header.className = 'topbar';
  header.innerHTML = `<h1>Estúdio de Rig Esquelético (?rig)</h1>`;
  const btnVoltar = document.createElement('button');
  btnVoltar.type = 'button';
  btnVoltar.className = 'btn';
  btnVoltar.textContent = 'Voltar ao jogo';
  btnVoltar.addEventListener('click', aoVoltar);
  header.appendChild(btnVoltar);
  shell.appendChild(header);

  const panel = document.createElement('section');
  panel.className = 'panel';

  const controles = document.createElement('div');
  controles.className = 'slot-buttons';
  controles.style.flexWrap = 'wrap';
  controles.style.marginBottom = '12px';

  const listaEntidades = Array.from(
    new Set([...ENTIDADES_RIG_PADRAO, ...listarRigsDisponiveis()])
  );

  const selEnt = document.createElement('select');
  selEnt.className = 'name-input';
  for (const id of listaEntidades) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = id;
    if (id === estado.entidadeId) opt.selected = true;
    selEnt.appendChild(opt);
  }

  const selClipe = document.createElement('select');
  selClipe.className = 'name-input';
  const preencherClipes = () => {
    selClipe.innerHTML = '';
    for (const c of listarClipesDoRig(estado.entidadeId)) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      if (c === estado.clipe) opt.selected = true;
      selClipe.appendChild(opt);
    }
  };
  preencherClipes();

  selEnt.addEventListener('change', () => {
    estado.entidadeId = selEnt.value;
    estado.tempoSeg = 0;
    preencherClipes();
  });

  selClipe.addEventListener('change', () => {
    estado.clipe = selClipe.value as AnimRig;
    estado.tempoSeg = 0;
  });

  const btnPlay = document.createElement('button');
  btnPlay.type = 'button';
  btnPlay.className = 'btn';
  btnPlay.textContent = estado.pausado ? 'Tocar' : 'Pausar';
  btnPlay.addEventListener('click', () => {
    estado.pausado = !estado.pausado;
    btnPlay.textContent = estado.pausado ? 'Tocar' : 'Pausar';
  });

  const btnPrev = document.createElement('button');
  btnPrev.type = 'button';
  btnPrev.className = 'btn';
  btnPrev.textContent = '-1 quadro';
  btnPrev.addEventListener('click', () => {
    estado.pausado = true;
    btnPlay.textContent = 'Tocar';
    const dur = obterDuracaoClipe(estado.entidadeId, estado.clipe);
    estado.tempoSeg = (estado.tempoSeg - 1 / 30 + dur) % dur;
  });

  const btnNext = document.createElement('button');
  btnNext.type = 'button';
  btnNext.className = 'btn';
  btnNext.textContent = '+1 quadro';
  btnNext.addEventListener('click', () => {
    estado.pausado = true;
    btnPlay.textContent = 'Tocar';
    const dur = obterDuracaoClipe(estado.entidadeId, estado.clipe);
    estado.tempoSeg = (estado.tempoSeg + 1 / 30) % dur;
  });

  const lblVel = document.createElement('label');
  lblVel.style.display = 'inline-flex';
  lblVel.style.alignItems = 'center';
  lblVel.style.gap = '6px';
  const spanVel = document.createElement('span');
  spanVel.textContent = `Vel: ${estado.velocidade.toFixed(1)}x`;
  const rangeVel = document.createElement('input');
  rangeVel.type = 'range';
  rangeVel.min = '0.1';
  rangeVel.max = '2';
  rangeVel.step = '0.1';
  rangeVel.value = String(estado.velocidade);
  rangeVel.addEventListener('input', () => {
    estado.velocidade = parseFloat(rangeVel.value);
    spanVel.textContent = `Vel: ${estado.velocidade.toFixed(1)}x`;
  });
  lblVel.append(spanVel, rangeVel);

  const lblOssos = document.createElement('label');
  lblOssos.style.display = 'inline-flex';
  lblOssos.style.alignItems = 'center';
  lblOssos.style.gap = '6px';
  const chkOssos = document.createElement('input');
  chkOssos.type = 'checkbox';
  chkOssos.checked = estado.mostrarOssos;
  chkOssos.addEventListener('change', () => {
    estado.mostrarOssos = chkOssos.checked;
  });
  lblOssos.append(chkOssos, document.createTextNode('Mostrar ossos'));

  controles.append(
    selEnt,
    selClipe,
    btnPlay,
    btnPrev,
    btnNext,
    lblVel,
    lblOssos
  );
  panel.appendChild(controles);

  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 360;
  canvas.className = 'map-canvas';
  canvas.style.width = '480px';
  canvas.style.height = '360px';
  panel.appendChild(canvas);

  const infoTempo = document.createElement('div');
  infoTempo.className = 'tooltip-box';
  infoTempo.style.marginTop = '10px';
  panel.appendChild(infoTempo);

  shell.appendChild(panel);
  container.appendChild(shell);

  let ativo = true;
  const desenhar = (agoraMs: number) => {
    if (!ativo) return;
    const dt = Math.max(0, Math.min(0.1, (agoraMs - estado.ultimoFrameMs) / 1000));
    estado.ultimoFrameMs = agoraMs;
    const dur = obterDuracaoClipe(estado.entidadeId, estado.clipe);
    if (!estado.pausado) {
      estado.tempoSeg = (estado.tempoSeg + dt * estado.velocidade) % dur;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0d0b12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grade de referência no chão
      ctx.strokeStyle = 'rgba(139, 147, 167, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 290);
      ctx.lineTo(480, 290);
      ctx.moveTo(240, 20);
      ctx.lineTo(240, 340);
      ctx.stroke();

      desenharEntidade(ctx, {
        id: estado.entidadeId,
        x: 240,
        y: 290,
        altura: 210,
        anim: estado.clipe,
        t: estado.tempoSeg,
        mostrarOssos: estado.mostrarOssos,
      });
    }

    infoTempo.textContent = `Entidade: ${estado.entidadeId} · Clipe: ${estado.clipe} · Tempo: ${estado.tempoSeg.toFixed(2)}s / ${dur.toFixed(2)}s`;
    window.requestAnimationFrame(desenhar);
  };

  window.requestAnimationFrame(desenhar);
  return () => {
    ativo = false;
  };
}
