import type { AcaoJogo } from '../game/actions';
import {
  DURACAO_TICK_MS,
  MAPA_ALTURA,
  MAPA_LARGURA,
  TICKS_RECUPERACAO_MORTE,
  alternarCaca,
  calcularRiscoMapa,
  processarTickCombate,
  selecionarMapa,
} from '../game/combat';
import { DEFINICOES_CLASSES } from '../game/data/attributes';
import { MAPAS, buscarMapaPorId } from '../game/data/maps';
import { calcularEstatisticas } from '../game/formulas';
import {
  criarSavePadrao,
  finalizarModoDormirSeAtivo,
  type ResumoModoDormir,
  type SaveJogo,
} from '../game/save';
import {
  criarEstadoAnaliseUi,
  renderizarAnalise,
  type EstadoAnaliseUi,
} from './renderAnalysis';
import {
  criarEstadoBotUi,
  renderizarConfiguracaoBot,
  type EstadoBotUi,
} from './renderBotConfig';
import {
  criarEstadoCartasUi,
  renderizarCartas,
  type EstadoCartasUi,
} from './renderCards';
import {
  renderizarConteudoFicha,
  type EstadoFichaUi,
} from './renderCharacterSheet';
import {
  criarEstadoCidadeUi,
  renderizarCidade,
  type EstadoCidadeUi,
} from './renderCity';
import {
  atualizarEstadoNuvem,
  criarEstadoNuvemUi,
  renderizarContaNuvem,
  type EstadoNuvemUi,
} from './renderCloud';
import {
  criarEstadoDebugUi,
  renderizarPainelDebug,
  type EstadoDebugUi,
} from './renderDebug';
import {
  criarEstadoEnciclopediaUi,
  renderizarEnciclopedia,
  type EstadoEnciclopediaUi,
} from './renderEncyclopedia';
import {
  criarEstadoMochilaUi,
  renderizarMochila,
  type EstadoMochilaUi,
} from './renderInventory';
import {
  carregarDadosMercadoRanking,
  criarEstadoMercadoRankingUi,
  renderizarMercadoRanking,
  type EstadoMercadoRankingUi,
} from './renderMarketRanking';
import {
  criarEstadoSkillsUi,
  renderizarHabilidades,
  type EstadoSkillsUi,
} from './renderSkills';
import {
  carregarDadosSocial,
  criarEstadoSocialUi,
  registrarAnuncioCartaLocal,
  renderizarSocial,
  type EstadoSocialUi,
} from './renderSocial';
import {
  criarEstadoVipUi,
  renderizarVip,
  type EstadoVipUi,
} from './renderVip';
import {
  definirMudo,
  estaMudo,
  tocarSomAtaque,
  tocarSomCritico,
  tocarSomLoot,
  tocarSomNivel,
} from './sound';
import {
  desenharMiniaturaMapa,
  desenharSprite,
  iniciarAtlas,
  obterFundoMapaOffscreen,
  resolverSpriteClasse,
} from './art/atlas';
import { corDaClasse } from './art/skillIcons';
import {
  TEMAS_MAPAS,
  obterCorMonstro,
  obterVisualClasse,
} from './sprites';
import { apagarSaveLocal, salvarJogoLocal } from './storage';
import {
  assinarChatRealtime,
  enviarAcaoServidor,
  enviarMensagemChatNuvem,
  sincronizarPersonagemNuvem,
} from './supabase';

type AbaAtiva =
  | 'caca'
  | 'bot'
  | 'mochila'
  | 'cidade'
  | 'skills'
  | 'cartas'
  | 'enciclopedia'
  | 'mercado'
  | 'social'
  | 'analise'
  | 'vip'
  | 'conta'
  | 'ficha'
  | 'creditos'
  | 'debug';

