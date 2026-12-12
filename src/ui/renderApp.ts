import type { AcaoJogo } from '../game/actions';
import {
  DURACAO_TICK_MS,
  TAMANHO_CELULA,
  TICKS_RECUPERACAO_MORTE,
  alternarCaca,
  calcularRiscoMapa,
  moverJogadorParaCelula,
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
  iniciarAtlas,
  obterUrlSpriteVetor,
  resolverSpriteClasse,
} from './art/atlas';
import {
  MUNDO_VIEW_H,
  MUNDO_VIEW_W,
  RenderizadorMapa60fps,
} from './art/mapRenderer';
import { carregarRigs } from './art/rig';
import { carregarSpritesheets8Dir } from './art/spritesheet8Dir';
import {
  criarEstadoRigStudioUi,
  renderizarEstudioRig,
} from './renderRigStudio';
import { corDaClasse } from './art/skillIcons';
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
  const rigStudioAtivo =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('rig');
  const estadoDebugUi: EstadoDebugUi = criarEstadoDebugUi();
  let mostrandoRigStudio = rigStudioAtivo;
  const estadoRigStudioUi = criarEstadoRigStudioUi();

  let ultimoEventoSomId = 0;
  let ultimasLinhasLog: string[] = [];
  const renderizadorMapa = new RenderizadorMapa60fps();
  const canvasMapa = document.createElement('canvas');
  canvasMapa.width = MUNDO_VIEW_W;
  canvasMapa.height = MUNDO_VIEW_H;
  canvasMapa.className = 'map-canvas';

  function ajustarTamanhoCanvasMapa(): void {
    const pai = canvasMapa.parentElement;
    if (!pai) return;
    const estilo = window.getComputedStyle(pai);
    const padX =
      (parseFloat(estilo.paddingLeft) || 0) +
      (parseFloat(estilo.paddingRight) || 0);
    const larguraCss = Math.max(320, Math.floor(pai.clientWidth - padX));
    const alturaCss = Math.round((larguraCss * MUNDO_VIEW_H) / MUNDO_VIEW_W);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const wFis = Math.round(larguraCss * dpr);
    const hFis = Math.round(alturaCss * dpr);
    if (canvasMapa.width !== wFis || canvasMapa.height !== hFis) {
      canvasMapa.width = wFis;
      canvasMapa.height = hFis;
    }
    canvasMapa.style.width = `${larguraCss}px`;
    canvasMapa.style.height = `${alturaCss}px`;
  }

  window.addEventListener('resize', ajustarTamanhoCanvasMapa);
  void carregarRigs(import.meta.env.BASE_URL + 'assets/rig/');
  void carregarSpritesheets8Dir(import.meta.env.BASE_URL + 'assets/personagens/');

  canvasMapa.addEventListener('click', (ev) => {
    if (save.estadoCaca.cacando || save.configBot.ligado) return;
    const rect = canvasMapa.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scaleX = MUNDO_VIEW_W / rect.width;
    const scaleY = MUNDO_VIEW_H / rect.height;
    const viewX = (ev.clientX - rect.left) * scaleX;
    const viewY = (ev.clientY - rect.top) * scaleY;
    const { camX, camY } = renderizadorMapa.obterCamera();
    const celX = Math.floor((viewX + camX) / TAMANHO_CELULA);
    const celY = Math.floor((viewY + camY) / TAMANHO_CELULA);
    moverJogadorParaCelula(save.estadoCaca, celX, celY);
  });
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

  function render(): void {
    if (mostrandoRigStudio) {
      renderizarEstudioRig(container, estadoRigStudioUi, () => {
        mostrandoRigStudio = false;
        render();
      });
      return;
    }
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
    const portraitImg = document.createElement('img');
    portraitImg.src = obterUrlSpriteVetor(resolverSpriteClasse(personagem.classe));
    portraitImg.alt = classe.nome;
    portraitImg.className = 'portrait-img';
    portraitBox.appendChild(portraitImg);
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
    badgeCoroas.innerHTML = `Coroas: <strong id="hud-coroas">${personagem.coroas}</strong>`;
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
        <div class="vital-head"><span>HP</span><strong id="hud-hp-text">${personagem.hp} / ${stats.hpMaximo}</strong></div>
        <div class="bar-track"><div id="hud-hp-bar" class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span>SP</span><strong id="hud-sp-text">${personagem.sp} / ${stats.spMaximo}</strong></div>
        <div class="bar-track"><div id="hud-sp-bar" class="bar-fill bar-sp" style="width:${spPct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span id="hud-xp-base-label">XP Base (Nv. ${personagem.nivelBase}/99)</span><strong id="hud-xp-base-text">${personagem.xpBase} / ${personagem.xpBaseProximo}</strong></div>
        <div class="bar-track"><div id="hud-xp-base-bar" class="bar-fill bar-xp" style="width:${xpBasePct}%"></div></div>
      </div>
      <div class="vital-card">
        <div class="vital-head"><span id="hud-xp-classe-label">XP Classe (Nv. ${personagem.nivelClasse}/${classe.nivelClasseMaximo})</span><strong id="hud-xp-classe-text">${personagem.xpClasse} / ${personagem.xpClasseProximo}</strong></div>
        <div class="bar-track"><div id="hud-xp-classe-bar" class="bar-fill bar-job" style="width:${xpClassePct}%"></div></div>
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
    btnAtalhoMochila.id = 'hud-btn-pocoes';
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
          <div>Arte vetorial (SVGs de classes, monstros, mapas e props): arte original de Reinos de Aurora.</div>
          <div>Ícones de itens e habilidades: ícones vetoriais gerados para o projeto com colorização por raridade e elemento.</div>
          <div>Fontes: Nunito e Nunito Sans (Google Fonts).</div>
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
        <h2 id="hud-acao-bot">${estadoCaca.acaoAtualBot}</h2>
        <span id="hud-elite-peso" class="points-pill">Elite: ${progressoElite}/100 · Peso: ${pesoPct}%</span>
      </div>
    `;

    // Mapa 2D visível (canvas vetorial com DPR e zoom ~480x270)
    huntPanel.appendChild(canvasMapa);
    window.requestAnimationFrame(() => {
      ajustarTamanhoCanvasMapa();
      renderizadorMapa.desenhar(
        canvasMapa,
        personagem,
        estadoCaca,
        1,
        performance.now()
      );
    });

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
          <span id="hud-rec-pct-text">${pctRec}%</span>
        </div>
        <div class="bar-track"><div id="hud-rec-bar" class="bar-fill bar-job" style="width:${pctRec}%"></div></div>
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
    const dropsBox = document.createElement('div');
    dropsBox.id = 'hud-mochila-temp';
    dropsBox.className = 'drops-box';
    dropsBox.style.display = drops.length > 0 ? '' : 'none';
    const dropsTitle = document.createElement('div');
    dropsTitle.id = 'hud-mochila-temp-titulo';
    dropsTitle.className = 'drops-title';
    dropsTitle.textContent = `Mochila temporária (${estadoCaca.pocoesHp} Poções HP · ${estadoCaca.pocoesSp} Poções SP)`;
    const chips = document.createElement('div');
    chips.id = 'hud-mochila-temp-chips';
    chips.className = 'tooltip-deltas';
    for (const item of drops) {
      const chip = document.createElement('span');
      chip.className = 'delta-chip';
      chip.dataset.itemId = item.itemId;
      chip.textContent = `${item.nome} x${item.quantidade}`;
      chips.appendChild(chip);
    }
    dropsBox.append(dropsTitle, chips);
    huntPanel.appendChild(dropsBox);

    const logBox = document.createElement('div');
    logBox.id = 'hud-combat-log';
    logBox.className = 'combat-log';
    ultimasLinhasLog = estadoCaca.logCombate.slice(0, 8);
    for (const linha of ultimasLinhasLog) {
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
        renderizadorMapa.limparParaNovoMapa();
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

  function atualizarHud(): void {
    const { personagem, estadoCaca } = save;
    const stats = calcularEstatisticas(personagem);
    const classe = DEFINICOES_CLASSES[personagem.classe];

    const hpPct = Math.min(100, Math.round((personagem.hp / stats.hpMaximo) * 100));
    const spPct = Math.min(100, Math.round((personagem.sp / stats.spMaximo) * 100));
    const xpBasePct = Math.min(
      100,
      Math.round((personagem.xpBase / personagem.xpBaseProximo) * 100)
    );
    const xpClassePct = Math.min(
      100,
      Math.round((personagem.xpClasse / personagem.xpClasseProximo) * 100)
    );

    const coroasEl = document.getElementById('hud-coroas');
    if (coroasEl) coroasEl.textContent = String(personagem.coroas);

    const hpText = document.getElementById('hud-hp-text');
    if (hpText) hpText.textContent = `${personagem.hp} / ${stats.hpMaximo}`;
    const hpBar = document.getElementById('hud-hp-bar');
    if (hpBar) hpBar.style.width = `${hpPct}%`;

    const spText = document.getElementById('hud-sp-text');
    if (spText) spText.textContent = `${personagem.sp} / ${stats.spMaximo}`;
    const spBar = document.getElementById('hud-sp-bar');
    if (spBar) spBar.style.width = `${spPct}%`;

    const xpBaseLabel = document.getElementById('hud-xp-base-label');
    if (xpBaseLabel) {
      xpBaseLabel.textContent = `XP Base (Nv. ${personagem.nivelBase}/99)`;
    }
    const xpBaseText = document.getElementById('hud-xp-base-text');
    if (xpBaseText) {
      xpBaseText.textContent = `${personagem.xpBase} / ${personagem.xpBaseProximo}`;
    }
    const xpBaseBar = document.getElementById('hud-xp-base-bar');
    if (xpBaseBar) xpBaseBar.style.width = `${xpBasePct}%`;

    const xpClasseLabel = document.getElementById('hud-xp-classe-label');
    if (xpClasseLabel) {
      xpClasseLabel.textContent = `XP Classe (Nv. ${personagem.nivelClasse}/${classe.nivelClasseMaximo})`;
    }
    const xpClasseText = document.getElementById('hud-xp-classe-text');
    if (xpClasseText) {
      xpClasseText.textContent = `${personagem.xpClasse} / ${personagem.xpClasseProximo}`;
    }
    const xpClasseBar = document.getElementById('hud-xp-classe-bar');
    if (xpClasseBar) xpClasseBar.style.width = `${xpClassePct}%`;

    const btnPocoes = document.getElementById('hud-btn-pocoes');
    if (btnPocoes) {
      btnPocoes.textContent = `Poções (${estadoCaca.pocoesHp} HP · ${estadoCaca.pocoesSp} SP)`;
    }

    if (abaAtiva === 'bot') {
      atualizarTelemetriaBotAoVivo();
      return;
    }

    if (abaAtiva !== 'caca') return;

    const acaoBotEl = document.getElementById('hud-acao-bot');
    if (acaoBotEl) acaoBotEl.textContent = estadoCaca.acaoAtualBot;

    const progressoElite = estadoCaca.monstrosComunsMortos % 100;
    const pesoPct = Math.round(
      (estadoCaca.pesoAtual / estadoCaca.pesoMaximo) * 100
    );
    const elitePesoEl = document.getElementById('hud-elite-peso');
    if (elitePesoEl) {
      elitePesoEl.textContent = `Elite: ${progressoElite}/100 · Peso: ${pesoPct}%`;
    }

    if (estadoCaca.ticksRecuperacaoRestantes > 0) {
      const pctRec = Math.round(
        ((TICKS_RECUPERACAO_MORTE - estadoCaca.ticksRecuperacaoRestantes) /
          TICKS_RECUPERACAO_MORTE) *
          100
      );
      const recText = document.getElementById('hud-rec-pct-text');
      if (recText) recText.textContent = `${pctRec}%`;
      const recBar = document.getElementById('hud-rec-bar');
      if (recBar) recBar.style.width = `${pctRec}%`;
    }

    const drops = Object.values(estadoCaca.itensColetados);
    const dropsBox = document.getElementById('hud-mochila-temp');
    const dropsTitle = document.getElementById('hud-mochila-temp-titulo');
    const chips = document.getElementById('hud-mochila-temp-chips');
    if (dropsBox && dropsTitle && chips) {
      dropsBox.style.display = drops.length > 0 ? '' : 'none';
      dropsTitle.textContent = `Mochila temporária (${estadoCaca.pocoesHp} Poções HP · ${estadoCaca.pocoesSp} Poções SP)`;
      const existentes = new Map<string, HTMLElement>();
      for (const el of Array.from(chips.children)) {
        const htmlEl = el as HTMLElement;
        if (htmlEl.dataset.itemId) existentes.set(htmlEl.dataset.itemId, htmlEl);
      }
      const idsAtuais = new Set(drops.map((d) => d.itemId));
      for (const [id, el] of existentes) {
        if (!idsAtuais.has(id)) el.remove();
      }
      for (const item of drops) {
        const texto = `${item.nome} x${item.quantidade}`;
        const existente = existentes.get(item.itemId);
        if (existente) {
          if (existente.textContent !== texto) existente.textContent = texto;
        } else {
          const chip = document.createElement('span');
          chip.className = 'delta-chip';
          chip.dataset.itemId = item.itemId;
          chip.textContent = texto;
          chips.appendChild(chip);
        }
      }
    }

    const logBox = document.getElementById('hud-combat-log');
    if (logBox) {
      const atuais = estadoCaca.logCombate.slice(0, 8);
      const topoAnterior = ultimasLinhasLog[0];
      let qtdNovas = 0;
      if (topoAnterior === undefined) {
        qtdNovas = atuais.length;
      } else {
        const idx = atuais.indexOf(topoAnterior);
        qtdNovas = idx === -1 ? atuais.length : idx;
      }
      if (qtdNovas > 0) {
        for (let i = qtdNovas - 1; i >= 0; i -= 1) {
          const p = document.createElement('div');
          p.className = 'log-line';
          p.textContent = atuais[i];
          logBox.insertBefore(p, logBox.firstChild);
        }
        while (logBox.children.length > 8) {
          logBox.lastElementChild?.remove();
        }
        ultimasLinhasLog = atuais;
      }
    }
  }

  render();

  let ultimoTempoLogicaMs = performance.now();
  let acumuladorTickMs = 0;
  let ultimoHudMs = performance.now();

  function avancarLogica(agoraPerfMs: number): {
    houveTick: boolean;
    mudancaEstrutural: boolean;
  } {
    const deltaMs = Math.max(0, Math.min(agoraPerfMs - ultimoTempoLogicaMs, 2000));
    ultimoTempoLogicaMs = agoraPerfMs;
    acumuladorTickMs += deltaMs;

    const nivelBaseAntes = save.personagem.nivelBase;
    const nivelClasseAntes = save.personagem.nivelClasse;
    const classeAntes = save.personagem.classe;
    const mapaAntes = save.estadoCaca.mapaAtualId;
    const cacandoAntes = save.estadoCaca.cacando;
    const emCidadeAntes = save.estadoCaca.emCidade;
    const recAntes = save.estadoCaca.ticksRecuperacaoRestantes > 0;
    const cartaAntes = save.estadoCaca.destaqueCarta?.cartaId ?? null;

    let executouTick = false;
    let ticksNoQuadro = 0;
    while (acumuladorTickMs >= DURACAO_TICK_MS && ticksNoQuadro < 20) {
      acumuladorTickMs -= DURACAO_TICK_MS;
      ticksNoQuadro += 1;
      executouTick = true;

      const cartaTickAntes = save.estadoCaca.destaqueCarta?.cartaId ?? null;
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

      for (const ev of save.estadoCaca.eventosVisuais ?? []) {
        if (ev.id <= ultimoEventoSomId) continue;
        ultimoEventoSomId = ev.id;
        if (ev.tipo === 'critico') tocarSomCritico();
        else if (ev.tipo === 'nivel') tocarSomNivel();
        else if (ev.tipo === 'dano' || ev.tipo === 'skill') tocarSomAtaque();
      }
      if (
        save.estadoCaca.destaqueCarta &&
        save.estadoCaca.destaqueCarta.cartaId !== cartaTickAntes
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
    }

    const cartaDepois = save.estadoCaca.destaqueCarta?.cartaId ?? null;
    const mudancaEstrutural =
      executouTick &&
      (save.personagem.nivelBase !== nivelBaseAntes ||
        save.personagem.nivelClasse !== nivelClasseAntes ||
        save.personagem.classe !== classeAntes ||
        save.estadoCaca.mapaAtualId !== mapaAntes ||
        save.estadoCaca.cacando !== cacandoAntes ||
        save.estadoCaca.emCidade !== emCidadeAntes ||
        (save.estadoCaca.ticksRecuperacaoRestantes > 0) !== recAntes ||
        cartaDepois !== cartaAntes);

    return { houveTick: executouTick, mudancaEstrutural };
  }

  function loopAnimacao(agoraPerfMs: number): void {
    const { houveTick, mudancaEstrutural } = avancarLogica(agoraPerfMs);
    if (!mostrandoRigStudio && !document.hidden) {
      if (mudancaEstrutural) {
        render();
        ultimoHudMs = agoraPerfMs;
      } else if (houveTick && agoraPerfMs - ultimoHudMs >= 200) {
        atualizarHud();
        ultimoHudMs = agoraPerfMs;
      }
      if (abaAtiva === 'caca') {
        const alphaTick = Math.min(
          1,
          Math.max(0, acumuladorTickMs / DURACAO_TICK_MS)
        );
        renderizadorMapa.desenhar(
          canvasMapa,
          save.personagem,
          save.estadoCaca,
          alphaTick,
          agoraPerfMs
        );
      }
    }
    window.requestAnimationFrame(loopAnimacao);
  }

  window.requestAnimationFrame(loopAnimacao);

  // Continua a lógica mesmo com a aba oculta (sem desenhar)
  window.setInterval(() => {
    if (document.hidden) {
      avancarLogica(performance.now());
    }
  }, 250);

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
