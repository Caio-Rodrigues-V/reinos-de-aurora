import type { AcaoJogo } from '../game/actions';
import {
  DURACAO_TICK_MS,
  MAPA_ALTURA,
  MAPA_LARGURA,
  TAMANHO_CELULA,
  alternarCaca,
  calcularRiscoMapa,
  moverJogadorParaCelula,
  processarTickCombate,
  selecionarMapa,
} from '../game/combat';
import { garantirQuadroDoDia } from '../game/contracts';
import { ICONES_HUD_NINJA, obterArteClasse } from '../game/data/arte';
import { DEFINICOES_CLASSES } from '../game/data/attributes';
import { buscarHabilidadeClasse } from '../game/data/classes';
import { MAPAS } from '../game/data/maps';
import { calcularEstatisticas } from '../game/formulas';
import { usarConsumivel } from '../game/inventory';
import {
  criarSavePadrao,
  finalizarModoDormirSeAtivo,
  type ResumoModoDormir,
  type SaveJogo,
} from '../game/save';
import {
  RenderizadorMapa60fps,
  ZOOM_MAPA_NINJA,
} from './art/mapRenderer';
import {
  desenharMiniaturaMapaNinja,
  iniciarArteNinja,
} from './art/ninjaArt';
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
  criarEstadoCodiceUi,
  renderizarCodiceClasses,
  type EstadoCodiceUi,
} from './renderClassCodex';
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
import { apagarSaveLocal, salvarJogoLocal } from './storage';
import {
  assinarChatRealtime,
  enviarAcaoServidor,
  enviarMensagemChatNuvem,
  sincronizarPersonagemNuvem,
} from './supabase';

type JanelaAtiva =
  | 'mochila'
  | 'habilidades'
  | 'codice'
  | 'ficha'
  | 'cartas'
  | 'bot'
  | 'cidade'
  | 'mapas'
  | 'mercado'
  | 'social'
  | 'mais';

type SubAbaMais =
  | 'vip'
  | 'conta'
  | 'analise'
  | 'enciclopedia'
  | 'creditos'
  | 'debug';