export function montarAplicacao(
  container: HTMLElement,
  saveInicial: SaveJogo
): void {
  let save = saveInicial;
  let resumoDormir: ResumoModoDormir | null = finalizarModoDormirSeAtivo(
    save,
    Date.now()
  );
  if (resumoDormir) {
    salvarJogoLocal(save);
  }

  let abaAtiva: AbaAtiva = 'caca';
  const estadoFicha: EstadoFichaUi = {
    atributoFocado: 'forca',
    mensagem: 'Passe o mouse ou toque em "?" para ver o impacto de +1 ponto.',
    erro: false,
  };
  let estadoBotUi: EstadoBotUi = criarEstadoBotUi(
    save.configBot,
    save.estadoCaca.mapaAtualId
  );
  const estadoMochilaUi: EstadoMochilaUi = criarEstadoMochilaUi();
  const estadoCidadeUi: EstadoCidadeUi = criarEstadoCidadeUi();
  const estadoSkillsUi: EstadoSkillsUi = criarEstadoSkillsUi();
  const estadoCartasUi: EstadoCartasUi = criarEstadoCartasUi();
  const estadoEnciclopediaUi: EstadoEnciclopediaUi =
    criarEstadoEnciclopediaUi();
  const estadoMercadoUi: EstadoMercadoRankingUi =
    criarEstadoMercadoRankingUi();
  const estadoSocialUi: EstadoSocialUi = criarEstadoSocialUi();
  const estadoAnaliseUi: EstadoAnaliseUi = criarEstadoAnaliseUi();
  const estadoVipUi: EstadoVipUi = criarEstadoVipUi();
  const estadoNuvemUi: EstadoNuvemUi = criarEstadoNuvemUi();
  const debugAtivo =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('debug');
  const estadoDebugUi: EstadoDebugUi = criarEstadoDebugUi();

  let ultimoEventoSomId = 0;
  const flashMonstroAteMs = new Map<number, number>();
  const hpAnteriorMonstros = new Map<number, number>();
  const monstrosMorrendo: Array<{
    uid: number;
    spriteId: string;
    x: number;
    y: number;
    morreuEmMs: number;
  }> = [];
  iniciarAtlas(() => render());

  function despacharAcaoServidor(acao: AcaoJogo): void {
    if (!estadoNuvemUi.usuario || !estadoNuvemUi.personagemAtivoId) return;
    void enviarAcaoServidor(estadoNuvemUi.personagemAtivoId, acao).then(
      (resp) => {
        if (!resp) return;
        save = resp.save;
        if (resp.resumoDormir) {
          resumoDormir = resp.resumoDormir;
        }
        estadoNuvemUi.ultimoSyncTexto = `Servidor: ${new Date().toLocaleTimeString(
          'pt-BR'
        )}`;
        salvarJogoLocal(save);
        render();
      }
    );
  }

  function desenharFormaClasse(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    forma: 'circulo' | 'losango' | 'estrela' | 'escudo'
  ): void {
    ctx.beginPath();
    if (forma === 'circulo') {
      ctx.arc(x, y, 11, 0, Math.PI * 2);
    } else if (forma === 'losango') {
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x + 11, y);
      ctx.lineTo(x, y + 13);
      ctx.lineTo(x - 11, y);
      ctx.closePath();
    } else if (forma === 'escudo') {
      ctx.moveTo(x - 10, y - 10);
      ctx.lineTo(x + 10, y - 10);
      ctx.lineTo(x + 10, y + 2);
      ctx.lineTo(x, y + 13);
      ctx.lineTo(x - 10, y + 2);
      ctx.closePath();
    } else {
      for (let i = 0; i < 8; i += 1) {
        const ang = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 13 : 6;
        const px = x + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function desenharMapa2D(canvas: HTMLCanvasElement): void {
    const { personagem, estadoCaca, configBot } = save;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const agoraMs = Date.now();
    const mapaAtual = buscarMapaPorId(estadoCaca.mapaAtualId);
    const tema =
      TEMAS_MAPAS[estadoCaca.mapaAtualId] ?? TEMAS_MAPAS['campos-de-aurora'];

    ctx.clearRect(0, 0, MAPA_LARGURA, MAPA_ALTURA);
    ctx.imageSmoothingEnabled = false;

    // Fundo com tiles repetidos + props (canvas offscreen cacheado)
    const fundoOff = obterFundoMapaOffscreen(
      mapaAtual,
      MAPA_LARGURA,
      MAPA_ALTURA
    );
    if (fundoOff) {
      ctx.drawImage(fundoOff, 0, 0);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, MAPA_ALTURA);
      grad.addColorStop(0, tema.fundoPrincipal);
      grad.addColorStop(1, tema.fundoSecundario);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, MAPA_LARGURA, MAPA_ALTURA);
    }

    // Raio de coleta
    if (configBot.coleta.coletarDoChao && !estadoCaca.emCidade) {
      ctx.strokeStyle = 'rgba(95, 211, 245, 0.22)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(
        estadoCaca.jogadorX,
        estadoCaca.jogadorY,
        Math.min(configBot.coleta.raioColeta, 140),
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Loot no chão
    for (const loot of estadoCaca.lootsNoChao) {
      ctx.fillStyle = '#ffd75e';
      ctx.fillRect(Math.round(loot.x) - 4, Math.round(loot.y) - 4, 8, 8);
      ctx.strokeStyle = '#1a1426';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Math.round(loot.x) - 4, Math.round(loot.y) - 4, 8, 8);

      ctx.fillStyle = '#fbf6ea';
      ctx.font = '10px "Nunito Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loot.nome, loot.x, loot.y - 8);
    }

    // Monstros morrendo (fade de 300ms)
    for (let i = monstrosMorrendo.length - 1; i >= 0; i -= 1) {
      const dm = monstrosMorrendo[i];
      const dec = agoraMs - dm.morreuEmMs;
      if (dec >= 300) {
        monstrosMorrendo.splice(i, 1);
        continue;
      }
      const alpha = 1 - dec / 300;
      desenharSprite(ctx, dm.spriteId, dm.x, dm.y, {
        alpha,
        agoraMs,
      });
    }

    // Monstros vivos (sprites 16x16 com fallback para bolinha colorida)
    for (const m of estadoCaca.monstrosNoMapa) {
      if (!m.vivo) continue;
      const ehAlvo = m.uid === estadoCaca.alvoMonstroUid;
      const flashBranco = (flashMonstroAteMs.get(m.uid) ?? 0) > agoraMs;

      if (m.isElite) {
        ctx.strokeStyle = '#ffd75e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (ehAlvo) {
        ctx.strokeStyle = '#5fd3f5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 28, 0, Math.PI * 2);
        ctx.stroke();
      }

      const spriteId = m.definicao.sprite ?? m.definicao.id;
      const desenhou = desenharSprite(ctx, spriteId, m.x, m.y, {
        flipX: m.x < estadoCaca.jogadorX,
        flashBranco,
        agoraMs,
      });

      if (!desenhou) {
        ctx.fillStyle = flashBranco
          ? '#fbf6ea'
          : obterCorMonstro(m.definicao.id, m.isElite);
        ctx.beginPath();
        ctx.arc(m.x, m.y, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Barra de HP
      const w = 36;
      const pct = Math.max(0, m.hpAtual / m.hpMaximo);
      ctx.fillStyle = '#11162a';
      ctx.fillRect(m.x - w / 2 - 1, m.y - 34, w + 2, 6);
      ctx.fillStyle = m.isElite ? '#ffd75e' : '#e8505b';
      ctx.fillRect(m.x - w / 2, m.y - 33, w * pct, 4);

      ctx.fillStyle = '#e8ecf8';
      ctx.font = 'bold 11px "Nunito Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(m.definicao.nome, m.x, m.y + 36);
    }

    // Animação curta de ataque
    if (estadoCaca.tickAtual - (estadoCaca.ultimoAtaqueTick ?? -10) <= 1) {
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(estadoCaca.jogadorX, estadoCaca.jogadorY);
      ctx.lineTo(estadoCaca.ultimoAlvoX, estadoCaca.ultimoAlvoY);
      ctx.stroke();
    }

    // Personagem com sprite da classe
    const spriteClasseId = resolverSpriteClasse(personagem.classe);
    const desenhouPlayer = desenharSprite(
      ctx,
      spriteClasseId,
      estadoCaca.jogadorX,
      estadoCaca.jogadorY,
      {
        flipX: estadoCaca.ultimoAlvoX < estadoCaca.jogadorX,
        alpha: estadoCaca.emCidade ? 0.65 : 1,
        agoraMs,
      }
    );

    if (!desenhouPlayer) {
      const visualClasse = obterVisualClasse(personagem.classe);
      ctx.fillStyle = estadoCaca.emCidade
        ? '#9aa6c8'
        : estadoCaca.sentado
          ? '#ffd75e'
          : visualClasse.cor;
      desenharFormaClasse(
        ctx,
        estadoCaca.jogadorX,
        estadoCaca.jogadorY,
        visualClasse.forma
      );
    }

    ctx.fillStyle = '#fbf6ea';
    ctx.font = 'bold 12px "Pixelify Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      estadoCaca.sentado ? `${personagem.nome} (Sentado)` : personagem.nome,
      estadoCaca.jogadorX,
      estadoCaca.jogadorY - 34
    );

    // Partículas elementais + números de dano flutuando (600ms)
    for (const ev of estadoCaca.eventosVisuais ?? []) {
      const deslocamentoY = (5 - ev.ticksRestantes) * 6;
      ctx.globalAlpha = Math.max(0.2, ev.ticksRestantes / 5);

      if (ev.tipo === 'skill' && ev.cor) {
        ctx.fillStyle = ev.cor;
        for (let p = 0; p < 4; p += 1) {
          const ang = (p * Math.PI) / 2 + (5 - ev.ticksRestantes) * 0.5;
          const px = ev.x + Math.cos(ang) * (8 + (5 - ev.ticksRestantes) * 3);
          const py =
            ev.y + 10 + Math.sin(ang) * (8 + (5 - ev.ticksRestantes) * 3);
          ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
        }
      }

      ctx.font =
        ev.tipo === 'critico' || ev.tipo === 'nivel'
          ? 'bold 18px "Pixelify Sans", system-ui, sans-serif'
          : 'bold 14px "Pixelify Sans", system-ui, sans-serif';
      ctx.fillStyle =
        ev.cor ??
        (ev.tipo === 'critico'
          ? '#ffd75e'
          : ev.tipo === 'cura'
            ? '#8fdc5a'
            : ev.tipo === 'nivel'
              ? '#b57cf0'
              : '#fbf6ea');
      ctx.textAlign = 'center';
      ctx.fillText(ev.texto, ev.x, ev.y - deslocamentoY);
      ctx.globalAlpha = 1;
    }
  }

  function render(): void {
    const { personagem, estadoCaca, configBot } = save;
    const elementoFocado = document.activeElement;
    const editandoInput =
      elementoFocado instanceof HTMLInputElement ||
      elementoFocado instanceof HTMLSelectElement;
    const idFocado = editandoInput ? elementoFocado.id : '';

    // Evita destruir inputs enquanto o usuário digita
    if (
      (abaAtiva === 'bot' ||
        abaAtiva === 'mochila' ||
        abaAtiva === 'enciclopedia' ||
        abaAtiva === 'mercado' ||
        abaAtiva === 'social' ||
        abaAtiva === 'conta') &&
      editandoInput
    ) {
      if (abaAtiva === 'bot') {
        atualizarTelemetriaBotAoVivo();
      }
      return;
    }

    const stats = calcularEstatisticas(personagem, save.diarioAbates);
    const classe = DEFINICOES_CLASSES[personagem.classe];
    const hpPct = Math.min(100, Math.round((personagem.hp / stats.hpMaximo) * 100));
    const spPct = Math.min(100, Math.round((personagem.sp / stats.spMaximo) * 100));
    const xpBasePct =
      personagem.xpBaseProximo > 0
        ? Math.min(100, Math.round((personagem.xpBase / personagem.xpBaseProximo) * 100))
        : 100;
    const xpClassePct =
      personagem.xpClasseProximo > 0
        ? Math.min(100, Math.round((personagem.xpClasse / personagem.xpClasseProximo) * 100))
        : 100;

    container.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'aurora-shell';

    const topbar = document.createElement('header');
    topbar.className = 'topbar';

    const title = document.createElement('h1');
    title.textContent = 'Reinos de Aurora';
    topbar.appendChild(title);

    const summary = document.createElement('div');
    summary.className = 'char-summary';

    const portraitBox = document.createElement('div');
    portraitBox.className = 'portrait-box';
    const portraitCanvas = document.createElement('canvas');
    portraitCanvas.width = 64;
    portraitCanvas.height = 64;
    portraitCanvas.className = 'portrait-canvas';
    const pCtx = portraitCanvas.getContext('2d');
    if (pCtx) {
      desenharSprite(pCtx, resolverSpriteClasse(personagem.classe), 32, 32, {
        escala: 4,
        sombra: false,
      });
    }
    portraitBox.appendChild(portraitCanvas);
    summary.appendChild(portraitBox);

    const nameInput = document.createElement('input');
    nameInput.id = 'input-nome-personagem';
    nameInput.className = 'name-input';
    nameInput.type = 'text';
    nameInput.maxLength = 20;
    nameInput.value = personagem.nome;
    nameInput.setAttribute('aria-label', 'Nome do personagem');
    nameInput.addEventListener('change', () => {
      personagem.nome = nameInput.value.trim() || 'Viajante';
      render();
    });
    summary.appendChild(nameInput);

    const badgeClasse = document.createElement('span');
    badgeClasse.className = 'class-pill';
    badgeClasse.style.color = corDaClasse(personagem.classe);
    badgeClasse.textContent = classe.nome;
    summary.appendChild(badgeClasse);

    const badgeCoroas = document.createElement('span');
    badgeCoroas.className = 'badge';
    badgeCoroas.innerHTML = `Coroas: <strong>${personagem.coroas}</strong>`;
    summary.appendChild(badgeCoroas);

    const btnSom = document.createElement('button');
    btnSom.type = 'button';
    btnSom.className = 'btn';
    btnSom.textContent = estaMudo() ? 'Mudo' : 'Som: ON';
    btnSom.addEventListener('click', () => {
      definirMudo(!estaMudo());
      render();
    });
    summary.appendChild(btnSom);

    const navTabs = document.createElement('nav');
    navTabs.className = 'nav-tabs';

    const btnTabCaca = document.createElement('button');
    btnTabCaca.type = 'button';
    btnTabCaca.className = abaAtiva === 'caca' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabCaca.textContent = 'Caça';
    btnTabCaca.addEventListener('click', () => {
      abaAtiva = 'caca';
      render();
    });

    const btnTabBot = document.createElement('button');
    btnTabBot.type = 'button';
    btnTabBot.className = abaAtiva === 'bot' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabBot.textContent = configBot.ligado ? 'Bot (ON)' : 'Bot';
    btnTabBot.addEventListener('click', () => {
      abaAtiva = 'bot';
      render();
    });

    const btnTabMochila = document.createElement('button');
    btnTabMochila.type = 'button';
    btnTabMochila.className =
      abaAtiva === 'mochila' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabMochila.textContent = 'Mochila';
    btnTabMochila.addEventListener('click', () => {
      abaAtiva = 'mochila';
      render();
    });

    const btnTabCidade = document.createElement('button');
    btnTabCidade.type = 'button';
    btnTabCidade.className =
      abaAtiva === 'cidade' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabCidade.textContent = 'Cidade';
    btnTabCidade.addEventListener('click', () => {
      abaAtiva = 'cidade';
      render();
    });

    const btnTabSkills = document.createElement('button');
    btnTabSkills.type = 'button';
    btnTabSkills.className =
      abaAtiva === 'skills' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabSkills.textContent = `Habilidades (${personagem.pontosHabilidadeLivres})`;
    btnTabSkills.addEventListener('click', () => {
      abaAtiva = 'skills';
      render();
    });

    const btnTabCartas = document.createElement('button');
    btnTabCartas.type = 'button';
    btnTabCartas.className =
      abaAtiva === 'cartas' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabCartas.textContent = 'Cartas';
    btnTabCartas.addEventListener('click', () => {
      abaAtiva = 'cartas';
      render();
    });

    const btnTabEnciclopedia = document.createElement('button');
    btnTabEnciclopedia.type = 'button';
    btnTabEnciclopedia.className =
      abaAtiva === 'enciclopedia' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabEnciclopedia.textContent = 'Enciclopédia';
    btnTabEnciclopedia.addEventListener('click', () => {
      abaAtiva = 'enciclopedia';
      render();
    });

    const btnTabMercado = document.createElement('button');
    btnTabMercado.type = 'button';
    btnTabMercado.className =
      abaAtiva === 'mercado' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabMercado.textContent = 'Mercado & Rank';
    btnTabMercado.addEventListener('click', () => {
      abaAtiva = 'mercado';
      void carregarDadosMercadoRanking(estadoMercadoUi, render);
      render();
    });

    const btnTabSocial = document.createElement('button');
    btnTabSocial.type = 'button';
    btnTabSocial.className =
      abaAtiva === 'social' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabSocial.textContent = 'Social';
    btnTabSocial.addEventListener('click', () => {
      abaAtiva = 'social';
      void carregarDadosSocial(estadoSocialUi, render);
      render();
    });

    const btnTabAnalise = document.createElement('button');
    btnTabAnalise.type = 'button';
    btnTabAnalise.className =
      abaAtiva === 'analise' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabAnalise.textContent = 'Análise';
    btnTabAnalise.addEventListener('click', () => {
      abaAtiva = 'analise';
      render();
    });

    const btnTabConta = document.createElement('button');
    btnTabConta.type = 'button';
    btnTabConta.className =
      abaAtiva === 'conta' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabConta.textContent = estadoNuvemUi.usuario ? 'Conta (ON)' : 'Conta';
    btnTabConta.addEventListener('click', () => {
      abaAtiva = 'conta';
      render();
    });

    const btnTabVip = document.createElement('button');
    btnTabVip.type = 'button';
    btnTabVip.className =
      abaAtiva === 'vip' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabVip.textContent = save.isVip ? 'VIP (Ativo)' : 'VIP';
    btnTabVip.addEventListener('click', () => {
      abaAtiva = 'vip';
      render();
    });

    const btnTabFicha = document.createElement('button');
    btnTabFicha.type = 'button';
    btnTabFicha.className = abaAtiva === 'ficha' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabFicha.textContent = `Ficha (${personagem.pontosAtributoLivres} pts)`;
    btnTabFicha.addEventListener('click', () => {
      abaAtiva = 'ficha';
      render();
    });

    const btnTabCreditos = document.createElement('button');
    btnTabCreditos.type = 'button';
    btnTabCreditos.className =
      abaAtiva === 'creditos' ? 'btn btn-tab active' : 'btn btn-tab';
    btnTabCreditos.textContent = 'Créditos';
    btnTabCreditos.addEventListener('click', () => {
      abaAtiva = 'creditos';
      render();
    });

    navTabs.append(
      btnTabCaca,
      btnTabBot,
      btnTabMochila,
      btnTabCidade,
      btnTabSkills,
      btnTabCartas,
      btnTabEnciclopedia,
      btnTabMercado,
      btnTabSocial,
      btnTabAnalise,
      btnTabVip,
      btnTabConta,
      btnTabFicha,
      btnTabCreditos
    );

    if (debugAtivo) {
      const btnTabDebug = document.createElement('button');
      btnTabDebug.type = 'button';
      btnTabDebug.className =
        abaAtiva === 'debug' ? 'btn btn-tab active' : 'btn btn-tab';
      btnTabDebug.textContent = estadoDebugUi.velocidade10x
        ? 'Debug (10x)'
        : 'Debug';
      btnTabDebug.addEventListener('click', () => {
        abaAtiva = 'debug';
        render();
      });
      navTabs.appendChild(btnTabDebug);
    }
    summary.appendChild(navTabs);

    topbar.appendChild(summary);
    shell.appendChild(topbar);

    // Vitals
    const vitals = document.createElement('section');
    vitals.className = 'vitals-grid';
    vitals.innerHTML = `
      <div class="vital-card">
        <div class="vital-head"><span>HP</span><strong>${personagem.hp} / ${stats.hpMaximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>SP</span><strong>${personagem.sp} / ${stats.spMaximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-sp" style="width:${spPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>XP Base (Nv. ${personagem.nivelBase}/99)</span><strong>${personagem.xpBase} / ${personagem.xpBaseProximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-xp" style="width:${xpBasePct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>XP Classe (Nv. ${personagem.nivelClasse}/${classe.nivelClasseMaximo})</span><strong>${personagem.xpClasse} / ${personagem.xpClasseProximo}</strong></div>
        <div class="bar-track"><div class="bar-fill bar-job" style="width:${xpClassePct}%"></div></div>
      </div>
    `;
    shell.appendChild(vitals);

    // Barra de atalhos fixa (sem sobrepor janelas)
    const hotbar = document.createElement('section');
    hotbar.className = 'hotbar';
    hotbar.innerHTML = `<span class="hotbar-label">Atalhos:</span>`;

    const btnAtalhoCaca = document.createElement('button');
    btnAtalhoCaca.type = 'button';
    btnAtalhoCaca.className = estadoCaca.cacando ? 'btn btn-tab active' : 'btn';
    btnAtalhoCaca.textContent = estadoCaca.cacando ? 'Parar Caça' : 'Caçar';
    btnAtalhoCaca.addEventListener('click', () => {
      alternarCaca(personagem, estadoCaca, configBot, save.analise, Date.now());
      despacharAcaoServidor({
        tipo: 'alternar_caca',
        ligar: estadoCaca.cacando,
      });
      render();
    });

    const btnAtalhoBot = document.createElement('button');
    btnAtalhoBot.type = 'button';
    btnAtalhoBot.className = 'btn';
    btnAtalhoBot.textContent = 'Config. Bot';
    btnAtalhoBot.addEventListener('click', () => {
      abaAtiva = 'bot';
      render();
    });

    const btnAtalhoMochila = document.createElement('button');
    btnAtalhoMochila.type = 'button';
    btnAtalhoMochila.className = 'btn';
    btnAtalhoMochila.textContent = `Poções (${estadoCaca.pocoesHp} HP · ${estadoCaca.pocoesSp} SP)`;
    btnAtalhoMochila.addEventListener('click', () => {
      abaAtiva = 'mochila';
      render();
    });

    const btnAtalhoCidade = document.createElement('button');
    btnAtalhoCidade.type = 'button';
    btnAtalhoCidade.className = 'btn';
    btnAtalhoCidade.textContent = 'Loja / Refino';
    btnAtalhoCidade.addEventListener('click', () => {
      abaAtiva = 'cidade';
      render();
    });

    hotbar.append(
      btnAtalhoCaca,
      btnAtalhoBot,
      btnAtalhoMochila,
      btnAtalhoCidade
    );
    shell.appendChild(hotbar);

    if (save.trilhaMissao === null) {
      const trilhaBanner = document.createElement('section');
      trilhaBanner.className = 'tooltip-box';
      trilhaBanner.innerHTML = `
        <div class="tooltip-title">Como você quer jogar sua jornada? (Você pode trocar depois em Enciclopédia &gt; Missões)</div>
      `;
      const btnsEscolha = document.createElement('div');
      btnsEscolha.className = 'slot-buttons';

      const bHist = document.createElement('button');
      bHist.type = 'button';
      bHist.className = 'btn btn-tab active';
      bHist.textContent = 'Com história';
      bHist.addEventListener('click', () => {
        save.trilhaMissao = 'com-historia';
        render();
      });

      const bDir = document.createElement('button');
      bDir.type = 'button';
      bDir.className = 'btn';
      bDir.textContent = 'Direto ao ponto';
      bDir.addEventListener('click', () => {
        save.trilhaMissao = 'direto-ao-ponto';
        render();
      });

      btnsEscolha.append(bHist, bDir);
      trilhaBanner.appendChild(btnsEscolha);
      shell.appendChild(trilhaBanner);
    }

    if (estadoCaca.destaqueCarta) {
      const cardBanner = document.createElement('section');
      cardBanner.className = 'tooltip-box';
      cardBanner.style.borderColor = '#f5b942';
      cardBanner.innerHTML = `
        <div class="panel-header" style="border-bottom-color: rgba(245, 185, 66, 0.3)">
          <span class="tooltip-title" style="color: #f5b942">Carta Rara Encontrada! ${estadoCaca.destaqueCarta.nome}</span>
          <button type="button" class="btn" id="btn-fechar-destaque-carta">Fechar</button>
        </div>
        <div>${estadoCaca.destaqueCarta.efeitoDescricao}</div>
      `;
      shell.appendChild(cardBanner);
    }

    if (resumoDormir) {
      const resumoCard = document.createElement('section');
      resumoCard.className = 'tooltip-box';
      resumoCard.innerHTML = `
        <div class="panel-header" style="border-bottom-color: rgba(77, 208, 225, 0.3)">
          <span class="tooltip-title">Resumo do Modo Dormir — ${resumoDormir.mapaNome} (${resumoDormir.duracaoMinutos} min / máx ${resumoDormir.limiteHoras}h)</span>
          <button type="button" class="btn" id="btn-fechar-resumo-dormir">Fechar</button>
        </div>
        <div class="tooltip-deltas">
          <span class="delta-chip">+${resumoDormir.xpBaseGanho} XP Base</span>
          <span class="delta-chip">+${resumoDormir.xpClasseGanho} XP Classe</span>
          ${
            resumoDormir.niveisBaseGanhos > 0
              ? `<span class="delta-chip">+${resumoDormir.niveisBaseGanhos} Nível Base!</span>`
              : ''
          }
          ${
            resumoDormir.niveisClasseGanhos > 0
              ? `<span class="delta-chip">+${resumoDormir.niveisClasseGanhos} Nível Classe!</span>`
              : ''
          }
        </div>
      `;
      shell.appendChild(resumoCard);
    }

    const contentHost = document.createElement('main');
    if (abaAtiva === 'ficha') {
      renderizarConteudoFicha(
        contentHost,
        personagem,
        estadoFicha,
        render,
        save.isVip
      );
    } else if (abaAtiva === 'mochila') {
      renderizarMochila(
        contentHost,
        personagem,
        estadoMochilaUi,
        render,
        save.armazem,
        save.isVip
      );
    } else if (abaAtiva === 'cidade') {
      renderizarCidade(
        contentHost,
        personagem,
        estadoCaca,
        estadoCidadeUi,
        render
      );
    } else if (abaAtiva === 'skills') {
      renderizarHabilidades(
        contentHost,
        personagem,
        configBot,
        estadoSkillsUi,
        render
      );
    } else if (abaAtiva === 'cartas') {
      renderizarCartas(contentHost, personagem, estadoCartasUi, render);
    } else if (abaAtiva === 'enciclopedia') {
      renderizarEnciclopedia(
        contentHost,
        save,
        estadoEnciclopediaUi,
        render
      );
    } else if (abaAtiva === 'mercado') {
      renderizarMercadoRanking(
        contentHost,
        save,
        estadoNuvemUi,
        estadoMercadoUi,
        render
      );
    } else if (abaAtiva === 'social') {
      renderizarSocial(contentHost, save, estadoSocialUi, render);
    } else if (abaAtiva === 'vip') {
      renderizarVip(contentHost, save, estadoNuvemUi, estadoVipUi, render);
    } else if (abaAtiva === 'analise') {
      renderizarAnalise(
        contentHost,
        save,
        estadoAnaliseUi,
        render,
        () => salvarJogoLocal(save),
        () => {
          apagarSaveLocal();
          save = criarSavePadrao();
          resumoDormir = null;
          estadoBotUi = criarEstadoBotUi(
            save.configBot,
            save.estadoCaca.mapaAtualId
          );
          abaAtiva = 'caca';
          render();
        },
        (resumo) => {
          resumoDormir = resumo;
        }
      );
    } else if (abaAtiva === 'conta') {
      renderizarContaNuvem(
        contentHost,
        save,
        estadoNuvemUi,
        render,
        (novoSave, characterId) => {
          save = novoSave;
          estadoNuvemUi.personagemAtivoId = characterId;
          estadoNuvemUi.mensagem = `Personagem "${save.personagem.nome}" carregado da nuvem.`;
          estadoNuvemUi.erro = false;
          estadoBotUi = criarEstadoBotUi(
            save.configBot,
            save.estadoCaca.mapaAtualId
          );
          salvarJogoLocal(save);
          render();
        }
      );
    } else if (abaAtiva === 'bot') {
      renderizarConfiguracaoBot(
        contentHost,
        personagem,
        estadoCaca,
        configBot,
        estadoBotUi,
        render,
        () => {
          abaAtiva = 'caca';
          render();
        }
      );
    } else if (abaAtiva === 'creditos') {
      const credPanel = document.createElement('section');
      credPanel.className = 'panel';
      credPanel.innerHTML = `
        <div class="panel-header"><h2>Créditos — Reinos de Aurora</h2></div>
        <div class="tooltip-box">
          <div class="tooltip-title">Arte, Sprites, Ícones e Tipografia</div>
          <div>Sprites 16x16 de classes, monstros e tiles: arte original de Reinos de Aurora (paleta de 26 cores, contorno #1a1426).</div>
          <div>Ícones de itens e habilidades: ícones vetoriais gerados para o projeto com colorização por raridade e elemento.</div>
          <div>Fontes: Pixelify Sans e Nunito Sans (Google Fonts).</div>
        </div>
      `;
      contentHost.appendChild(credPanel);
    } else if (abaAtiva === 'debug' && debugAtivo) {
      renderizarPainelDebug(
        contentHost,
        personagem,
        estadoCaca,
        configBot,
        estadoDebugUi,
        render
      );
    } else {
      renderizarTelaCaca(contentHost);
    }
    shell.appendChild(contentHost);
    container.appendChild(shell);

    const btnFecharResumo = document.getElementById('btn-fechar-resumo-dormir');
    btnFecharResumo?.addEventListener('click', () => {
      resumoDormir = null;
      render();
    });

    const btnFecharCarta = document.getElementById('btn-fechar-destaque-carta');
    btnFecharCarta?.addEventListener('click', () => {
      estadoCaca.destaqueCarta = null;
      render();
    });

    if (idFocado === 'input-nome-personagem') {
      const novoInput = document.getElementById(
        'input-nome-personagem'
      ) as HTMLInputElement | null;
      novoInput?.focus();
    }
  }

  function atualizarTelemetriaBotAoVivo(): void {
    const { estadoCaca } = save;
    const liveAcao = document.getElementById('bot-live-acao');
    if (liveAcao) {
      liveAcao.textContent = estadoCaca.acaoAtualBot;
    }
    const liveCont = document.getElementById('bot-live-contadores');
    if (liveCont) {
      liveCont.innerHTML = `
        <div class="stat-item"><span>Abates na sessão</span><strong>${estadoCaca.contadoresSessao.abates}</strong></div>
        <div class="stat-item"><span>Poções HP usadas</span><strong>${estadoCaca.contadoresSessao.pocoesHpUsadas}</strong></div>
        <div class="stat-item"><span>Poções SP usadas</span><strong>${estadoCaca.contadoresSessao.pocoesSpUsadas}</strong></div>
        <div class="stat-item"><span>Itens coletados</span><strong>${estadoCaca.contadoresSessao.itensColetados}</strong></div>
        <div class="stat-item"><span>Idas à cidade</span><strong>${estadoCaca.contadoresSessao.idasCidade}</strong></div>
        <div class="stat-item"><span>Poções atuais</span><strong>${estadoCaca.pocoesHp} HP · ${estadoCaca.pocoesSp} SP</strong></div>
      `;
    }
  }

  function renderizarTelaCaca(host: HTMLElement): void {
    const { personagem, estadoCaca, configBot } = save;
    const mapaAtual = buscarMapaPorId(estadoCaca.mapaAtualId);
    const grid = document.createElement('div');
    grid.className = 'sheet-grid';

    const huntPanel = document.createElement('section');
    huntPanel.className = 'panel';

    const progressoElite = estadoCaca.monstrosComunsMortos % 100;
    const pesoPct = Math.round(
      (estadoCaca.pesoAtual / estadoCaca.pesoMaximo) * 100
    );

    huntPanel.innerHTML = `
      <div class="panel-header">
        <h2>${estadoCaca.acaoAtualBot}</h2>
        <span class="points-pill">Elite: ${progressoElite}/100 · Peso: ${pesoPct}%</span>
      </div>
    `;

    // Mapa 2D visível
    const canvas = document.createElement('canvas');
    canvas.width = MAPA_LARGURA;
    canvas.height = MAPA_ALTURA;
    canvas.className = 'map-canvas';
    desenharMapa2D(canvas);
    huntPanel.appendChild(canvas);

    // Recuperação ou Alvo atual
    if (estadoCaca.ticksRecuperacaoRestantes > 0) {
      const pctRec = Math.round(
        ((TICKS_RECUPERACAO_MORTE - estadoCaca.ticksRecuperacaoRestantes) /
          TICKS_RECUPERACAO_MORTE) *
          100
      );
      const recBox = document.createElement('div');
      recBox.className = 'monster-box';
      recBox.innerHTML = `
        <div class="monster-head">
          <strong>Recuperando forças na cidade...</strong>
          <span>${pctRec}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill bar-job" style="width:${pctRec}%"></div></div>
      `;
      huntPanel.appendChild(recBox);
    }

    const btnRow = document.createElement('div');
    btnRow.className = 'hunt-actions';

    const btnHunt = document.createElement('button');
    btnHunt.type = 'button';
    btnHunt.className = estadoCaca.cacando
      ? 'btn btn-hunt active'
      : 'btn btn-hunt';
    btnHunt.disabled = estadoCaca.ticksRecuperacaoRestantes > 0;
    btnHunt.textContent = estadoCaca.cacando
      ? 'Desligar Bot de Caça'
      : 'Ligar Bot de Caça';
    btnHunt.addEventListener('click', () => {
      alternarCaca(personagem, estadoCaca, configBot, save.analise, Date.now());
      despacharAcaoServidor({
        tipo: 'alternar_caca',
        ligar: estadoCaca.cacando,
      });
      render();
    });

    const btnConfig = document.createElement('button');
    btnConfig.type = 'button';
    btnConfig.className = 'btn';
    btnConfig.textContent = 'Configuração do bot';
    btnConfig.addEventListener('click', () => {
      abaAtiva = 'bot';
      render();
    });

    btnRow.append(btnHunt, btnConfig);
    huntPanel.appendChild(btnRow);

    const drops = Object.values(estadoCaca.itensColetados);
    if (drops.length > 0) {
      const dropsBox = document.createElement('div');
      dropsBox.className = 'drops-box';
      dropsBox.innerHTML = `<div class="drops-title">Mochila temporária (${estadoCaca.pocoesHp} Poções HP · ${estadoCaca.pocoesSp} Poções SP)</div>`;
      const chips = document.createElement('div');
      chips.className = 'tooltip-deltas';
      for (const item of drops) {
        const chip = document.createElement('span');
        chip.className = 'delta-chip';
        chip.textContent = `${item.nome} x${item.quantidade}`;
        chips.appendChild(chip);
      }
      dropsBox.appendChild(chips);
      huntPanel.appendChild(dropsBox);
    }

    const logBox = document.createElement('div');
    logBox.className = 'combat-log';
    for (const linha of estadoCaca.logCombate.slice(0, 8)) {
      const p = document.createElement('div');
      p.className = 'log-line';
      p.textContent = linha;
      logBox.appendChild(p);
    }
    huntPanel.appendChild(logBox);
    grid.appendChild(huntPanel);

    // Right: 4 Maps
    const mapsPanel = document.createElement('section');
    mapsPanel.className = 'panel';
    mapsPanel.innerHTML = `
      <div class="panel-header">
        <h2>Mapas de Caça (${mapaAtual.nome})</h2>
      </div>
    `;

    const mapsList = document.createElement('div');
    mapsList.className = 'maps-list';

    for (const mapa of MAPAS) {
      const desbloqueado = personagem.nivelBase >= mapa.nivelMinimo;
      const selecionado = mapa.id === estadoCaca.mapaAtualId;
      const risco = calcularRiscoMapa(personagem, mapa);
      const classeRisco =
        risco === 'Seguro'
          ? 'risk-safe'
          : risco === 'Cuidado'
            ? 'risk-warn'
            : 'risk-danger';

      const card = document.createElement('div');
      card.className = selecionado ? 'map-card selected' : 'map-card';

      const monstrosResumo = mapa.monstros
        .map((m) => `${m.nome} (Nv.${m.nivel})`)
        .join(' · ');

      const head = document.createElement('div');
      head.className = 'map-head';
      head.innerHTML = `
        <div>
          <strong>${mapa.nome}</strong>
          <span class="map-req">Nv. ${mapa.nivelMinimo}+</span>
        </div>
        <span class="risk-badge ${classeRisco}">${risco}</span>
      `;

      const thumb = document.createElement('canvas');
      thumb.width = 240;
      thumb.height = 68;
      thumb.className = 'map-thumb';
      desenharMiniaturaMapa(thumb, mapa);

      const desc = document.createElement('p');
      desc.className = 'map-desc';
      desc.textContent = `${mapa.descricao} Monstros: ${monstrosResumo}.`;

      const btnSelect = document.createElement('button');
      btnSelect.type = 'button';
      btnSelect.className = 'btn';
      btnSelect.disabled = !desbloqueado || selecionado;
      btnSelect.textContent = !desbloqueado
        ? `Bloqueado (Nv. ${mapa.nivelMinimo})`
        : selecionado
          ? 'Selecionado'
          : 'Ir para este mapa';
      btnSelect.addEventListener('click', () => {
        selecionarMapa(personagem, estadoCaca, mapa.id);
        despacharAcaoServidor({ tipo: 'trocar_mapa', mapaId: mapa.id });
        render();
      });

      card.append(head, thumb, desc, btnSelect);
      mapsList.appendChild(card);
    }

    mapsPanel.appendChild(mapsList);
    grid.appendChild(mapsPanel);
    host.appendChild(grid);
  }

  render();

  window.setInterval(() => {
    const cartaAntes = save.estadoCaca.destaqueCarta?.cartaId ?? null;
    const passos = debugAtivo && estadoDebugUi.velocidade10x ? 10 : 1;
    const agoraMs = Date.now();
    for (let i = 0; i < passos; i += 1) {
      processarTickCombate(
        save.personagem,
        save.estadoCaca,
        save.configBot,
        save.analise,
        agoraMs + i * DURACAO_TICK_MS,
        save.diarioAbates,
        save.isVip
      );
    }

    // Detecta dano e morte de monstros para flash branco (100ms) e fade (300ms)
    for (const m of save.estadoCaca.monstrosNoMapa) {
      const prevHp = hpAnteriorMonstros.get(m.uid);
      if (prevHp !== undefined && m.hpAtual < prevHp) {
        if (m.vivo) {
          flashMonstroAteMs.set(m.uid, agoraMs + 100);
        } else {
          monstrosMorrendo.push({
            uid: m.uid,
            spriteId: m.definicao.sprite ?? m.definicao.id,
            x: m.x,
            y: m.y,
            morreuEmMs: agoraMs,
          });
        }
      }
      if (m.vivo) {
        hpAnteriorMonstros.set(m.uid, m.hpAtual);
      } else {
        hpAnteriorMonstros.delete(m.uid);
      }
    }

    for (const ev of save.estadoCaca.eventosVisuais ?? []) {
      if (ev.id <= ultimoEventoSomId) continue;
      ultimoEventoSomId = ev.id;
      if (ev.tipo === 'critico') tocarSomCritico();
      else if (ev.tipo === 'nivel') tocarSomNivel();
      else if (ev.tipo === 'dano' || ev.tipo === 'skill') tocarSomAtaque();
    }
    if (
      save.estadoCaca.destaqueCarta &&
      save.estadoCaca.destaqueCarta.cartaId !== cartaAntes
    ) {
      tocarSomLoot();
      registrarAnuncioCartaLocal(
        estadoSocialUi,
        save.personagem.nome,
        save.estadoCaca.destaqueCarta.nome
      );
      if (estadoNuvemUi.usuario) {
        void enviarMensagemChatNuvem(
          'global',
          'Anúncio',
          `${save.personagem.nome} encontrou ${save.estadoCaca.destaqueCarta.nome}!`
        );
      }
    }

    render();
  }, DURACAO_TICK_MS);

  // Auto-save local a cada 10 segundos e ao fechar a aba
  window.setInterval(() => {
    salvarJogoLocal(save);
  }, 10000);

  // Sincronização autoritativa no servidor a cada 60 segundos
  window.setInterval(() => {
    if (estadoNuvemUi.usuario && estadoNuvemUi.personagemAtivoId) {
      const charId = estadoNuvemUi.personagemAtivoId;
      void enviarAcaoServidor(charId, { tipo: 'sincronizar' }).then((resp) => {
        if (resp) {
          save = resp.save;
          estadoNuvemUi.ultimoSyncTexto = `Servidor: ${new Date().toLocaleTimeString(
            'pt-BR'
          )}`;
          salvarJogoLocal(save);
          render();
          return;
        }
        void sincronizarPersonagemNuvem(charId, save).then((res) => {
          if (res.sucesso) {
            estadoNuvemUi.ultimoSyncTexto = `Sync: ${new Date().toLocaleTimeString(
              'pt-BR'
            )}`;
          }
        });
      });
    }
  }, 60000);

  window.addEventListener('beforeunload', () => {
    salvarJogoLocal(save);
  });

  void atualizarEstadoNuvem(estadoNuvemUi, render);
  assinarChatRealtime((msg) => {
    estadoSocialUi.mensagensPorCanal[msg.canal].push(msg);
    if (estadoSocialUi.mensagensPorCanal[msg.canal].length > 40) {
      estadoSocialUi.mensagensPorCanal[msg.canal].shift();
    }
    if (abaAtiva === 'social') {
      render();
    }
  });
}