const TITULOS_JANELAS: Record<JanelaAtiva, string> = {
  mochila: 'Mochila & Equipamentos',
  habilidades: 'Habilidades',
  codice: 'Códice de Classes',
  ficha: 'Ficha do Personagem',
  cartas: 'Álbum de Cartas',
  bot: 'Configuração do Bot',
  cidade: 'Cidade — Loja & Refino',
  mapas: 'Mapas de Caça',
  mercado: 'Mercado & Ranking',
  social: 'Grupo, Clã & Chat',
  mais: 'Mais Opções',
};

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

  let janelaAtiva: JanelaAtiva | null = null;
  let subAbaMais: SubAbaMais = 'analise';
  let janelaPos: { x: number; y: number } | null = null;

  const estadoFicha: EstadoFichaUi = {
    atributoFocado: 'forca',
    mensagem: '',
    erro: false,
  };
  let estadoBotUi: EstadoBotUi = criarEstadoBotUi(
    save.configBot,
    save.estadoCaca.mapaAtualId
  );
  const estadoMochilaUi: EstadoMochilaUi = criarEstadoMochilaUi();
  const estadoCidadeUi: EstadoCidadeUi = criarEstadoCidadeUi();
  const estadoSkillsUi: EstadoSkillsUi = criarEstadoSkillsUi();
  const estadoCodiceUi: EstadoCodiceUi = criarEstadoCodiceUi(
    save.personagem.classe
  );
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
  let ultimasLinhasLog: string[] = [];
  const renderizadorMapa = new RenderizadorMapa60fps();

  const canvasMapa = document.createElement('canvas');
  canvasMapa.className = 'map-canvas';

  function ajustarTamanhoCanvasMapa(): void {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    if (canvasMapa.width !== w || canvasMapa.height !== h) {
      canvasMapa.width = w;
      canvasMapa.height = h;
    }
  }

  ajustarTamanhoCanvasMapa();
  window.addEventListener('resize', ajustarTamanhoCanvasMapa);
  iniciarArteNinja(() => render());

  canvasMapa.addEventListener('click', (ev) => {
    if (save.estadoCaca.cacando || save.configBot.ligado) return;
    const rect = canvasMapa.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const { camX, camY } = renderizadorMapa.obterCamera();
    const mundoX = (ev.clientX - rect.left) / ZOOM_MAPA_NINJA + camX;
    const mundoY = (ev.clientY - rect.top) / ZOOM_MAPA_NINJA + camY;
    const celX = Math.floor(mundoX / TAMANHO_CELULA);
    const celY = Math.floor(mundoY / TAMANHO_CELULA);
    moverJogadorParaCelula(save.estadoCaca, celX, celY);
  });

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

  function alternarJanela(alvo: JanelaAtiva): void {
    janelaAtiva = janelaAtiva === alvo ? null : alvo;
    if (janelaAtiva === 'mercado') {
      void carregarDadosMercadoRanking(estadoMercadoUi, render);
    } else if (janelaAtiva === 'social') {
      void carregarDadosSocial(estadoSocialUi, render);
    }
    render();
  }

  function usarAtalhoTecla(slotIdx: number): void {
    const { personagem, estadoCaca, configBot } = save;
    if (slotIdx === 6) {
      // Tecla 7: Poção HP
      const idxHp = personagem.mochila.findIndex(
        (it) => it.itemId === 'pocao-hp-pequena'
      );
      const consumiu = idxHp >= 0 ? usarConsumivel(personagem, idxHp) : false;
      if (!consumiu && estadoCaca.pocoesHp > 0) {
        const stats = calcularEstatisticas(personagem);
        estadoCaca.pocoesHp -= 1;
        personagem.hp = Math.min(stats.hpMaximo, personagem.hp + 80);
      }
      atualizarHud();
      return;
    }
    if (slotIdx === 7) {
      // Tecla 8: Poção SP
      const idxSp = personagem.mochila.findIndex(
        (it) => it.itemId === 'pocao-sp-pequena'
      );
      const consumiu = idxSp >= 0 ? usarConsumivel(personagem, idxSp) : false;
      if (!consumiu && estadoCaca.pocoesSp > 0) {
        const stats = calcularEstatisticas(personagem);
        estadoCaca.pocoesSp -= 1;
        personagem.sp = Math.min(stats.spMaximo, personagem.sp + 40);
      }
      atualizarHud();
      return;
    }

    const habId = configBot.ataque.rotacaoHabilidades[slotIdx];
    if (!habId) {
      janelaAtiva = 'habilidades';
      render();
      return;
    }
    if (!estadoCaca.cacando) {
      alternarCaca(personagem, estadoCaca, configBot, save.analise, Date.now());
      render();
    }
  }

  window.addEventListener('keydown', (ev) => {
    if (
      ev.target instanceof HTMLInputElement ||
      ev.target instanceof HTMLSelectElement ||
      ev.target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    if (ev.key === 'Escape' && janelaAtiva !== null) {
      janelaAtiva = null;
      render();
      return;
    }
    if (ev.key.toLowerCase() === 'c') {
      estadoCodiceUi.compararIds = null;
      estadoCodiceUi.classeSelecionadaId = save.personagem.classe;
      alternarJanela('codice');
      return;
    }
    const num = Number(ev.key);
    if (num >= 1 && num <= 8) {
      usarAtalhoTecla(num - 1);
    }
  });

  function renderizarConteudoJanela(body: HTMLElement): void {
    const { personagem, estadoCaca, configBot } = save;
    if (janelaAtiva === 'mochila') {
      renderizarMochila(
        body,
        personagem,
        estadoMochilaUi,
        render,
        save.armazem,
        save.isVip
      );
    } else if (janelaAtiva === 'habilidades') {
      renderizarHabilidades(
        body,
        personagem,
        configBot,
        estadoSkillsUi,
        render,
        (compararIds) => {
          estadoCodiceUi.classeSelecionadaId = personagem.classe;
          estadoCodiceUi.compararIds = compararIds ?? null;
          janelaAtiva = 'codice';
          render();
        }
      );
    } else if (janelaAtiva === 'codice') {
      renderizarCodiceClasses(
        body,
        personagem,
        estadoCodiceUi,
        render,
        (mapaId) => {
          selecionarMapa(personagem, estadoCaca, mapaId);
          renderizadorMapa.limparParaNovoMapa();
          despacharAcaoServidor({ tipo: 'trocar_mapa', mapaId });
          janelaAtiva = null;
          render();
        }
      );
    } else if (janelaAtiva === 'ficha') {
      renderizarConteudoFicha(
        body,
        personagem,
        estadoFicha,
        render,
        save.isVip
      );
    } else if (janelaAtiva === 'cartas') {
      renderizarCartas(body, personagem, estadoCartasUi, render);
    } else if (janelaAtiva === 'bot') {
      renderizarConfiguracaoBot(
        body,
        personagem,
        estadoCaca,
        configBot,
        estadoBotUi,
        render,
        () => {
          janelaAtiva = null;
          render();
        }
      );
    } else if (janelaAtiva === 'cidade') {
      renderizarCidade(body, personagem, estadoCaca, estadoCidadeUi, render);
    } else if (janelaAtiva === 'mapas') {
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
        desenharMiniaturaMapaNinja(thumb, mapa);

        const monstrosResumo = mapa.monstros
          .map((m) => `${m.nome} (Nv.${m.nivel})`)
          .join(' · ');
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
          janelaAtiva = null;
          render();
        });

        card.append(head, thumb, desc, btnSelect);
        mapsList.appendChild(card);
      }
      body.appendChild(mapsList);
    } else if (janelaAtiva === 'mercado') {
      renderizarMercadoRanking(
        body,
        save,
        estadoNuvemUi,
        estadoMercadoUi,
        render
      );
    } else if (janelaAtiva === 'social') {
      renderizarSocial(body, save, estadoSocialUi, render);
    } else if (janelaAtiva === 'mais') {
      const subTabs = document.createElement('div');
      subTabs.className = 'slot-buttons';
      subTabs.style.marginBottom = '10px';
      const opcoes: Array<{ id: SubAbaMais; label: string }> = [
        { id: 'analise', label: 'Análise' },
        { id: 'enciclopedia', label: 'Enciclopédia' },
        { id: 'vip', label: save.isVip ? 'VIP (Ativo)' : 'VIP' },
        { id: 'conta', label: 'Conta' },
        { id: 'creditos', label: 'Créditos' },
      ];
      if (debugAtivo) {
        opcoes.push({ id: 'debug', label: 'Debug' });
      }
      for (const op of opcoes) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className =
          subAbaMais === op.id ? 'btn btn-tab active' : 'btn btn-tab';
        b.textContent = op.label;
        b.addEventListener('click', () => {
          subAbaMais = op.id;
          render();
        });
        subTabs.appendChild(b);
      }
      body.appendChild(subTabs);

      const subHost = document.createElement('div');
      if (subAbaMais === 'vip') {
        renderizarVip(subHost, save, estadoNuvemUi, estadoVipUi, render);
      } else if (subAbaMais === 'conta') {
        renderizarContaNuvem(
          subHost,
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
      } else if (subAbaMais === 'analise') {
        renderizarAnalise(
          subHost,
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
            janelaAtiva = null;
            render();
          },
          (resumo) => {
            resumoDormir = resumo;
          }
        );
      } else if (subAbaMais === 'enciclopedia') {
        renderizarEnciclopedia(subHost, save, estadoEnciclopediaUi, render);
      } else if (subAbaMais === 'debug' && debugAtivo) {
        renderizarPainelDebug(
          subHost,
          personagem,
          estadoCaca,
          configBot,
          estadoDebugUi,
          render
        );
      } else {
        subHost.innerHTML = `
          <div class="tooltip-box">
            <div class="tooltip-title">Créditos — Reinos de Aurora</div>
            <div>Sprites, tilesets, efeitos e fonte pixel: Ninja Adventure Asset Pack (CC0).</div>
            <div>Motor e lógica: Reinos de Aurora (TypeScript + Vite + Canvas 2D).</div>
          </div>
        `;
      }
      body.appendChild(subHost);
    }
  }

  function render(): void {
    const { personagem, estadoCaca, configBot } = save;
    const elementoFocado = document.activeElement;
    const editandoInput =
      elementoFocado instanceof HTMLInputElement ||
      elementoFocado instanceof HTMLSelectElement;
    const idFocado = editandoInput ? elementoFocado.id : '';

    if (janelaAtiva !== null && editandoInput && idFocado !== 'input-nome-personagem') {
      return;
    }

    const stats = calcularEstatisticas(personagem);
    const classe = DEFINICOES_CLASSES[personagem.classe];
    const arteClasse = obterArteClasse(personagem.classe);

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

    const viewport = document.createElement('div');
    viewport.className = 'game-viewport';

    // 1) Mapa em tela inteira
    viewport.appendChild(canvasMapa);

    // 2) Canto superior esquerdo: retrato, nome, classe, nível e barras HP/SP/XP
    const topLeft = document.createElement('section');
    topLeft.className = 'hud-box hud-top-left';

    const charRow = document.createElement('div');
    charRow.className = 'hud-char-row';

    const portrait = document.createElement('img');
    portrait.src = arteClasse.faceset;
    portrait.alt = classe.nome;
    portrait.className = 'hud-portrait';

    const charMeta = document.createElement('div');
    charMeta.className = 'hud-char-meta';

    const nameInput = document.createElement('input');
    nameInput.id = 'input-nome-personagem';
    nameInput.className = 'hud-name-input';
    nameInput.type = 'text';
    nameInput.maxLength = 20;
    nameInput.value = personagem.nome;
    nameInput.setAttribute('aria-label', 'Nome do personagem');
    nameInput.addEventListener('change', () => {
      personagem.nome = nameInput.value.trim() || 'Viajante';
      render();
    });

    const sub = document.createElement('div');
    sub.className = 'hud-sub';
    sub.innerHTML = `<span>${classe.nome}</span><strong id="hud-niveis">Nv.${personagem.nivelBase} · Cl.${personagem.nivelClasse}</strong>`;

    charMeta.append(nameInput, sub);
    charRow.append(portrait, charMeta);

    const bars = document.createElement('div');
    bars.className = 'hud-bars';
    bars.innerHTML = `
      <div class="hud-bar-row">
        <span>HP</span>
        <div class="bar-track"><div id="hud-hp-bar" class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
        <strong id="hud-hp-text">${personagem.hp}/${stats.hpMaximo}</strong>
      </div>
      <div class="hud-bar-row">
        <span>SP</span>
        <div class="bar-track"><div id="hud-sp-bar" class="bar-fill bar-sp" style="width:${spPct}%"></div></div>
        <strong id="hud-sp-text">${personagem.sp}/${stats.spMaximo}</strong>
      </div>
      <div class="hud-bar-row">
        <span>XP</span>
        <div class="bar-track"><div id="hud-xp-base-bar" class="bar-fill bar-xp" style="width:${xpBasePct}%"></div></div>
        <strong id="hud-xp-base-text">${xpBasePct}%</strong>
      </div>
      <div class="hud-bar-row">
        <span>Cl.</span>
        <div class="bar-track"><div id="hud-xp-classe-bar" class="bar-fill bar-job" style="width:${xpClassePct}%"></div></div>
        <strong id="hud-xp-classe-text">${xpClassePct}%</strong>
      </div>
    `;
    topLeft.append(charRow, bars);
    viewport.appendChild(topLeft);

    // 3) Canto superior direito: Coroas, minimapa simples e botão de som
    const topRight = document.createElement('section');
    topRight.className = 'hud-box hud-top-right';

    const trRow = document.createElement('div');
    trRow.className = 'hud-top-right-row';
    const coroasSpan = document.createElement('span');
    coroasSpan.innerHTML = `Coroas: <strong id="hud-coroas">${personagem.coroas}</strong>`;

    const btnSom = document.createElement('button');
    btnSom.type = 'button';
    btnSom.className = 'btn';
    btnSom.style.padding = '3px 8px';
    btnSom.style.fontSize = '0.75rem';
    btnSom.textContent = estaMudo() ? 'Mudo' : 'Som';
    btnSom.addEventListener('click', () => {
      definirMudo(!estaMudo());
      render();
    });
    trRow.append(coroasSpan, btnSom);

    const minimap = document.createElement('canvas');
    minimap.id = 'hud-minimap';
    minimap.width = 128;
    minimap.height = 80;
    minimap.className = 'hud-minimap';

    const statusBot = document.createElement('div');
    statusBot.id = 'hud-acao-bot';
    statusBot.style.fontSize = '0.72rem';
    statusBot.style.color = '#cbd5f0';
    statusBot.textContent = estadoCaca.acaoAtualBot;

    topRight.append(trRow, minimap, statusBot);
    viewport.appendChild(topRight);

    // 4) Canto inferior esquerdo: log de combate pequeno e semitransparente
    const bottomLeft = document.createElement('div');
    bottomLeft.id = 'hud-combat-log';
    bottomLeft.className = 'hud-bottom-left';
    ultimasLinhasLog = estadoCaca.logCombate.slice(0, 5);
    for (const linha of ultimasLinhasLog) {
      const p = document.createElement('div');
      p.textContent = linha;
      bottomLeft.appendChild(p);
    }
    viewport.appendChild(bottomLeft);

    // 5) Embaixo, no centro: barra de atalhos 1..8 + botão Ligar/Desligar Bot
    const bottomCenter = document.createElement('section');
    bottomCenter.className = 'hud-box hud-bottom-center';

    const slotsWrap = document.createElement('div');
    slotsWrap.className = 'hud-hotbar-slots';

    for (let i = 0; i < 6; i += 1) {
      const habId = configBot.ataque.rotacaoHabilidades[i];
      const habDef = habId
        ? buscarHabilidadeClasse(personagem.classe, habId)
        : undefined;
      const btnSlot = document.createElement('button');
      btnSlot.type = 'button';
      btnSlot.className = 'hud-slot-btn';
      btnSlot.title = habDef ? habDef.nome : `Atalho ${i + 1} (vazio)`;
      btnSlot.innerHTML = `<span class="hud-slot-key">${i + 1}</span><span>${
        habDef ? habDef.nome.slice(0, 6) : '-'
      }</span>`;
      btnSlot.addEventListener('click', () => usarAtalhoTecla(i));
      slotsWrap.appendChild(btnSlot);
    }

    const btnSlot7 = document.createElement('button');
    btnSlot7.type = 'button';
    btnSlot7.className = 'hud-slot-btn';
    btnSlot7.innerHTML = `<span class="hud-slot-key">7</span><img src="${ICONES_HUD_NINJA.pocaoHp}" alt="HP"/><span id="hud-slot-hp">${estadoCaca.pocoesHp}</span>`;
    btnSlot7.addEventListener('click', () => usarAtalhoTecla(6));

    const btnSlot8 = document.createElement('button');
    btnSlot8.type = 'button';
    btnSlot8.className = 'hud-slot-btn';
    btnSlot8.innerHTML = `<span class="hud-slot-key">8</span><img src="${ICONES_HUD_NINJA.pocaoSp}" alt="SP"/><span id="hud-slot-sp">${estadoCaca.pocoesSp}</span>`;
    btnSlot8.addEventListener('click', () => usarAtalhoTecla(7));

    slotsWrap.append(btnSlot7, btnSlot8);

    const btnHunt = document.createElement('button');
    btnHunt.type = 'button';
    btnHunt.className = estadoCaca.cacando
      ? 'btn btn-hunt active'
      : 'btn btn-hunt';
    btnHunt.style.padding = '8px 12px';
    btnHunt.disabled = estadoCaca.ticksRecuperacaoRestantes > 0;
    btnHunt.textContent = estadoCaca.cacando ? 'Parar Bot' : 'Caçar';
    btnHunt.addEventListener('click', () => {
      alternarCaca(personagem, estadoCaca, configBot, save.analise, Date.now());
      despacharAcaoServidor({
        tipo: 'alternar_caca',
        ligar: estadoCaca.cacando,
      });
      render();
    });

    bottomCenter.append(slotsWrap, btnHunt);
    viewport.appendChild(bottomCenter);

    // 6) Embaixo, à direita: botões com ícone para abrir janelas
    const bottomRight = document.createElement('nav');
    bottomRight.className = 'hud-box hud-bottom-right';
    const botoesMenu: Array<{ id: JanelaAtiva; label: string; icon: string }> = [
      { id: 'mochila', label: 'Mochila', icon: ICONES_HUD_NINJA.mochila },
      { id: 'habilidades', label: 'Skills', icon: ICONES_HUD_NINJA.habilidades },
      { id: 'codice', label: 'Códice', icon: ICONES_HUD_NINJA.mais },
      { id: 'ficha', label: 'Ficha', icon: ICONES_HUD_NINJA.ficha },
      { id: 'cartas', label: 'Cartas', icon: ICONES_HUD_NINJA.cartas },
      { id: 'bot', label: 'Bot', icon: ICONES_HUD_NINJA.bot },
      { id: 'cidade', label: 'Cidade', icon: ICONES_HUD_NINJA.cidade },
      { id: 'mapas', label: 'Mapas', icon: ICONES_HUD_NINJA.mapas },
      { id: 'mercado', label: 'Mercado', icon: ICONES_HUD_NINJA.mercado },
      { id: 'social', label: 'Social', icon: ICONES_HUD_NINJA.social },
      { id: 'mais', label: 'Mais', icon: ICONES_HUD_NINJA.mais },
    ];
    for (const item of botoesMenu) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className =
        janelaAtiva === item.id ? 'hud-menu-btn active' : 'hud-menu-btn';
      b.innerHTML = `<img src="${item.icon}" alt="${item.label}"/><span>${item.label}</span>`;
      b.addEventListener('click', () => alternarJanela(item.id));
      bottomRight.appendChild(b);
    }
    viewport.appendChild(bottomRight);

    // Escolha inicial "Com história / Direto ao ponto" como janela na primeira vez
    if (save.trilhaMissao === null) {
      const modal = document.createElement('section');
      modal.className = 'game-window';
      modal.style.maxWidth = '420px';
      modal.style.top = '140px';
      modal.innerHTML = `
        <div class="game-window-header"><strong>Como você quer jogar sua jornada?</strong></div>
        <div class="game-window-body">
          <p style="margin-bottom:10px">Você pode trocar depois em Mais &gt; Enciclopédia.</p>
          <div class="slot-buttons">
            <button type="button" class="btn btn-tab active" id="btn-trilha-historia">Com história</button>
            <button type="button" class="btn" id="btn-trilha-direto">Direto ao ponto</button>
          </div>
        </div>
      `;
      viewport.appendChild(modal);
    }

    // Aviso e barra de HP do chefe no topo
    const chefeVivo = estadoCaca.monstrosNoMapa.find((m) => m.vivo && m.isChefe);
    const bossWrap = document.createElement('div');
    bossWrap.id = 'hud-boss-wrap';
    bossWrap.className = 'hud-box hud-alert-banner';
    bossWrap.style.display = chefeVivo ? 'block' : 'none';
    bossWrap.style.borderColor = '#e8505b';
    const bossPct = chefeVivo
      ? Math.max(0, Math.min(100, Math.round((chefeVivo.hpAtual / chefeVivo.hpMaximo) * 100)))
      : 0;
    bossWrap.innerHTML = `
      <div class="panel-header" style="margin-bottom:4px">
        <strong id="hud-boss-nome" style="color:#ff8f8f">${
          chefeVivo
            ? `O chefe ${chefeVivo.definicao.nome} apareceu!`
            : ''
        }</strong>
        <span id="hud-boss-hp-text" style="font-size:12px">${
          chefeVivo ? `${chefeVivo.hpAtual}/${chefeVivo.hpMaximo}` : ''
        }</span>
      </div>
      <div class="bar-track" style="height:10px">
        <div class="bar-fill" id="hud-boss-hp-bar" style="width:${bossPct}%;background:#d63948"></div>
      </div>
    `;
    viewport.appendChild(bossWrap);

    // Destaque de carta / resumo dormir
    if (estadoCaca.destaqueCarta) {
      const banner = document.createElement('div');
      banner.className = 'hud-box hud-alert-banner';
      banner.innerHTML = `
        <div class="panel-header">
          <strong style="color:#ffd75e">Carta Encontrada: ${estadoCaca.destaqueCarta.nome}</strong>
          <button type="button" class="btn" id="btn-fechar-destaque-carta">X</button>
        </div>
        <div>${estadoCaca.destaqueCarta.efeitoDescricao}</div>
      `;
      viewport.appendChild(banner);
    } else if (resumoDormir) {
      const banner = document.createElement('div');
      banner.className = 'hud-box hud-alert-banner';
      banner.innerHTML = `
        <div class="panel-header">
          <strong>Modo Dormir — ${resumoDormir.mapaNome} (${resumoDormir.duracaoMinutos}m)</strong>
          <button type="button" class="btn" id="btn-fechar-resumo-dormir">X</button>
        </div>
        <div>+${resumoDormir.xpBaseGanho} XP Base · +${resumoDormir.xpClasseGanho} XP Classe</div>
      `;
      viewport.appendChild(banner);
    }

    // 7) Janela de jogo com moldura 9-slice, arrastável e botão fechar
    if (janelaAtiva !== null) {
      const win = document.createElement('section');
      win.className = 'game-window';
      if (janelaPos) {
        win.style.left = `${janelaPos.x}px`;
        win.style.top = `${janelaPos.y}px`;
        win.style.transform = 'none';
      }

      const winHeader = document.createElement('div');
      winHeader.className = 'game-window-header';
      winHeader.innerHTML = `<strong>${TITULOS_JANELAS[janelaAtiva]}</strong>`;

      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.className = 'btn';
      btnClose.style.padding = '2px 8px';
      btnClose.textContent = 'X';
      btnClose.addEventListener('click', () => {
        janelaAtiva = null;
        render();
      });
      winHeader.appendChild(btnClose);

      let arrastando = false;
      let offX = 0;
      let offY = 0;
      winHeader.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).tagName === 'BUTTON') return;
        const rect = win.getBoundingClientRect();
        arrastando = true;
        offX = e.clientX - rect.left;
        offY = e.clientY - rect.top;
        winHeader.setPointerCapture(e.pointerId);
      });
      winHeader.addEventListener('pointermove', (e) => {
        if (!arrastando) return;
        const nx = Math.max(4, Math.min(window.innerWidth - 120, e.clientX - offX));
        const ny = Math.max(4, Math.min(window.innerHeight - 80, e.clientY - offY));
        janelaPos = { x: nx, y: ny };
        win.style.left = `${nx}px`;
        win.style.top = `${ny}px`;
        win.style.transform = 'none';
      });
      winHeader.addEventListener('pointerup', () => {
        arrastando = false;
      });

      const winBody = document.createElement('div');
      winBody.className = 'game-window-body';
      renderizarConteudoJanela(winBody);

      win.append(winHeader, winBody);
      viewport.appendChild(win);
    }

    container.appendChild(viewport);

    document.getElementById('btn-trilha-historia')?.addEventListener('click', () => {
      save.trilhaMissao = 'com-historia';
      render();
    });
    document.getElementById('btn-trilha-direto')?.addEventListener('click', () => {
      save.trilhaMissao = 'direto-ao-ponto';
      render();
    });
    document.getElementById('btn-fechar-resumo-dormir')?.addEventListener('click', () => {
      resumoDormir = null;
      render();
    });
    document.getElementById('btn-fechar-destaque-carta')?.addEventListener('click', () => {
      estadoCaca.destaqueCarta = null;
      render();
    });

    if (idFocado === 'input-nome-personagem') {
      const novoInput = document.getElementById(
        'input-nome-personagem'
      ) as HTMLInputElement | null;
      novoInput?.focus();
    }

    desenharMinimapa();
  }

  function desenharMinimapa(): void {
    const minimap = document.getElementById('hud-minimap') as HTMLCanvasElement | null;
    if (!minimap) return;
    const ctx = minimap.getContext('2d');
    if (!ctx) return;

    const sx = minimap.width / MAPA_LARGURA;
    const sy = minimap.height / MAPA_ALTURA;

    ctx.fillStyle = '#0d0b12';
    ctx.fillRect(0, 0, minimap.width, minimap.height);

    // Monstros
    for (const m of save.estadoCaca.monstrosNoMapa) {
      if (!m.vivo) continue;
      ctx.fillStyle = m.isElite ? '#ffd75e' : '#e8505b';
      ctx.fillRect(Math.round(m.x * sx) - 1, Math.round(m.y * sy) - 1, 3, 3);
    }

    // Loots
    ctx.fillStyle = '#8fdc5a';
    for (const l of save.estadoCaca.lootsNoChao) {
      ctx.fillRect(Math.round(l.x * sx), Math.round(l.y * sy), 2, 2);
    }

    // Jogador
    ctx.fillStyle = '#5fd3f5';
    ctx.fillRect(
      Math.round(save.estadoCaca.jogadorX * sx) - 2,
      Math.round(save.estadoCaca.jogadorY * sy) - 2,
      4,
      4
    );
  }

  function atualizarTelemetriaBotAoVivo(): void {
    const { estadoCaca } = save;
    const liveAcao = document.getElementById('bot-live-acao');
    if (liveAcao) liveAcao.textContent = estadoCaca.acaoAtualBot;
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

  function atualizarHud(): void {
    const { personagem, estadoCaca } = save;
    const stats = calcularEstatisticas(personagem);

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

    const coroasEl = document.getElementById('hud-coroas');
    if (coroasEl) coroasEl.textContent = String(personagem.coroas);

    const hpText = document.getElementById('hud-hp-text');
    if (hpText) hpText.textContent = `${personagem.hp}/${stats.hpMaximo}`;
    const hpBar = document.getElementById('hud-hp-bar');
    if (hpBar) hpBar.style.width = `${hpPct}%`;

    const spText = document.getElementById('hud-sp-text');
    if (spText) spText.textContent = `${personagem.sp}/${stats.spMaximo}`;
    const spBar = document.getElementById('hud-sp-bar');
    if (spBar) spBar.style.width = `${spPct}%`;

    const xpBaseText = document.getElementById('hud-xp-base-text');
    if (xpBaseText) xpBaseText.textContent = `${xpBasePct}%`;
    const xpBaseBar = document.getElementById('hud-xp-base-bar');
    if (xpBaseBar) xpBaseBar.style.width = `${xpBasePct}%`;

    const xpClasseText = document.getElementById('hud-xp-classe-text');
    if (xpClasseText) xpClasseText.textContent = `${xpClassePct}%`;
    const xpClasseBar = document.getElementById('hud-xp-classe-bar');
    if (xpClasseBar) xpClasseBar.style.width = `${xpClassePct}%`;

    const slotHp = document.getElementById('hud-slot-hp');
    if (slotHp) slotHp.textContent = String(estadoCaca.pocoesHp);
    const slotSp = document.getElementById('hud-slot-sp');
    if (slotSp) slotSp.textContent = String(estadoCaca.pocoesSp);

    const acaoBotEl = document.getElementById('hud-acao-bot');
    if (acaoBotEl) acaoBotEl.textContent = estadoCaca.acaoAtualBot;

    const chefeVivo = estadoCaca.monstrosNoMapa.find((m) => m.vivo && m.isChefe);
    const bossWrap = document.getElementById('hud-boss-wrap');
    if (bossWrap) {
      if (chefeVivo) {
        bossWrap.style.display = 'block';
        const bossNome = document.getElementById('hud-boss-nome');
        if (bossNome) bossNome.textContent = `O chefe ${chefeVivo.definicao.nome} apareceu!`;
        const bossText = document.getElementById('hud-boss-hp-text');
        if (bossText) bossText.textContent = `${chefeVivo.hpAtual}/${chefeVivo.hpMaximo}`;
        const bossBar = document.getElementById('hud-boss-hp-bar');
        if (bossBar) {
          const pct = Math.max(0, Math.min(100, Math.round((chefeVivo.hpAtual / chefeVivo.hpMaximo) * 100)));
          bossBar.style.width = `${pct}%`;
        }
      } else {
        bossWrap.style.display = 'none';
      }
    }

    const logBox = document.getElementById('hud-combat-log');
    if (logBox) {
      const atuais = estadoCaca.logCombate.slice(0, 5);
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
          p.textContent = atuais[i];
          logBox.insertBefore(p, logBox.firstChild);
        }
        while (logBox.children.length > 5) {
          logBox.lastElementChild?.remove();
        }
        ultimasLinhasLog = atuais;
      }
    }

    desenharMinimapa();

    if (janelaAtiva === 'bot') {
      atualizarTelemetriaBotAoVivo();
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
      save.quadroContratos = garantirQuadroDoDia(
        save.personagem,
        save.quadroContratos,
        save.isVip,
        agoraMs
      );
      for (let i = 0; i < passos; i += 1) {
        processarTickCombate(
          save.personagem,
          save.estadoCaca,
          save.configBot,
          save.analise,
          agoraMs + i * DURACAO_TICK_MS,
          save.diarioAbates,
          save.isVip,
          save.quadroContratos
        );
      }
      if (save.estadoCaca.chefesDerrotados) {
        save.chefesDerrotados = {
          ...(save.chefesDerrotados ?? {}),
          ...save.estadoCaca.chefesDerrotados,
        };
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
    if (!document.hidden) {
      if (mudancaEstrutural) {
        render();
        ultimoHudMs = agoraPerfMs;
      } else if (houveTick && agoraPerfMs - ultimoHudMs >= 200) {
        atualizarHud();
        ultimoHudMs = agoraPerfMs;
      }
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
    window.requestAnimationFrame(loopAnimacao);
  }

  window.requestAnimationFrame(loopAnimacao);

  window.setInterval(() => {
    if (document.hidden) {
      avancarLogica(performance.now());
    }
  }, 250);

  window.setInterval(() => {
    salvarJogoLocal(save);
  }, 10000);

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
            estadoNuvemUi.ultimoSyncTexto = `Sincronizado às ${new Date().toLocaleTimeString(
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

  void atualizarEstadoNuvem(estadoNuvemUi, () => {
    if (estadoNuvemUi.usuario) {
      render();
    }
  });

  assinarChatRealtime((novaMsg) => {
    const lista = estadoSocialUi.mensagensPorCanal[novaMsg.canal];
    if (lista) {
      lista.push(novaMsg);
      if (lista.length > 40) lista.shift();
    }
    if (janelaAtiva === 'social') {
      render();
    }
  });
}
