import { alternarCelulaBloqueadaMapa } from '../game/data/colisoes';
import { carregarCenarioMapa } from './art/cenarios';
import { obterUrlSpriteMonstro } from './art/monstros';
import type { AcaoJogo } from '../game/actions';
import { criarFilaAcoesController } from '../game/actionQueue';
import {
  DURACAO_TICK_MS,
  MAPA_ALTURA,
  MAPA_LARGURA,
  TAMANHO_CELULA,
  alternarCaca,
  calcularRiscoMapa,
  avancarAndarTorreAgora,
  entrarArenaTorre,
  entrarMasmorra,
  entrarRaide,
  moverJogadorParaCelula,
  processarTickCombate,
  sairArenaTorre,
  sairMasmorra,
  sairRaide,
  selecionarMapa,
  usarHabilidadeAtalho,
  usarIscaNoAlvoAtual,
} from '../game/combat';
import { garantirQuadroDoDia, progressoContrato } from '../game/contracts';
import {
  criarEstadoMissoesDoDiaPadrao,
  garantirMissoesDoDia,
  registrarProgressoTarefa,
  temBauParaAbrir,
} from '../game/dailyTasks';
import { renderizarMissoesDoDia } from './renderDailyTasks';
import { avaliarConquistas } from '../game/data/conquistas';
import {
  criarEstadoConquistasUi,
  renderizarConquistas,
} from './renderAchievements';
import {
  INFO_QUALIDADE,
  aprenderProjeto,
  processarFilaCraft,
} from '../game/crafting';
import { criarEstadoProfissoesPadrao } from '../game/professions';
import {
  criarEstadoProfissoesUi,
  renderizarProfissoes,
} from './renderProfessions';
import {
  criarEstadoCosmeticosUi,
  renderizarCosmeticos,
} from './renderCosmetics';
import { estimarCustoProximoRefino, formatarCoroas } from '../game/currency';
import { custoTeleporteMapa } from '../game/economy';
import { obterZonaNoPonto } from '../game/zones';
import {
  RECOMPENSAS_LOGIN_7_DIAS,
  atualizarEstadoLoginDiario,
  resgatarLoginDiario,
} from '../game/dailyLogin';
import {
  ICONES_HUD_NINJA,
  obterArteClasse,
  obterArteMonstro,
} from '../game/data/arte';
import { NPCS_CIDADE, OBSTACULOS_CIDADE, type NpcCidade } from '../game/data/cidade';
import {
  DIALOGOS_HISTORIA,
  MISSOES_MENTOR_CLASSE,
  marcadorNpcCidade,
} from '../game/data/dialogos';
import { renderizarDialogoNpc } from './renderDialog';
import {
  DEFINICOES_CLASSES,
  PONTOS_INICIAIS_ATRIBUTO,
} from '../game/data/attributes';
import { buscarHabilidadeClasse } from '../game/data/classes';
import { MAPAS, buscarMapaPorId, obterElementoMonstro } from '../game/data/maps';
import { obterVisualEquipamentoPersonagem } from '../game/data/items';
import { iconeSkill } from '../game/data/skillIcones';
import { COR_ELEMENTO, SKILLS } from '../game/data/skills';
import {
  ROTULO_ELEMENTO,
  calcularEstatisticas,
  fraquezaElemental,
} from '../game/formulas';
import { contarItemPorId } from '../game/inventory';
import {
  adicionarMembroGrupo,
  bonusXpGrupoPercent,
  criarGrupoLocal,
  type GrupoAtivo,
} from '../game/party';
import {
  buscarMascotePorId,
  buscarMascotePorMonstroId,
} from '../game/pets';
import { CATALOGO_MISSOES, resgatarRecompensaMissao } from '../game/missions';
import { proximoHorarioChefeMundo } from '../game/worldBoss';
import { obterEventoMundoAtual } from '../game/data/rates';
import {
  comprarRecompensaSazonal,
  criarEstadoSazonalPadrao,
  obterEventoSazonalAtivo,
} from '../game/seasonalEvents';
import {
  criarSavePadrao,
  finalizarModoDormirSeAtivo,
  type ResumoModoDormir,
  type SaveJogo,
} from '../game/save';
import {
  podeIniciarProvaClasse,
  requisitosHabilidadeAtendidos,
} from '../game/skills';
import {
  criarTooltipSkillHtml,
  vincularTooltipSkill,
} from './art/skillIcons';
import {
  RenderizadorMapa60fps,
} from './art/mapRenderer';
import {
  desenharMiniaturaMapaNinja,
  iniciarArteNinja,
} from './art/ninjaArt';
import { criarEstadoTorrePadrao } from '../game/tower';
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
  carregarSlotsLocais,
  criarEstadoCriacaoPadrao,
  renderizarTelaCriacao3Passos,
  renderizarTelaSeusPersonagens,
  salvarSlotsLocais,
  type SlotPersonagemLocal,
} from './renderCharacterSelect';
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
  criarEstadoLoginUi,
  renderizarTelaLogin,
  renderizarTelaResetSenha,
} from './renderLogin';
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
  criarTrocaDireta,
  type EstadoTrocaDireta,
} from '../game/trade';
import { renderizarJanelaTroca } from './renderTrade';
import { criarEstadoMasmorrasPadrao } from '../game/dungeons';
import { criarEstadoRaidePadrao } from '../game/raids';
import { renderizarMasmorras } from './renderDungeons';
import { renderizarPerfilJogador } from './renderProfile';
import {
  carregarConfiguracoesLocais,
  type ConfiguracoesJogador,
} from '../game/settings';
import {
  criarEstadoConfigUi,
  renderizarConfiguracoes,
} from './renderSettings';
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
  definirVolumeEfeitos,
  definirVolumeMusica,
  estaMudo,
  obterVolumeEfeitos,
  obterVolumeMusica,
  tocarMusicaMapa,
  tocarSomAtaque,
  tocarSomCarta,
  tocarSomCritico,
  tocarSomLoot,
  tocarSomNivel,
  tocarSomUiAbrir,
  tocarSomUiFechar,
} from './sound';
import { buscarCartaPorId } from '../game/data/cards';
import { apagarSaveLocal, existeSaveLocal, salvarJogoLocal } from './storage';
import {
  assinarChatRealtime,
  buscarPerfilPorNickNuvem,
  conectarCanalMapaRealtime,
  realtimeConfigurado,
  criarPersonagemNuvem,
  enviarAcaoServidor,
  enviarMensagemChatNuvem,
  excluirPersonagemNuvem,
  listarPersonagensNuvem,
  sincronizarPersonagemNuvem,
  type JogadorNoMapaRemoto,
} from './supabase';

type JanelaAtiva =
  | 'mochila'
  | 'habilidades'
  | 'codice'
  | 'ficha'
  | 'cartas'
  | 'bot'
  | 'cidade'
  | 'masmorras'
  | 'mapas'
  | 'mercado'
  | 'social'
  | 'troca'
  | 'perfil'
  | 'missoes_dia'
  | 'configuracoes'
  | 'mais';

type SubAbaMais =
  | 'vip'
  | 'conta'
  | 'analise'
  | 'enciclopedia'
  | 'conquistas'
  | 'profissoes'
  | 'cosmeticos'
  | 'sazonal'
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
  masmorras: 'Masmorras de Farm',
  mapas: 'Mapas de Caça',
  mercado: 'Mercado & Ranking',
  social: 'Grupo, Clã & Chat',
  troca: 'Troca Direta',
  perfil: 'Perfil do Jogador',
  missoes_dia: 'Missões do Dia',
  configuracoes: 'Configurações',
  mais: 'Mais Opções',
};

export function montarAplicacao(
  container: HTMLElement,
  saveInicial: SaveJogo
): void {
  let save = saveInicial;
  const agoraBootMs = Date.now();
  save.loginDiario = atualizarEstadoLoginDiario(save.loginDiario, agoraBootMs);
  let resumoDormir: ResumoModoDormir | null = finalizarModoDormirSeAtivo(
    save,
    agoraBootMs
  );
  let minutosForaSemDormir: number | null = null;

  if (
    !resumoDormir &&
    existeSaveLocal() &&
    save.salvoEmMs > 0 &&
    agoraBootMs - save.salvoEmMs >= 5 * 60 * 1000
  ) {
    minutosForaSemDormir = Math.floor((agoraBootMs - save.salvoEmMs) / 60000);
  }
  if (resumoDormir) {
    salvarJogoLocal(save);
  }

  let janelaAtiva: JanelaAtiva | null = null;
  let npcPendenteCidade: NpcCidade | null = null;
  let missoesMobileAberto = false;
  let subAbaMais: SubAbaMais = 'analise';
  let configJogador: ConfiguracoesJogador = carregarConfiguracoesLocais();
  const estadoConfigUi = criarEstadoConfigUi();
  let grupoAtivo: GrupoAtivo | null = null;
  let trocaAtiva: EstadoTrocaDireta | null = null;
  let trocaMsg = '';
  let trocaErro = false;
  let masmorraMsg = '';
  let masmorraErro = false;
  let perfilAlvoSave: SaveJogo | null = null;
  let ultimoFrameDesenhoMs = 0;

  function convidarParaGrupo(nick: string): void {
    const p = save.personagem;
    const st = calcularEstatisticas(p, save.diarioAbates);
    if (!grupoAtivo) {
      grupoAtivo = criarGrupoLocal(
        p.nome,
        p.classe,
        p.nivelBase,
        p.hp,
        st.hpMaximo,
        p.sp,
        st.spMaximo,
        save.estadoCaca.mapaAtualId,
        save.estadoCaca.jogadorX,
        save.estadoCaca.jogadorY
      );
    }
    const rem = Array.from(outrosJogadoresMapa.values()).find(
      (j) => j.nick.toLowerCase() === nick.toLowerCase()
    );
    const res = adicionarMembroGrupo(grupoAtivo, {
      id: rem?.userId ?? `grp-${nick}`,
      nick: rem?.nick ?? nick,
      classe: (rem?.classe as typeof p.classe) ?? 'aprendiz',
      nivel: rem?.nivel ?? p.nivelBase,
      hp: rem?.hp ?? 100,
      hpMax: rem?.hpMax ?? 100,
      sp: rem?.sp ?? 30,
      spMax: rem?.spMax ?? 30,
      mapaId: save.estadoCaca.mapaAtualId,
      x: rem?.x ?? save.estadoCaca.jogadorX,
      y: rem?.y ?? save.estadoCaca.jogadorY,
    });
    estadoSocialUi.mensagem = res.mensagem;
    estadoSocialUi.erro = !res.sucesso;
    adicionarToast(res.mensagem, 'social');
    render();
  }
  const outrosJogadoresMapa = new Map<string, JogadorNoMapaRemoto>();
  const estadoProfissoesUi = criarEstadoProfissoesUi();
  const idSessaoRealtime = `anon-${Math.random().toString(36).slice(2, 10)}`;
  const obterIdRealtime = () => estadoNuvemUi.usuario?.id ?? idSessaoRealtime;
  let canalMapaChave: string | null = null;
  let canalMapaConn: ReturnType<typeof conectarCanalMapaRealtime> | null = null;

  function montarPayloadMapaAtual(): JogadorNoMapaRemoto {
    const statsP = calcularEstatisticas(save.personagem, save.diarioAbates);
    return {
      userId: obterIdRealtime(),
      nick: save.personagem.nome,
      classe: save.personagem.classe,
      visual: save.personagem.visualAprendizId,
      paletaCabelo: save.personagem.paletaCabelo,
      paletaRoupa: save.personagem.paletaRoupa,
      visualEquipado: obterVisualEquipamentoPersonagem(
        save.personagem.equipamentos,
        Boolean(configJogador.graficos.esconderChapeu)
      ),
      cosmeticosEquipados: save.personagem.cosmeticosEquipados,
      x: save.estadoCaca.jogadorX,
      y: save.estadoCaca.jogadorY,
      direcao: 0,
      anim: save.estadoCaca.jogadorAndando ? 'andar' : 'parado',
      nivel: save.personagem.nivelBase,
      titulo: save.personagem.titulo ?? null,
      hp: save.personagem.hp,
      hpMax: statsP.hpMaximo,
      sp: save.personagem.sp,
      spMax: statsP.spMaximo,
      guilda: save.personagem.titulo ?? null,
      alvoMonstroId: save.estadoCaca.alvoMonstroUid
        ? String(save.estadoCaca.alvoMonstroUid)
        : null,
      atualizadoEmMs: performance.now(),
    };
  }

  function garantirCanalMapa(): void {
    if (!realtimeConfigurado() || !configJogador.privacidade.aparecerOnline) return;
    const meuId = obterIdRealtime();
    const chave = save.estadoCaca.emCidade
      ? '__cidade__'
      : save.estadoCaca.mapaAtualId;
    const chaveCompleta = `${chave}:${meuId}:${estadoNuvemUi.personagemAtivoId ?? ''}`;
    if (canalMapaChave === chaveCompleta) return;
    canalMapaConn?.sair();
    outrosJogadoresMapa.clear();
    canalMapaChave = chaveCompleta;
    canalMapaConn = conectarCanalMapaRealtime(
      chave,
      meuId,
      (rem) => {
        if (rem.userId === meuId) return;
        outrosJogadoresMapa.set(rem.userId, {
          ...rem,
          atualizadoEmMs: performance.now(),
        });
      },
      (nick, texto) => {
        for (const [k, v] of outrosJogadoresMapa.entries()) {
          if (v.nick === nick) {
            outrosJogadoresMapa.set(k, {
              ...v,
              fala: texto,
              falaAteMs: performance.now() + 4000,
            });
          }
        }
      },
      (userId) => {
        outrosJogadoresMapa.delete(userId);
      },
      montarPayloadMapaAtual,
      estadoNuvemUi.personagemAtivoId,
      {
        aoReceberSaveCompleto: (novoSave) => {
          if (filaAcoesCtrl.temAcoesPendentes()) return;
          save = novoSave;
          salvarJogoLocal(save);
          atualizarHud();
          if (janelaAtiva !== null) {
            atualizarJanelaAtiva();
          } else {
            render();
          }
        },
        aoReceberSnapshot: (snap) => {
          save.personagem.hp = snap.hp;
          save.personagem.sp = snap.sp;
          save.personagem.xpBase = snap.xpBase;
          save.personagem.xpClasse = snap.xpClasse;
          save.personagem.coroas = snap.coroas;
          const ec = save.estadoCaca;
          ec.jogadorAnteriorX = ec.jogadorX;
          ec.jogadorAnteriorY = ec.jogadorY;
          ec.jogadorX = snap.jogadorX;
          ec.jogadorY = snap.jogadorY;
          ec.jogadorAndando = snap.jogadorAndando;
          ec.emCidade = snap.emCidade;
          ec.cacando = snap.cacando;
          ec.acaoAtualBot = snap.acaoAtualBot;
          ec.alvoMonstroUid = snap.alvoMonstroUid;
          ec.monstrosNoMapa = snap.monstrosNoMapa;
          ec.lootsNoChao = snap.lootsNoChao;
          if (snap.eventosVisuais?.length) {
            ec.eventosVisuais = [
              ...(ec.eventosVisuais ?? []),
              ...snap.eventosVisuais,
            ].slice(-40);
          }
          atualizarHud();
        },
      }
    );
  }

  function aplicarPreferencias(): void {
    const g = configJogador.audio.geral / 100;
    definirVolumeMusica((configJogador.audio.musica / 100) * g);
    definirVolumeEfeitos((configJogador.audio.efeitos / 100) * g);
    document.documentElement.style.fontSize = `${configJogador.interface.tamanhoTexto}px`;
  }
  aplicarPreferencias();

  document.addEventListener('visibilitychange', () => {
    if (configJogador.audio.mudoSemFoco) {
      definirMudo(document.hidden);
    }
  });
  let janelaPos: { x: number; y: number } | null = null;
  const CHAVE_IMPORT_LOCAL_OFERECIDO = 'reinos_aurora_import_local_oferecido';
  const ehResetSenha =
    new URLSearchParams(window.location.search).get('reset') === '1';
  let telaInicial:
    | 'titulo'
    | 'login'
    | 'reset_senha'
    | 'selecao'
    | 'criacao'
    | null = ehResetSenha ? 'reset_senha' : 'titulo';
  const estadoLoginUi = criarEstadoLoginUi();
  let mostrarImportacaoLocal = false;
  let importandoLocal = false;
  let estadoCriacao = criarEstadoCriacaoPadrao();
  let slotsLocais: SlotPersonagemLocal[] = carregarSlotsLocais(save);
  let excluindoSlotId: string | null = null;
  let textoDelSlot = '';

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

  window.addEventListener('aurora:abrir-wiki', (ev) => {
    const det = (ev as CustomEvent<{ tipo: 'item' | 'monstro' | 'mapa' | 'classe' | 'receita' | 'runa' | 'mecanica'; id: string }>).detail;
    if (!det?.id) return;
    estadoEnciclopediaUi.paginaWikiAtual = det;
    estadoEnciclopediaUi.buscaGlobal = '';
    subAbaMais = 'enciclopedia';
    janelaAtiva = 'mais';
    tocarSomUiAbrir();
    render();
  });
  const estadoConquistasUi = criarEstadoConquistasUi();
  const estadoCosmeticosUi = criarEstadoCosmeticosUi();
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

  let pintandoColisao = false;
  let valorPinturaColisao = true;
  const aplicarPinturaColisao = (ev: PointerEvent) => {
    if (!estadoDebugUi.editorColisaoAtivo) return;
    const rect = canvasMapa.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const { camX, camY } = renderizadorMapa.obterCamera();
    const zoom = renderizadorMapa.obterZoomAtual();
    const mundoX = (ev.clientX - rect.left) / zoom + camX;
    const mundoY = (ev.clientY - rect.top) / zoom + camY;
    const celX = Math.max(0, Math.min(63, Math.floor(mundoX / 16)));
    const celY = Math.max(0, Math.min(39, Math.floor(mundoY / 16)));
    const cId = save.estadoCaca.emCidade
      ? 'cidade-aurora'
      : save.estadoCaca.mapaAtualId;
    alternarCelulaBloqueadaMapa(cId, celX, celY, valorPinturaColisao);
  };
  canvasMapa.addEventListener('pointerdown', (ev) => {
    if (!estadoDebugUi.editorColisaoAtivo || ev.button !== 0) return;
    const rect = canvasMapa.getBoundingClientRect();
    const { camX, camY } = renderizadorMapa.obterCamera();
    const zoom = renderizadorMapa.obterZoomAtual();
    const mundoX = (ev.clientX - rect.left) / zoom + camX;
    const mundoY = (ev.clientY - rect.top) / zoom + camY;
    const celX = Math.max(0, Math.min(63, Math.floor(mundoX / 16)));
    const celY = Math.max(0, Math.min(39, Math.floor(mundoY / 16)));
    const cId = save.estadoCaca.emCidade
      ? 'cidade-aurora'
      : save.estadoCaca.mapaAtualId;
    valorPinturaColisao = alternarCelulaBloqueadaMapa(cId, celX, celY);
    pintandoColisao = true;
  });
  canvasMapa.addEventListener('pointermove', (ev) => {
    if (!pintandoColisao) return;
    aplicarPinturaColisao(ev);
  });
  window.addEventListener('pointerup', () => {
    pintandoColisao = false;
  });

  canvasMapa.addEventListener('click', (ev) => {
    if (estadoDebugUi.editorColisaoAtivo) return;
    const rect = canvasMapa.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const { camX, camY } = renderizadorMapa.obterCamera();
    const zoom = renderizadorMapa.obterZoomAtual();
    const mundoX = (ev.clientX - rect.left) / zoom + camX;
    const mundoY = (ev.clientY - rect.top) / zoom + camY;

    const abrirServicoNormalNpc = (npc: NpcCidade) => {
      npcAtivoCidade = npc;
      if (npc.id === 'classes') {
        janelaAtiva = 'habilidades';
      } else if (npc.id === 'armazem') {
        janelaAtiva = 'mochila';
      } else if (npc.id === 'masmorras') {
        janelaAtiva = 'masmorras';
      } else if (npc.id === 'ferreiro') {
        estadoProfissoesUi.aba = 'oficina';
        subAbaMais = 'profissoes';
        janelaAtiva = 'mais';
      } else {
        janelaAtiva = 'cidade';
      }
      tocarSomUiAbrir();
      render();
    };

    const abrirNpcCidade = (npc: NpcCidade) => {
      const marca = marcadorNpcCidade(
        npc.id,
        save.personagem,
        save.missoesConcluidas,
        save.diarioAbates,
        save.chefesDerrotados
      );
      if (npc.id.startsWith('mentor-') || marca === '?' || marca === '!') {
        const mentor = MISSOES_MENTOR_CLASSE.find((m) => m.npcId === npc.id);
        if (mentor) {
          const etapa = mentor.etapas.find(
            (e) => !save.missoesConcluidas.includes(e.id)
          );
          if (etapa) {
            const pronta = etapa.verificar(save.personagem, save.diarioAbates);
            renderizarDialogoNpc(
              container,
              npc,
              etapa.falas,
              pronta
                ? [
                    {
                      texto: `Entregar: ${etapa.titulo}`,
                      aoClicar: () => {
                        save.missoesConcluidas.push(etapa.id);
                        save.personagem.coroas += 300;
                        adicionarToast(`Missão concluída: ${etapa.titulo} (+300 Coroas)`, 'habilidades');
                        render();
                      },
                    },
                    { texto: 'Depois', aoClicar: () => {} },
                  ]
                : [
                    {
                      texto: 'Ir para o mapa da missão',
                      aoClicar: () => {
                        selecionarMapa(save.personagem, save.estadoCaca, etapa.mapaAlvoId);
                        save.estadoCaca.emCidade = false;
                        save.estadoCaca.cacando = true;
                        save.configBot.ligado = true;
                        renderizadorMapa.limparParaNovoMapa();
                        render();
                      },
                    },
                    { texto: 'Entendido', aoClicar: () => {} },
                  ]
            );
            return;
          }
          renderizarDialogoNpc(container, npc, [npc.fala, 'Você já concluiu todas as etapas de treino comigo!'], [
            { texto: 'Fechar', aoClicar: () => {} },
          ]);
          return;
        }

        const capIdx = DIALOGOS_HISTORIA.findIndex((d, i) => {
          if (save.missoesConcluidas.includes(d.missaoId)) return false;
          const prevOk =
            i === 0 || save.missoesConcluidas.includes(DIALOGOS_HISTORIA[i - 1].missaoId);
          return prevOk && (d.npcInicioId === npc.id || d.npcEntregaId === npc.id);
        });
        if (capIdx >= 0) {
          const dlg = DIALOGOS_HISTORIA[capIdx];
          const defM = CATALOGO_MISSOES.find((m) => m.id === dlg.missaoId);
          const pronta = defM?.verificarConcluida(
            save.personagem,
            save.diarioAbates,
            save.chefesDerrotados
          );
          const botoes = [];
          if (pronta && defM) {
            botoes.push({
              texto: `Concluir: ${defM.titulo}`,
              aoClicar: () => {
                const resM = resgatarRecompensaMissao(
                  save.personagem,
                  save.diarioAbates,
                  save.missoesConcluidas,
                  defM.id,
                  save.chefesDerrotados
                );
                adicionarToast(resM.mensagem, 'mais');
                render();
              },
            });
          } else {
            botoes.push({
              texto: 'Ir para o mapa',
              aoClicar: () => {
                selecionarMapa(save.personagem, save.estadoCaca, dlg.mapaAlvoId);
                save.estadoCaca.emCidade = false;
                save.estadoCaca.cacando = true;
                save.configBot.ligado = true;
                renderizadorMapa.limparParaNovoMapa();
                render();
              },
            });
          }
          botoes.push({
            texto: `Abrir ${npc.titulo}`,
            aoClicar: () => abrirServicoNormalNpc(npc),
          });
          botoes.push({ texto: 'Fechar', aoClicar: () => {} });
          renderizarDialogoNpc(container, npc, dlg.falas, botoes);
          return;
        }
      }
      abrirServicoNormalNpc(npc);
    };

    if (save.estadoCaca.emCidade) {
      const npcTocado = NPCS_CIDADE.find(
        (n) => Math.hypot(n.x - mundoX, n.y - mundoY) <= 28
      );
      if (npcTocado) {
        const distJog = Math.hypot(
          npcTocado.x - save.estadoCaca.jogadorX,
          npcTocado.y - save.estadoCaca.jogadorY
        );
        if (distJog <= 34) {
          npcPendenteCidade = null;
          abrirNpcCidade(npcTocado);
        } else {
          npcPendenteCidade = npcTocado;
          moverJogadorParaCelula(
            save.estadoCaca,
            Math.floor(npcTocado.x / TAMANHO_CELULA),
            Math.floor(npcTocado.y / TAMANHO_CELULA)
          );
        }
        return;
      }
      npcPendenteCidade = null;
      const celX = Math.floor(mundoX / TAMANHO_CELULA);
      const celY = Math.floor(mundoY / TAMANHO_CELULA);
      moverJogadorParaCelula(save.estadoCaca, celX, celY);
      return;
    }

    const outroTocado = Array.from(outrosJogadoresMapa.values()).find(
      (j) =>
        performance.now() - j.atualizadoEmMs < 15000 &&
        Math.hypot(j.x - mundoX, j.y - mundoY) <= 20
    );
    if (outroTocado) {
      estadoSocialUi.subAba = 'chat';
      estadoSocialUi.nickMenuAberto = outroTocado.nick;
      janelaAtiva = 'social';
      tocarSomUiAbrir();
      render();
      return;
    }

    const monstroTocado = save.estadoCaca.monstrosNoMapa
      .filter((m) => m.vivo && Math.hypot(m.x - mundoX, m.y - mundoY) <= 24)
      .sort(
        (a, b) =>
          Math.hypot(a.x - mundoX, a.y - mundoY) -
          Math.hypot(b.x - mundoX, b.y - mundoY)
      )[0];
    if (monstroTocado) {
      if (ev.shiftKey) {
        window.dispatchEvent(
          new CustomEvent('aurora:abrir-wiki', {
            detail: { tipo: 'monstro', id: monstroTocado.definicao.id },
          })
        );
        return;
      }
      save.estadoCaca.alvoMonstroUid = monstroTocado.uid;
      atualizarHud();
      return;
    }

    if (save.estadoCaca.cacando || save.configBot.ligado) return;
    const celX = Math.floor(mundoX / TAMANHO_CELULA);
    const celY = Math.floor(mundoY / TAMANHO_CELULA);
    moverJogadorParaCelula(save.estadoCaca, celX, celY);
  });

  let ponteiroSobreJanela = false;
  let janelaSuja = false;

  const filaAcoesCtrl = criarFilaAcoesController({
    obterSave: () => save,
    definirSave: (novoSave) => {
      save = novoSave;
      salvarJogoLocal(save);
    },
    estaLogado: () =>
      Boolean(estadoNuvemUi.usuario && estadoNuvemUi.personagemAtivoId),
    enviarServidor: (acao) =>
      canalMapaConn?.estaAutoritativo()
        ? canalMapaConn.enviarAcaoWs(acao)
        : enviarAcaoServidor(estadoNuvemUi.personagemAtivoId!, acao),
    aoErroServidor: (msg) => {
      adicionarToast(msg, 'mais');
    },
    aoSyncTexto: () => {
      estadoNuvemUi.ultimoSyncTexto = `Servidor: ${new Date().toLocaleTimeString(
        'pt-BR'
      )}`;
    },
    aoAtualizarUi: () => {
      atualizarHud();
      if (janelaAtiva !== null) {
        atualizarJanelaAtiva();
      }
    },
  });

  function executarAcaoJogo(acao: AcaoJogo) {
    return filaAcoesCtrl.executarAcaoJogo(acao);
  }

  function atualizarJanelaAtiva(): void {
    if (janelaAtiva === null) return;
    const win = container.querySelector('.game-window') as HTMLElement | null;
    const winBody = win?.querySelector('.game-window-body') as HTMLElement | null;
    if (!win || !winBody) return;

    const ativo = document.activeElement;
    const focoEmInputNaJanela =
      ativo !== null &&
      win.contains(ativo) &&
      (ativo instanceof HTMLInputElement ||
        ativo instanceof HTMLSelectElement ||
        ativo instanceof HTMLTextAreaElement);

    if (ponteiroSobreJanela || focoEmInputNaJanela) {
      janelaSuja = true;
      return;
    }

    janelaSuja = false;

    // Preservar scroll de todos os elementos roláveis dentro da janela
    const todos = [winBody, ...Array.from(winBody.querySelectorAll('*'))] as HTMLElement[];
    const scrolls = todos.map((el) => ({
      top: el.scrollTop,
      left: el.scrollLeft,
    }));
    const idFocado =
      ativo instanceof HTMLElement && win.contains(ativo) ? ativo.id : '';

    renderizarConteudoJanela(winBody);

    const todosDepois = [
      winBody,
      ...Array.from(winBody.querySelectorAll('*')),
    ] as HTMLElement[];
    for (let i = 0; i < Math.min(scrolls.length, todosDepois.length); i += 1) {
      if (scrolls[i].top > 0) todosDepois[i].scrollTop = scrolls[i].top;
      if (scrolls[i].left > 0) todosDepois[i].scrollLeft = scrolls[i].left;
    }
    if (idFocado) {
      document.getElementById(idFocado)?.focus();
    }
  }

  function alternarJanela(alvo: JanelaAtiva): void {
    janelaAtiva = janelaAtiva === alvo ? null : alvo;
    if (janelaAtiva === 'habilidades' || alvo === 'habilidades') {
      estadoSkillsUi.niveisAoAbrir = undefined;
    }
    if (janelaAtiva) {
      tocarSomUiAbrir();
    } else {
      tocarSomUiFechar();
    }
    if (janelaAtiva === 'mercado') {
      void carregarDadosMercadoRanking(estadoMercadoUi, render);
    } else if (janelaAtiva === 'social') {
      void carregarDadosSocial(estadoSocialUi, render);
    }
    render();
  }

  function usarAtalhoTecla(slotIdx: number): void {
    const { personagem, estadoCaca, configBot } = save;
    const habId =
      save.atalhosSkills?.[slotIdx] ??
      configBot.ataque.rotacaoHabilidades[slotIdx];
    if (!habId) {
      janelaAtiva = 'habilidades';
      render();
      return;
    }
    usarHabilidadeAtalho(personagem, estadoCaca, habId);
    atualizarHud();
  }

  function usarPocaoRapida(tipo: 'hp' | 'sp'): void {
    const { personagem, estadoCaca } = save;
    if (tipo === 'hp') {
      const itHp = personagem.mochila.find(
        (it) =>
          it.itemId === 'pocao-hp-menor' ||
          it.itemId === 'pocao-hp-media' ||
          it.itemId === 'pocao-hp-grande'
      );
      const res = itHp
        ? executarAcaoJogo({ tipo: 'usar_consumivel', uid: itHp.uid })
        : null;
      if (!res?.sucesso && estadoCaca.pocoesHp > 0) {
        const stats = calcularEstatisticas(personagem);
        estadoCaca.pocoesHp -= 1;
        personagem.hp = Math.min(stats.hpMaximo, personagem.hp + 80);
      }
      atualizarHud();
      return;
    }
    const itSp = personagem.mochila.find((it) => it.itemId === 'pocao-sp-menor');
    const res = itSp
      ? executarAcaoJogo({ tipo: 'usar_consumivel', uid: itSp.uid })
      : null;
    if (!res?.sucesso && estadoCaca.pocoesSp > 0) {
      const stats = calcularEstatisticas(personagem);
      estadoCaca.pocoesSp -= 1;
      personagem.sp = Math.min(stats.spMaximo, personagem.sp + 40);
    }
    atualizarHud();
  }

  const toastsAtivos: Array<{
    id: number;
    texto: string;
    janela: JanelaAtiva;
  }> = [];
  let proximoToastId = 1;

  function adicionarToast(texto: string, janela: JanelaAtiva): void {
    const id = proximoToastId++;
    toastsAtivos.push({ id, texto, janela });
    if (toastsAtivos.length > 4) toastsAtivos.shift();
    renderizarToasts();
    window.setTimeout(() => {
      const idx = toastsAtivos.findIndex((t) => t.id === id);
      if (idx >= 0) {
        toastsAtivos.splice(idx, 1);
        renderizarToasts();
      }
    }, 5000);
  }

  function renderizarToasts(): void {
    const wrap = document.getElementById('hud-toast-wrap');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (const t of toastsAtivos) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-box';
      btn.style.pointerEvents = 'auto';
      btn.style.cursor = 'pointer';
      btn.style.padding = '6px 10px';
      btn.style.fontSize = '12px';
      btn.style.textAlign = 'left';
      btn.style.borderColor = '#ffd75e';
      btn.textContent = t.texto;
      btn.addEventListener('click', () => {
        janelaAtiva = t.janela;
        render();
      });
      wrap.appendChild(btn);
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
    if (estadoConfigUi.capturandoAtalho) {
      ev.preventDefault();
      const k = ev.key.toLowerCase();
      if (k !== 'escape') {
        configJogador.controles[estadoConfigUi.capturandoAtalho] = k;
        estadoConfigUi.mensagem = `Atalho atualizado para "${k.toUpperCase()}".`;
        estadoConfigUi.erro = false;
      }
      estadoConfigUi.capturandoAtalho = null;
      render();
      return;
    }
    if (ev.key === 'Escape') {
      if (mostrarModalLoginDiario) {
        mostrarModalLoginDiario = false;
        render();
        return;
      }
      if (janelaAtiva !== null) {
        janelaAtiva = null;
        npcAtivoCidade = null;
        tocarSomUiFechar();
        render();
        return;
      }
      if (telaInicial === null) {
        alternarJanela('configuracoes');
        return;
      }
    }
    const tecla = ev.key.toLowerCase();
    const ctrl = configJogador.controles;
    if (tecla === ctrl.mochila) {
      alternarJanela('mochila');
      return;
    }
    if (tecla === ctrl.habilidades) {
      alternarJanela('habilidades');
      return;
    }
    if (tecla === ctrl.ficha) {
      alternarJanela('ficha');
      return;
    }
    if (tecla === ctrl.mapas) {
      alternarJanela('mapas');
      return;
    }
    if (tecla === ctrl.bot) {
      alternarJanela('bot');
      return;
    }
    if (tecla === ctrl.codice) {
      estadoCodiceUi.compararIds = null;
      estadoCodiceUi.classeSelecionadaId = save.personagem.classe;
      alternarJanela('codice');
      return;
    }
    if (tecla === ctrl.amigos) {
      alternarJanela('social');
      return;
    }
    const num = Number(ev.key);
    if (num >= 1 && num <= 9) {
      usarAtalhoTecla(num - 1);
    }
  });

  function cacarAqui(mapaId: string, monstroId: string): void {
    save.configBot.alvosPorMapa[mapaId] = [monstroId];
    selecionarMapa(save.personagem, save.estadoCaca, mapaId);
    renderizadorMapa.limparParaNovoMapa();
    tocarMusicaMapa(mapaId);
    if (!save.estadoCaca.cacando) {
      alternarCaca(
        save.personagem,
        save.estadoCaca,
        save.configBot,
        save.analise,
        Date.now()
      );
    }
    janelaAtiva = null;
    render();
  }

  function renderizarConteudoJanela(body: HTMLElement): void {
    const { personagem, estadoCaca, configBot } = save;
    if (janelaAtiva === 'mochila') {
      renderizarMochila(
        body,
        personagem,
        estadoMochilaUi,
        render,
        save.armazem,
        save.isVip,
        cacarAqui,
        (uid) => {
          if (!save.receitasConhecidas) save.receitasConhecidas = [];
          return aprenderProjeto(personagem, save.receitasConhecidas, uid);
        },
        executarAcaoJogo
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
        },
        save.isVip,
        cacarAqui,
        (acao) => {
          executarAcaoJogo(acao);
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
          executarAcaoJogo({ tipo: 'trocar_mapa', mapaId });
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
        save.isVip,
        executarAcaoJogo
      );
    } else if (janelaAtiva === 'cartas') {
      renderizarCartas(body, personagem, estadoCartasUi, render, save.isVip);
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
        },
        executarAcaoJogo
      );
    } else if (janelaAtiva === 'cidade') {
      if (!save.torre) save.torre = criarEstadoTorrePadrao();
      renderizarCidade(
        body,
        personagem,
        estadoCaca,
        estadoCidadeUi,
        render,
        save.isVip,
        cacarAqui,
        save.torre,
        save.diarioAbates,
        npcAtivoCidade,
        () => {
          janelaAtiva = null;
          npcAtivoCidade = null;
          entrarArenaTorre(personagem, estadoCaca, save.torre!.andarAtual);
          renderizadorMapa.limparParaNovoMapa();
          render();
        },
        (nomeItem, nivelRefino) => {
          const msg = `${personagem.nome} refinou +${nivelRefino} ${nomeItem}!`;
          estadoCaca.logCombate = [...estadoCaca.logCombate.slice(-29), `[REFINO] ${msg}`];
          if (estadoNuvemUi.usuario) {
            void enviarMensagemChatNuvem('global', 'Anúncio', msg);
          }
        },
        executarAcaoJogo
      );
    } else if (janelaAtiva === 'missoes_dia') {
      if (!save.missoesDoDia) {
        save.missoesDoDia = criarEstadoMissoesDoDiaPadrao();
      }
      save.quadroContratos = garantirQuadroDoDia(
        personagem,
        save.quadroContratos,
        save.isVip
      );
      renderizarMissoesDoDia(
        body,
        personagem,
        save.missoesDoDia,
        save.quadroContratos,
        save.isVip,
        render,
        (msg) => adicionarToast(msg, 'missoes_dia')
      );
    } else if (janelaAtiva === 'masmorras') {
      if (!save.masmorras) save.masmorras = criarEstadoMasmorrasPadrao();
      if (!save.raideSemanal) save.raideSemanal = criarEstadoRaidePadrao();
      renderizarMasmorras(
        body,
        personagem,
        save.masmorras,
        save.isVip,
        grupoAtivo?.membros.length ?? 1,
        masmorraMsg,
        masmorraErro,
        (msg, err) => {
          if (msg !== undefined) masmorraMsg = msg;
          if (err !== undefined) masmorraErro = err;
          render();
        },
        (masmorraId, membros) => {
          janelaAtiva = null;
          npcAtivoCidade = null;
          entrarMasmorra(personagem, estadoCaca, masmorraId, membros);
          renderizadorMapa.limparParaNovoMapa();
          render();
        },
        save.raideSemanal,
        (membros) => {
          janelaAtiva = null;
          npcAtivoCidade = null;
          entrarRaide(personagem, estadoCaca, membros);
          renderizadorMapa.limparParaNovoMapa();
          render();
        }
      );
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

        const custoTp = custoTeleporteMapa(mapa.nivelMinimo);
        const btnSelect = document.createElement('button');
        btnSelect.type = 'button';
        btnSelect.className = 'btn';
        btnSelect.disabled =
          !desbloqueado ||
          selecionado ||
          (custoTp > 0 && personagem.coroas < custoTp);
        btnSelect.textContent = !desbloqueado
          ? `Bloqueado (Nv. ${mapa.nivelMinimo})`
          : selecionado
            ? 'Selecionado'
            : custoTp > 0
              ? `Viajar (${custoTp} Coroas)`
              : 'Ir para este mapa (Grátis)';
        btnSelect.addEventListener('click', () => {
          const resTp = selecionarMapa(personagem, estadoCaca, mapa.id, true);
          if (!resTp.sucesso) {
            adicionarToast(resTp.mensagem, 'mapas');
            return;
          }
          renderizadorMapa.limparParaNovoMapa();
          executarAcaoJogo({ tipo: 'trocar_mapa', mapaId: mapa.id });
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
      renderizarSocial(body, save, estadoSocialUi, render, {
        aoVerPerfil: (nickAlvo) => {
          if (nickAlvo.toLowerCase() === personagem.nome.toLowerCase()) {
            perfilAlvoSave = null;
            janelaAtiva = 'perfil';
            render();
            return;
          }
          void buscarPerfilPorNickNuvem(nickAlvo).then((rem) => {
            if (rem) {
              perfilAlvoSave = rem.data;
              janelaAtiva = 'perfil';
              render();
            } else {
              adicionarToast(`Perfil de ${nickAlvo} não encontrado na nuvem.`, 'social');
            }
          });
        },
        aoConvidarGrupo: convidarParaGrupo,
        aoIniciarTroca: (nickAlvo) => {
          trocaAtiva = criarTrocaDireta(
            personagem.nome,
            nickAlvo,
            estadoCaca.mapaAtualId
          );
          trocaMsg = '';
          trocaErro = false;
          janelaAtiva = 'troca';
          render();
        },
        grupoAtivo,
        aoSairGrupo: () => {
          grupoAtivo = null;
          save.estadoCaca.bonusGrupoXpPercent = 0;
          render();
        },
      });
    } else if (janelaAtiva === 'troca' && trocaAtiva) {
      renderizarJanelaTroca(
        body,
        personagem,
        trocaAtiva,
        trocaMsg,
        trocaErro,
        (msg, err) => {
          if (msg !== undefined) trocaMsg = msg;
          if (err !== undefined) trocaErro = err;
          render();
        },
        () => {
          trocaMsg = 'Confirmado! Aguardando confirmação do servidor/outro jogador.';
          trocaErro = false;
          render();
        },
        () => {
          trocaAtiva = null;
          janelaAtiva = null;
          render();
        }
      );
    } else if (janelaAtiva === 'perfil') {
      const alvo = perfilAlvoSave ?? save;
      renderizarPerfilJogador(body, alvo, {
        ehProprio: alvo.personagem.nome === personagem.nome,
        esconderCartas:
          alvo.personagem.nome !== personagem.nome &&
          configJogador.privacidade.esconderCartasPerfil,
        aoSalvarProprio: () => {
          salvarJogoLocal(save);
          adicionarToast('Perfil atualizado!', 'perfil');
          render();
        },
      });
    } else if (janelaAtiva === 'configuracoes') {
      renderizarConfiguracoes(
        body,
        configJogador,
        estadoConfigUi,
        estadoNuvemUi,
        () => {
          aplicarPreferencias();
          render();
        },
        () => {
          apagarSaveLocal();
          save = criarSavePadrao();
          janelaAtiva = null;
          telaInicial = 'criacao';
          render();
        },
        () => {
          janelaAtiva = null;
          telaInicial = 'login';
          render();
        }
      );
    } else if (janelaAtiva === 'mais') {
      const subTabs = document.createElement('div');
      subTabs.className = 'slot-buttons';
      subTabs.style.marginBottom = '10px';
      const opcoes: Array<{ id: SubAbaMais; label: string }> = [
        { id: 'conquistas', label: 'Conquistas' },
        { id: 'profissoes', label: 'Profissões' },
        { id: 'cosmeticos', label: 'Cosméticos' },
        { id: 'sazonal', label: 'Sazonal' },
        { id: 'analise', label: 'Análise' },
        { id: 'enciclopedia', label: 'Wiki' },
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
      if (subAbaMais === 'conquistas') {
        renderizarConquistas(subHost, save, estadoConquistasUi, render);
      } else if (subAbaMais === 'profissoes') {
        renderizarProfissoes(
          subHost,
          save,
          render,
          (msg) => adicionarToast(msg, 'mais'),
          estadoProfissoesUi
        );
      } else if (subAbaMais === 'cosmeticos') {
        renderizarCosmeticos(
          subHost,
          save.personagem,
          save.isVip,
          estadoCosmeticosUi,
          render
        );
      } else if (subAbaMais === 'sazonal') {
        if (!save.sazonal) save.sazonal = criarEstadoSazonalPadrao();
        const evSaz = obterEventoSazonalAtivo();
        const cardSaz = document.createElement('div');
        cardSaz.className = 'panel';
        if (!evSaz) {
          cardSaz.innerHTML = `<div class="panel-header"><h2>Eventos Sazonais</h2></div><div class="bot-hint">Nenhum evento sazonal ativo neste mês. Eventos: Natal (dez), Carnaval (fev/mar), Festa Junina (jun/jul), Halloween (out).</div>`;
        } else {
          const saldoSaz = save.sazonal.moedas[evSaz.id] ?? 0;
          cardSaz.innerHTML = `<div class="panel-header"><h2>${evSaz.nome}</h2><span class="points-pill">${saldoSaz}x ${evSaz.moedaNome}</span></div><p class="bot-hint">Chefe sazonal: ${evSaz.chefeNome} · Itens marcados com o ano para coleção.</p>`;
          for (const rec of evSaz.recompensas) {
            const rRow = document.createElement('div');
            rRow.className = 'slot-row';
            rRow.innerHTML = `<div class="slot-meta"><strong>${rec.nomeBase} ${new Date().getFullYear()}</strong><span>Custo: ${rec.custoMoeda}x ${evSaz.moedaNome}</span></div>`;
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'btn';
            b.textContent = 'Trocar';
            b.addEventListener('click', () => {
              const r = comprarRecompensaSazonal(
                save.personagem,
                save.sazonal!,
                evSaz.id,
                rec.id
              );
              adicionarToast(r.mensagem, 'mais');
              render();
            });
            rRow.appendChild(b);
            cardSaz.appendChild(rRow);
          }
        }
        subHost.appendChild(cardSaz);
      } else if (subAbaMais === 'vip') {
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
          },
          {
            aoSairDaConta: () => {
              janelaAtiva = null;
              telaInicial = 'login';
              render();
            },
            aoExcluirConta: () => {
              apagarSaveLocal();
              save = criarSavePadrao();
              janelaAtiva = null;
              telaInicial = 'login';
              render();
            },
            aoIrParaLogin: () => {
              janelaAtiva = null;
              telaInicial = 'login';
              render();
            },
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
          },
          executarAcaoJogo
        );
      } else if (subAbaMais === 'enciclopedia') {
        renderizarEnciclopedia(
          subHost,
          save,
          estadoEnciclopediaUi,
          render,
          cacarAqui
        );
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
        const audioCard = document.createElement('div');
        audioCard.className = 'tooltip-box';
        audioCard.style.marginBottom = '10px';
        audioCard.innerHTML = `
          <div class="tooltip-title">Configurações de Áudio</div>
          <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px">
            <span>Volume da Música</span>
            <input id="cfg-vol-musica" type="range" min="0" max="100" value="${Math.round(
              obterVolumeMusica() * 100
            )}" />
          </label>
          <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px">
            <span>Volume dos Efeitos</span>
            <input id="cfg-vol-efeitos" type="range" min="0" max="100" value="${Math.round(
              obterVolumeEfeitos() * 100
            )}" />
          </label>
        `;
        subHost.appendChild(audioCard);
        audioCard
          .querySelector('#cfg-vol-musica')
          ?.addEventListener('input', (ev) => {
            const val = Number((ev.target as HTMLInputElement).value) / 100;
            definirVolumeMusica(val);
            tocarMusicaMapa(save.estadoCaca.mapaAtualId);
          });
        audioCard
          .querySelector('#cfg-vol-efeitos')
          ?.addEventListener('input', (ev) => {
            const val = Number((ev.target as HTMLInputElement).value) / 100;
            definirVolumeEfeitos(val);
          });

        const credCard = document.createElement('div');
        credCard.className = 'tooltip-box';
        credCard.innerHTML = `
          <div class="tooltip-title">Créditos — Reinos de Aurora</div>
          <div>Sprites, tilesets, efeitos e áudio: Ninja Adventure Asset Pack (CC0). Fontes: Nunito &amp; Pixelify Sans (OFL).</div>
          <div>Motor e lógica: Reinos de Aurora (TypeScript + Vite + Canvas 2D).</div>
        `;
        subHost.appendChild(credCard);
      }
      body.appendChild(subHost);
    }
  }

  let npcAtivoCidade: NpcCidade | null = null;
  let mostrarModalLoginDiario = false;
  let ultimaJanelaRenderizada: JanelaAtiva | null = null;

  let coroasUltimas = save.personagem.coroas;
  let coroasExibidas = save.personagem.coroas;
  let coroasGanhasSessao = 0;
  const coroasSessaoInicioMs = Date.now();
  const dataHojeBr = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  let coroasGanhasHoje = (() => {
    try {
      const raw = localStorage.getItem('aurora_coroas_hoje_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { data?: string; total?: number };
        if (parsed.data === dataHojeBr && typeof parsed.total === 'number') {
          return parsed.total;
        }
      }
    } catch {
      // ignore
    }
    return 0;
  })();

  function spawnDeltaCoroas(delta: number): void {
    const wrap = document.getElementById('hud-coroas-wrap');
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'hud-coroas-delta';
    el.style.left = `${Math.round(rect.left + rect.width * 0.5)}px`;
    el.style.top = `${Math.round(rect.top - 4)}px`;
    el.style.color = delta > 0 ? '#ffd75e' : '#ff6b6b';
    el.textContent = delta > 0 ? `+${formatarCoroas(delta)}` : `-${formatarCoroas(Math.abs(delta))}`;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 920);

    const mapaAtual = buscarMapaPorId(save.estadoCaca.mapaAtualId);
    const mediaMapa =
      mapaAtual.monstros.reduce((s, m) => s + m.coroas, 0) /
      Math.max(1, mapaAtual.monstros.length);
    if (delta > mediaMapa * 5 && !save.estadoCaca.emCidade) {
      const coinSrc = `${import.meta.env.BASE_URL}assets/ninja/Items/Treasure/GoldCoin.png`;
      for (let i = 0; i < 4; i += 1) {
        const coin = document.createElement('img');
        coin.src = coinSrc;
        coin.className = 'hud-flying-coin';
        const startX = window.innerWidth * 0.5 + (i - 1.5) * 14;
        const startY = window.innerHeight * 0.45 + ((i % 2) * 10 - 5);
        coin.style.left = `${Math.round(startX)}px`;
        coin.style.top = `${Math.round(startY)}px`;
        document.body.appendChild(coin);
        requestAnimationFrame(() => {
          const dx = rect.left + 12 - startX;
          const dy = rect.top + 8 - startY;
          coin.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px) scale(0.7)`;
          coin.style.opacity = '0.2';
        });
        window.setTimeout(() => coin.remove(), 580);
      }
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

    const prevWinBody = container.querySelector(
      '.game-window .game-window-body'
    ) as HTMLElement | null;
    const scrollPreservado =
      janelaAtiva !== null && janelaAtiva === ultimaJanelaRenderizada && prevWinBody
        ? prevWinBody.scrollTop
        : 0;

    if (
      !telaInicial &&
      !resumoDormir &&
      !minutosForaSemDormir &&
      janelaAtiva !== null &&
      janelaAtiva === ultimaJanelaRenderizada &&
      prevWinBody
    ) {
      prevWinBody.innerHTML = '';
      renderizarConteudoJanela(prevWinBody);
      if (scrollPreservado > 0) {
        prevWinBody.scrollTop = scrollPreservado;
      }
      atualizarHud();
      renderizarToasts();
      return;
    }

    const stats = calcularEstatisticas(personagem);
    const classe = DEFINICOES_CLASSES[personagem.classe];
    const arteClasse = obterArteClasse(
      personagem.classe,
      personagem.visualAprendizId
    );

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

    const verificarOfertaImportacaoLocal = () => {
      if (
        estadoNuvemUi.usuario &&
        !estadoNuvemUi.usuario.is_anonymous &&
        existeSaveLocal() &&
        !localStorage.getItem(CHAVE_IMPORT_LOCAL_OFERECIDO)
      ) {
        mostrarImportacaoLocal = true;
      }
    };

    if (telaInicial !== null) {
      const stage = document.createElement('div');
      stage.className = 'auth-fullscreen-stage';
      const logo = document.createElement('h1');
      logo.className = 'auth-logo';
      logo.textContent = 'Reinos de Aurora';
      stage.appendChild(logo);

      if (telaInicial === 'titulo') {
        const overlay = document.createElement('section');
        overlay.className = 'game-window';
        overlay.id = 'janela-titulo';
        overlay.style.maxWidth = '420px';
        const temSave = existeSaveLocal();
        overlay.innerHTML = `
          <div class="game-window-header"><strong>Reinos de Aurora</strong></div>
          <div class="game-window-body" style="display:flex;flex-direction:column;gap:10px;text-align:center">
            ${
              temSave
                ? `<div style="display:flex;align-items:center;justify-content:center;gap:10px">
                    <img src="${arteClasse.faceset}" width="40" height="40" style="image-rendering:pixelated;border-radius:4px" alt="" />
                    <div style="text-align:left">
                      <strong>${personagem.nome}</strong>
                      <div style="font-size:12px;color:var(--text-muted)">${classe.nome} · Nv.${personagem.nivelBase}</div>
                    </div>
                  </div>`
                : `<div style="font-size:13px;color:var(--text-muted)">RPG idle de aventura e progressão clássica</div>`
            }
            <button type="button" class="btn btn-primary" id="btn-titulo-entrar">${
              estadoNuvemUi.usuario ? 'Seus personagens' : 'Entrar / Jogar'
            }</button>
            ${
              temSave
                ? '<button type="button" class="btn" id="btn-titulo-continuar">Continuar neste navegador</button>'
                : ''
            }
          </div>
        `;
        stage.appendChild(overlay);
        overlay.querySelector('#btn-titulo-entrar')?.addEventListener('click', () => {
          if (estadoNuvemUi.usuario) {
            telaInicial = 'selecao';
            void listarPersonagensNuvem().then((r) => {
              estadoNuvemUi.personagens = r.itens;
              render();
            });
          } else {
            telaInicial = 'login';
          }
          render();
        });
        overlay.querySelector('#btn-titulo-continuar')?.addEventListener('click', () => {
          telaInicial = null;
          render();
        });
      } else if (telaInicial === 'login') {
        renderizarTelaLogin(stage, estadoLoginUi, render, {
          aoAutenticar: async () => {
            await atualizarEstadoNuvem(estadoNuvemUi, () => {});
            verificarOfertaImportacaoLocal();
            telaInicial = 'selecao';
            render();
          },
          aoEntrarVisitanteLocal: () => {
            slotsLocais = carregarSlotsLocais(save);
            telaInicial = existeSaveLocal() ? 'selecao' : 'criacao';
            render();
          },
          aoVoltarTitulo: () => {
            telaInicial = 'titulo';
            render();
          },
        });
      } else if (telaInicial === 'reset_senha') {
        renderizarTelaResetSenha(stage, estadoLoginUi, render, () => {
          const url = new URL(window.location.href);
          url.searchParams.delete('reset');
          window.history.replaceState({}, '', url.toString());
          void atualizarEstadoNuvem(estadoNuvemUi, () => {
            telaInicial = estadoNuvemUi.usuario ? 'selecao' : 'login';
            render();
          });
        });
      } else if (telaInicial === 'selecao' && mostrarImportacaoLocal) {
        const modalImp = document.createElement('section');
        modalImp.className = 'game-window';
        modalImp.id = 'janela-importar-local';
        modalImp.style.maxWidth = '440px';
        modalImp.innerHTML = `
          <div class="game-window-header"><strong>Importar personagem deste navegador</strong></div>
          <div class="game-window-body" style="display:flex;flex-direction:column;gap:10px">
            <div style="font-size:13px;color:var(--text-muted)">
              Encontramos o personagem local <strong>${save.personagem.nome}</strong> (Nv. ${save.personagem.nivelBase}).
              Deseja importá-lo para sua conta na nuvem?
            </div>
            <div class="slot-buttons">
              <button type="button" class="btn btn-primary" id="btn-importar-sim"${
                importandoLocal ? ' disabled' : ''
              }>${importandoLocal ? 'Importando...' : 'Importar personagem'}</button>
              <button type="button" class="btn" id="btn-importar-nao"${
                importandoLocal ? ' disabled' : ''
              }>Agora não</button>
            </div>
          </div>
        `;
        modalImp.querySelector('#btn-importar-sim')?.addEventListener('click', async () => {
          importandoLocal = true;
          render();
          const res = await criarPersonagemNuvem(save);
          localStorage.setItem(CHAVE_IMPORT_LOCAL_OFERECIDO, '1');
          importandoLocal = false;
          mostrarImportacaoLocal = false;
          if (res.sucesso) {
            if (res.saveServidor) {
              save = res.saveServidor;
              salvarJogoLocal(save);
            }
            if (res.id) estadoNuvemUi.personagemAtivoId = res.id;
            await atualizarEstadoNuvem(estadoNuvemUi, () => {});
            adicionarToast(
              `Personagem "${save.personagem.nome}" importado para a conta!`,
              'mais'
            );
          } else {
            adicionarToast(
              `Não foi possível importar: ${res.mensagem}`,
              'mais'
            );
          }
          render();
        });
        modalImp.querySelector('#btn-importar-nao')?.addEventListener('click', () => {
          localStorage.setItem(CHAVE_IMPORT_LOCAL_OFERECIDO, '1');
          mostrarImportacaoLocal = false;
          render();
        });
        stage.appendChild(modalImp);
      } else if (telaInicial === 'selecao') {
        renderizarTelaSeusPersonagens(stage, {
          online: Boolean(estadoNuvemUi.usuario),
          personagensNuvem: estadoNuvemUi.personagens,
          slotsLocais,
          excluindoId: excluindoSlotId,
          textoConfirmacaoExclusao: textoDelSlot,
          aoDefinirExcluindo: (id, txt) => {
            excluindoSlotId = id;
            textoDelSlot = txt;
            render();
          },
          aoJogarLocal: (slot) => {
            save = slot.save;
            telaInicial = null;
            janelaAtiva = null;
            salvarJogoLocal(save);
            renderizadorMapa.limparParaNovoMapa();
            render();
          },
          aoJogarNuvem: (p) => {
            estadoNuvemUi.personagemAtivoId = p.id;
            save = p.data;
            telaInicial = null;
            janelaAtiva = null;
            salvarJogoLocal(save);
            renderizadorMapa.limparParaNovoMapa();
            render();
          },
          aoExcluirLocal: (id) => {
            slotsLocais = slotsLocais.filter((s) => s.id !== id);
            if (slotsLocais.length === 0) {
              slotsLocais = [{ id: 'local-1', save: criarSavePadrao() }];
            }
            salvarSlotsLocais(slotsLocais);
            excluindoSlotId = null;
            textoDelSlot = '';
            render();
          },
          aoExcluirNuvem: (id) => {
            void excluirPersonagemNuvem(id).then(() =>
              listarPersonagensNuvem().then((r) => {
                estadoNuvemUi.personagens = r.itens;
                excluindoSlotId = null;
                textoDelSlot = '';
                render();
              })
            );
          },
          aoIrParaCriacao: () => {
            estadoCriacao = criarEstadoCriacaoPadrao();
            telaInicial = 'criacao';
            render();
          },
          aoVoltarTitulo: () => {
            telaInicial = 'titulo';
            render();
          },
        });
      } else if (telaInicial === 'criacao') {
        renderizarTelaCriacao3Passos(
          stage,
          estadoCriacao,
          Boolean(estadoNuvemUi.usuario),
          render,
          (dados) => {
            const novoSave = criarSavePadrao();
            novoSave.personagem.nome = dados.nome;
            novoSave.personagem.visualAprendizId = dados.visualId;
            novoSave.personagem.paletaCabelo = dados.paletaCabelo;
            novoSave.personagem.paletaRoupa = dados.paletaRoupa;
            novoSave.personagem.caminhoClassePretendido = dados.caminhoClasse;
            novoSave.tutorialPasso = 0;

            save = novoSave;
            const novoId = `local-${Date.now()}`;
            slotsLocais = [...slotsLocais.slice(-3), { id: novoId, save: novoSave }];
            salvarSlotsLocais(slotsLocais);
            salvarJogoLocal(save);

            if (estadoNuvemUi.usuario) {
              localStorage.setItem(CHAVE_IMPORT_LOCAL_OFERECIDO, '1');
              void criarPersonagemNuvem(novoSave).then((r) => {
                if (r.saveServidor) {
                  r.saveServidor.personagem.caminhoClassePretendido =
                    dados.caminhoClasse;
                  save = r.saveServidor;
                  salvarJogoLocal(save);
                }
                if (r.id) {
                  estadoNuvemUi.personagemAtivoId = r.id;
                  void listarPersonagensNuvem().then((l) => {
                    estadoNuvemUi.personagens = l.itens;
                  });
                }
              });
            }

            telaInicial = null;
            janelaAtiva = null;
            renderizadorMapa.limparParaNovoMapa();
            render();
          },
          () => {
            telaInicial = existeSaveLocal() || estadoNuvemUi.usuario ? 'selecao' : 'login';
            render();
          }
        );
      }

      container.appendChild(stage);
      renderizarToasts();
      return;
    }

    const viewport = document.createElement('div');
    viewport.className = 'game-viewport';

    // 1) Mapa em tela inteira
    viewport.appendChild(canvasMapa);

    // 2) Canto superior esquerdo: retrato, nome, classe, nível e barras HP/SP/XP
    const topLeft = document.createElement('section');
    topLeft.className = 'hud-box hud-top-left';

    const wbProx = proximoHorarioChefeMundo();
    if (wbProx.ativoAgora || wbProx.minutosRestantes <= 10) {
      const wbBar = document.createElement('div');
      wbBar.id = 'hud-world-boss';
      wbBar.className = 'hud-box';
      wbBar.style.cssText =
        'position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:22;padding:6px 12px;min-width:260px;text-align:center;border:1px solid #ff4d5a';
      wbBar.innerHTML = wbProx.ativoAgora
        ? `<strong style="color:#ff6b6b">🐉 Chefe de Mundo: ${wbProx.chefe.nome}</strong> <small>(${buscarMapaPorId(wbProx.chefe.mapaId).nome})</small><div class="bar-track" style="height:6px;margin-top:4px"><div class="bar-fill bar-hp" style="width:100%"></div></div>`
        : `<strong style="color:#ffd75e">⏳ ${wbProx.chefe.nome} nasce em ${wbProx.minutosRestantes} min</strong> <small>(${buscarMapaPorId(wbProx.chefe.mapaId).nome})</small>`;
      viewport.appendChild(wbBar);
    }

    const evMundo = obterEventoMundoAtual();
    if (evMundo) {
      const minRest = Math.max(1, Math.ceil((evMundo.fimMs - Date.now()) / 60_000));
      const evBar = document.createElement('div');
      evBar.id = 'hud-world-event';
      evBar.className = 'hud-box';
      evBar.style.cssText =
        'position:absolute;top:52px;left:50%;transform:translateX(-50%);z-index:21;padding:4px 10px;font-size:12px;border:1px solid #ffd75e;color:#ffd75e';
      evBar.textContent = `🌟 Evento de Mundo: ${evMundo.titulo} (${minRest} min restantes)`;
      viewport.appendChild(evBar);
    }

    const charRow = document.createElement('div');
    charRow.className = 'hud-char-row';

    const portraitWrap = document.createElement('div');
    portraitWrap.className = 'hud-portrait-wrap';

    const portrait = document.createElement('img');
    portrait.src = arteClasse.faceset;
    portrait.alt = classe.nome;
    portrait.className = 'hud-portrait';
    portrait.style.cursor = 'pointer';
    portrait.title = 'Ver seu Perfil';
    portrait.addEventListener('click', () => {
      perfilAlvoSave = null;
      alternarJanela('perfil');
    });

    const portraitFrame = document.createElement('img');
    portraitFrame.src = `${import.meta.env.BASE_URL}assets/ui/ui_moldura_retrato.png`;
    portraitFrame.alt = '';
    portraitFrame.className = 'hud-portrait-frame';
    portraitWrap.append(portrait, portraitFrame);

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
    if (personagem.mascoteAtivoId) {
      const petInst = personagem.mascotes?.[personagem.mascoteAtivoId];
      const petDef = buscarMascotePorId(personagem.mascoteAtivoId);
      if (petInst && petDef) {
        const petRow = document.createElement('div');
        petRow.id = 'hud-pet-intimacy';
        petRow.style.cssText =
          'font-size:11px;color:#ff9bb3;display:flex;align-items:center;gap:4px;margin-top:2px';
        petRow.textContent = `♥ ${petDef.nome} · Intim. ${Math.floor(petInst.intimidade)}`;
        charMeta.appendChild(petRow);
      }
    }
    charRow.append(portraitWrap, charMeta);

    const bars = document.createElement('div');
    bars.className = 'hud-bars';
    const baseUiUrl = `${import.meta.env.BASE_URL}assets/ui/`;
    bars.innerHTML = `
      <div class="hud-bar-row">
        <div class="bar-track">
          <div id="hud-hp-bar" class="bar-fill bar-hp" style="width:${hpPct}%"></div>
        </div>
        <img class="hud-bar-frame" src="${baseUiUrl}ui_moldura_barra_hp.png" alt="" />
        <div class="hud-bar-overlay-text">
          <span>HP</span>
          <strong id="hud-hp-text" class="hud-bar-values">${personagem.hp}/${stats.hpMaximo}</strong>
        </div>
      </div>
      <div class="hud-bar-row">
        <div class="bar-track">
          <div id="hud-sp-bar" class="bar-fill bar-sp" style="width:${spPct}%"></div>
        </div>
        <img class="hud-bar-frame" src="${baseUiUrl}ui_moldura_barra_sp.png" alt="" />
        <div class="hud-bar-overlay-text">
          <span>SP</span>
          <strong id="hud-sp-text" class="hud-bar-values">${personagem.sp}/${stats.spMaximo}</strong>
        </div>
      </div>
      <div class="hud-bar-row">
        <div class="bar-track">
          <div id="hud-xp-base-bar" class="bar-fill bar-xp" style="width:${xpBasePct}%"></div>
        </div>
        <img class="hud-bar-frame" src="${baseUiUrl}ui_moldura_barra_xp.png" alt="" />
        <div class="hud-bar-overlay-text">
          <span>XP</span>
          <strong id="hud-xp-base-text" class="hud-bar-values">${xpBasePct}%</strong>
        </div>
      </div>
      <div class="hud-bar-row">
        <div class="bar-track">
          <div id="hud-xp-classe-bar" class="bar-fill bar-job" style="width:${xpClassePct}%"></div>
        </div>
        <img class="hud-bar-frame" src="${baseUiUrl}ui_moldura_barra_xp.png" alt="" />
        <div class="hud-bar-overlay-text">
          <span>Cl.</span>
          <strong id="hud-xp-classe-text" class="hud-bar-values">${xpClassePct}%</strong>
        </div>
      </div>
    `;
    const zoneBuff = document.createElement('div');
    zoneBuff.id = 'hud-zone-buff';
    zoneBuff.style.cssText =
      'display:none;align-items:center;gap:5px;margin-top:4px;padding:3px 7px;border-radius:4px;font-size:11px;font-weight:700;border:1px solid rgba(255,215,94,0.45);background:rgba(13,11,18,0.78);color:#ffd75e';
    topLeft.append(charRow, bars, zoneBuff);
    viewport.appendChild(topLeft);

    // Nome do mapa no topo centro (01_hud_ficha.jpg)
    const topCenter = document.createElement('div');
    topCenter.className = 'hud-top-center';
    const mapBanner = document.createElement('div');
    mapBanner.className = 'hud-map-banner';
    const mapaAtualNome = estadoCaca.emCidade
      ? 'Cidade de Aurora'
      : estadoCaca.emTorre
        ? 'Torre Estelar'
        : buscarMapaPorId(estadoCaca.mapaAtualId).nome;
    mapBanner.innerHTML = `<span class="hud-map-title">${mapaAtualNome}</span>`;
    topCenter.appendChild(mapBanner);
    if (
      janelaAtiva === null &&
      (!estadoNuvemUi.usuario || estadoNuvemUi.usuario.is_anonymous)
    ) {
      const avisoVisitante = document.createElement('div');
      avisoVisitante.id = 'banner-visitante';
      avisoVisitante.style.cssText =
        'pointer-events:auto;display:flex;align-items:center;gap:8px;padding:2px 10px;border-radius:999px;background:rgba(16,22,38,0.92);border:1px solid var(--border);font-size:11px;color:var(--gold);white-space:nowrap;max-width:calc(100vw - 16px);';
      avisoVisitante.innerHTML = `<span>Seu progresso fica só neste navegador</span>`;
      const btnSalvarConta = document.createElement('button');
      btnSalvarConta.type = 'button';
      btnSalvarConta.id = 'btn-banner-salvar-conta';
      btnSalvarConta.className = 'btn-icone btn-sm-text';
      btnSalvarConta.style.cssText = 'height:22px;min-height:22px;font-size:11px;border-color:var(--accent);color:var(--accent-highlight)';
      btnSalvarConta.textContent = 'Salvar conta';
      btnSalvarConta.addEventListener('click', () => {
        if (estadoNuvemUi.usuario?.is_anonymous) {
          subAbaMais = 'conta';
          janelaAtiva = 'mais';
          render();
        } else {
          telaInicial = 'login';
          render();
        }
      });
      avisoVisitante.appendChild(btnSalvarConta);
      topCenter.appendChild(avisoVisitante);
    }
    viewport.appendChild(topCenter);

    const topRightCol = document.createElement('div');
    topRightCol.className = 'hud-right-column';

    const currenciesHud = document.createElement('section');
    currenciesHud.id = 'hud-currencies';
    currenciesHud.className = 'hud-box hud-currencies';
    const coinSrc = `${import.meta.env.BASE_URL}assets/ninja/Items/Treasure/GoldCoin.png`;
    currenciesHud.innerHTML = `
      <div id="hud-coroas-wrap" class="hud-coroas-main">
        <img src="${coinSrc}" class="hud-coin-anim" alt="Coroas" />
        <strong id="hud-coroas-val">${formatarCoroas(coroasExibidas)}</strong>
        <div id="hud-coroas-tooltip" class="hud-coroas-tooltip"></div>
      </div>
      <div class="hud-currency-sub">
        <span class="hud-currency-mini" title="Selos de Caça">🎫 <strong id="hud-selos-val">${personagem.selosCaca ?? 0}</strong></span>
        <span class="hud-currency-mini" title="Almas Estelares">✦ <strong id="hud-almas-val">${personagem.almasEstelares ?? 0}</strong></span>
      </div>
    `;
    topRightCol.appendChild(currenciesHud);

    if (grupoAtivo && grupoAtivo.membros.length > 0) {
      const partyWrap = document.createElement('div');
      partyWrap.id = 'hud-party-frames';
      partyWrap.className = 'hud-box';
      partyWrap.style.cssText =
        'position:absolute;top:148px;left:10px;width:210px;padding:6px;display:flex;flex-direction:column;gap:4px;z-index:18;font-size:11px';
      const mesmoMapa = grupoAtivo.membros.filter(
        (m) => m.mapaId === estadoCaca.mapaAtualId
      ).length;
      const bonusG = bonusXpGrupoPercent(mesmoMapa);
      partyWrap.innerHTML = `<div style="display:flex;justify-content:space-between;color:#8be9fd;font-weight:700"><span>Grupo (${grupoAtivo.membros.length}/6)</span><span>+${bonusG}% XP</span></div>`;
      for (const m of grupoAtivo.membros) {
        const arteM = obterArteClasse(m.classe);
        const hpP = Math.max(0, Math.min(100, Math.round((m.hp / Math.max(1, m.hpMax)) * 100)));
        const rowM = document.createElement('div');
        rowM.style.cssText = 'display:flex;align-items:center;gap:6px';
        rowM.innerHTML = `
          <img src="${arteM.faceset}" width="20" height="20" style="image-rendering:pixelated;border-radius:3px" alt="" />
          <div style="flex:1;min-width:0">
            <div style="display:flex;justify-content:space-between"><span>${m.ehLider ? '👑' : ''}${m.nick}</span><span>Nv.${m.nivel}</span></div>
            <div class="bar-track" style="height:4px"><div class="bar-fill bar-hp" style="width:${hpP}%"></div></div>
          </div>
        `;
        partyWrap.appendChild(rowM);
      }
      const lider = grupoAtivo.membros.find((m) => m.ehLider);
      if (lider && lider.nick !== personagem.nome) {
        const btnSeg = document.createElement('button');
        btnSeg.type = 'button';
        btnSeg.className = 'btn';
        btnSeg.style.cssText = 'font-size:10px;padding:2px 6px;margin-top:2px';
        btnSeg.textContent = 'Ir até o líder';
        btnSeg.addEventListener('click', () => {
          if (lider.mapaId !== estadoCaca.mapaAtualId) {
            selecionarMapa(personagem, estadoCaca, lider.mapaId);
            renderizadorMapa.limparParaNovoMapa();
          }
          moverJogadorParaCelula(
            estadoCaca,
            Math.floor(lider.x / TAMANHO_CELULA),
            Math.floor(lider.y / TAMANHO_CELULA)
          );
          render();
        });
        partyWrap.appendChild(btnSeg);
      }
      viewport.appendChild(partyWrap);
    }

    // 3) Canto superior direito: Coroas, minimapa simples e botão de som
    const topRight = document.createElement('section');
    topRight.className = 'hud-box hud-top-right';

    const trRow = document.createElement('div');
    trRow.className = 'hud-top-right-row';
    const coroasSpan = document.createElement('span');
    coroasSpan.id = 'hud-coroas';
    coroasSpan.style.display = 'none';
    coroasSpan.textContent = String(personagem.coroas);

    const btnSom = document.createElement('button');
    btnSom.type = 'button';
    btnSom.className = 'btn-icone btn-sm-text';
    btnSom.textContent = estaMudo() ? 'Mudo' : 'Som';
    btnSom.addEventListener('click', () => {
      definirMudo(!estaMudo());
      render();
    });
    const btnConfig = document.createElement('button');
    btnConfig.id = 'btn-hud-config';
    btnConfig.type = 'button';
    btnConfig.className = 'btn-icone';
    btnConfig.title = 'Configurações (Esc)';
    btnConfig.textContent = '⚙';
    btnConfig.addEventListener('click', () => alternarJanela('configuracoes'));

    trRow.append(coroasSpan, btnSom, btnConfig);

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

    // Ícones compactos perto do minimapa (Login Diário, Contratos, Evento)
    const miniPills = document.createElement('div');
    miniPills.className = 'hud-mini-pills';

    if (save.loginDiario) {
      const pendenteLogin = !save.loginDiario.resgatadoHoje;
      const pillLogin = document.createElement('button');
      pillLogin.type = 'button';
      pillLogin.className = 'hud-mini-pill';
      pillLogin.title = `Login Diário (Dia ${save.loginDiario.diaAtual}/7)`;
      pillLogin.innerHTML = `🎁${pendenteLogin ? '<span class="hud-mini-dot"></span>' : ''}`;
      pillLogin.addEventListener('click', () => {
        mostrarModalLoginDiario = !mostrarModalLoginDiario;
        render();
      });
      miniPills.appendChild(pillLogin);
    }

    const quadro = save.quadroContratos;
    const contratoPronto = quadro?.contratos.some(
      (c) => !c.entregue && progressoContrato(personagem, c) >= c.quantidadeNecessaria
    );
    if (!save.missoesDoDia) {
      save.missoesDoDia = criarEstadoMissoesDoDiaPadrao();
    }
    const temBauDia = temBauParaAbrir(save.missoesDoDia);
    const pillContrato = document.createElement('button');
    pillContrato.type = 'button';
    pillContrato.className = 'hud-mini-pill';
    pillContrato.title = 'Missões do Dia & Contratos';
    pillContrato.innerHTML = `📜${contratoPronto || temBauDia ? '<span class="hud-mini-dot"></span>' : ''}`;
    pillContrato.addEventListener('click', () => {
      janelaAtiva = 'missoes_dia';
      render();
    });
    miniPills.appendChild(pillContrato);

    if (estadoCaca.eventoMapa) {
      const pillEv = document.createElement('button');
      pillEv.type = 'button';
      pillEv.className = 'hud-mini-pill';
      pillEv.style.borderColor = '#ffd75e';
      pillEv.title = `${estadoCaca.eventoMapa.nome}: ${estadoCaca.eventoMapa.descricao}`;
      pillEv.innerHTML = `⚡<span class="hud-mini-dot"></span>`;
      pillEv.addEventListener('click', () => {
        adicionarToast(
          `${estadoCaca.eventoMapa?.nome}: ${estadoCaca.eventoMapa?.descricao}`,
          'mapas'
        );
      });
      miniPills.appendChild(pillEv);
    }

    topRight.append(trRow, minimap, miniPills, statusBot);
    topRightCol.appendChild(topRight);

    // Rastreador de missões (até 3) abaixo do minimapa com margem de 8 px
    const tracker = document.createElement('section');
    tracker.id = 'hud-quest-tracker';
    tracker.className = 'hud-box hud-quest-tracker';
    const itensTracker: Array<{ titulo: string; texto: string; mapaId: string }> = [];
    for (let i = 0; i < DIALOGOS_HISTORIA.length && itensTracker.length < 2; i += 1) {
      const dlg = DIALOGOS_HISTORIA[i];
      if (save.missoesConcluidas.includes(dlg.missaoId)) continue;
      const prevOk = i === 0 || save.missoesConcluidas.includes(DIALOGOS_HISTORIA[i - 1].missaoId);
      if (!prevOk) continue;
      const def = CATALOGO_MISSOES.find((m) => m.id === dlg.missaoId);
      if (def) {
        itensTracker.push({
          titulo: def.titulo,
          texto: def.objetivoTexto,
          mapaId: dlg.mapaAlvoId,
        });
      }
      break;
    }
    const familiaClasse = personagem.classe.includes('espadachim') || personagem.classe === 'paladino' || personagem.classe === 'berserker'
      ? 'espadachim'
      : personagem.classe.includes('arcan') || personagem.classe === 'elementalista' || personagem.classe === 'sabio'
        ? 'arcanista'
        : personagem.classe.includes('batedor') || personagem.classe === 'cacador' || personagem.classe === 'menestrel'
          ? 'batedor'
          : personagem.classe.includes('trapac') || personagem.classe === 'sombra' || personagem.classe === 'saqueador'
            ? 'trapaceiro'
            : personagem.classe.includes('cler') || personagem.classe === 'sacerdote' || personagem.classe === 'monge'
              ? 'clerigo'
              : personagem.classe.includes('mercad') || personagem.classe === 'ferreiro' || personagem.classe === 'alquimista'
                ? 'mercador'
                : null;
    if (familiaClasse) {
      const mentor = MISSOES_MENTOR_CLASSE.find((m) => m.familia === familiaClasse);
      const etapa = mentor?.etapas.find((e) => !save.missoesConcluidas.includes(e.id));
      if (etapa) {
        itensTracker.push({
          titulo: etapa.titulo,
          texto: etapa.objetivoTexto,
          mapaId: etapa.mapaAlvoId,
        });
      }
    }
    if (itensTracker.length > 0) {
      const btnMissoesMob = document.createElement('button');
      btnMissoesMob.id = 'btn-mobile-missoes';
      btnMissoesMob.type = 'button';
      btnMissoesMob.className = 'btn-icone btn-sm-text hud-mobile-quests-toggle';
      btnMissoesMob.textContent = missoesMobileAberto ? '✕ Missões' : '📜 Missões';
      btnMissoesMob.addEventListener('click', () => {
        missoesMobileAberto = !missoesMobileAberto;
        render();
      });
      topRightCol.appendChild(btnMissoesMob);

      if (missoesMobileAberto) {
        tracker.classList.add('mobile-open');
      }
      tracker.innerHTML = `<strong style="color:var(--gold)">Missões</strong>`;
      for (const it of itensTracker.slice(0, 3)) {
        const rowT = document.createElement('div');
        rowT.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px';
        rowT.innerHTML = `<div style="min-width:0"><div style="font-weight:700;color:#f4efe6">${it.titulo}</div><div style="color:#9aa6c8">${it.texto}</div></div>`;
        const btnIr = document.createElement('button');
        btnIr.type = 'button';
        btnIr.className = 'btn-icone btn-sm-text';
        btnIr.style.flexShrink = '0';
        btnIr.textContent = 'Ir →';
        btnIr.addEventListener('click', () => {
          selecionarMapa(personagem, estadoCaca, it.mapaId);
          estadoCaca.emCidade = false;
          estadoCaca.cacando = true;
          configBot.ligado = true;
          renderizadorMapa.limparParaNovoMapa();
          render();
        });
        rowT.appendChild(btnIr);
        tracker.appendChild(rowT);
      }
      topRightCol.appendChild(tracker);
    }
    viewport.appendChild(topRightCol);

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

    // 5) Embaixo, no centro: barra de atalhos 1..9 + poções + botão Ligar/Desligar Bot
    const bottomCenter = document.createElement('section');
    bottomCenter.className = 'hud-bottom-center';

    const slotsWrap = document.createElement('div');
    slotsWrap.className = 'hud-hotbar-slots';

    for (let i = 0; i < 9; i += 1) {
      const habId =
        save.atalhosSkills?.[i] ?? configBot.ataque.rotacaoHabilidades[i];
      const habDef = habId
        ? buscarHabilidadeClasse(personagem.classe, habId)
        : undefined;
      const skillMeta = habId ? SKILLS.find((x) => x.id === habId) : undefined;
      const btnSlot = document.createElement('button');
      btnSlot.type = 'button';
      btnSlot.id = `hud-skill-slot-${i}`;
      btnSlot.className = 'hud-slot-btn';
      btnSlot.style.position = 'relative';
      btnSlot.style.overflow = 'hidden';

      if (habDef && habId) {
        const semSp = personagem.sp < habDef.custoSp;
        const ticksCd = estadoCaca.recargaHabilidades[habId] ?? 0;
        const cdSeg = Math.ceil(ticksCd / 20);
        const pctCd =
          habDef.recargaTicks > 0
            ? Math.min(1, ticksCd / habDef.recargaTicks)
            : 0;
        const deg = Math.round(pctCd * 360);
        btnSlot.style.filter = semSp ? 'grayscale(1)' : 'none';
        btnSlot.style.opacity = semSp ? '0.55' : '1';
        btnSlot.innerHTML = `
          <span class="hud-slot-key">${i + 1}</span>
          <img src="${iconeSkill(habId)}" alt="${habDef.nome}" width="24" height="24" style="image-rendering:pixelated" />
          <span id="hud-slot-cd-${i}" style="position:absolute;inset:0;display:${
            ticksCd > 0 ? 'flex' : 'none'
          };align-items:center;justify-content:center;font-size:11px;font-weight:bold;color:#fff;background:conic-gradient(rgba(0,0,0,0.72) ${deg}deg, transparent 0deg)">${
            cdSeg > 0 ? `${cdSeg}s` : ''
          }</span>
        `;
        if (skillMeta) {
          vincularTooltipSkill(btnSlot, () =>
            criarTooltipSkillHtml(
              skillMeta,
              personagem.habilidadesAprendidas[habId] ?? 0
            )
          );
        }
      } else {
        btnSlot.title = `Atalho ${i + 1} (arraste uma skill aqui)`;
        btnSlot.innerHTML = `<span class="hud-slot-key">${i + 1}</span><span>-</span>`;
      }

      btnSlot.addEventListener('dragover', (ev) => {
        ev.preventDefault();
      });
      btnSlot.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const droppedId = ev.dataTransfer?.getData('text/plain');
        if (!droppedId) return;
        if (!save.atalhosSkills) save.atalhosSkills = Array(9).fill(null);
        save.atalhosSkills[i] = droppedId;
        render();
      });
      btnSlot.addEventListener('click', () => usarAtalhoTecla(i));
      slotsWrap.appendChild(btnSlot);
    }

    const btnSlotHp = document.createElement('button');
    btnSlotHp.type = 'button';
    btnSlotHp.className = 'hud-slot-btn';
    btnSlotHp.innerHTML = `<span class="hud-slot-key">HP</span><img src="${ICONES_HUD_NINJA.pocaoHp}" alt="HP"/><span id="hud-slot-hp">${estadoCaca.pocoesHp}</span>`;
    btnSlotHp.addEventListener('click', () => usarPocaoRapida('hp'));

    const btnSlotSp = document.createElement('button');
    btnSlotSp.type = 'button';
    btnSlotSp.className = 'hud-slot-btn';
    btnSlotSp.innerHTML = `<span class="hud-slot-key">SP</span><img src="${ICONES_HUD_NINJA.pocaoSp}" alt="SP"/><span id="hud-slot-sp">${estadoCaca.pocoesSp}</span>`;
    btnSlotSp.addEventListener('click', () => usarPocaoRapida('sp'));

    slotsWrap.append(btnSlotHp, btnSlotSp);

    const btnHunt = document.createElement('button');
    btnHunt.id = 'btn-hunt-toggle';
    btnHunt.type = 'button';
    btnHunt.className = estadoCaca.cacando
      ? 'btn btn-hunt active'
      : 'btn btn-hunt';
    btnHunt.style.padding = '8px 12px';
    btnHunt.disabled = estadoCaca.ticksRecuperacaoRestantes > 0;
    btnHunt.textContent = estadoCaca.cacando ? 'Parar' : 'Caçar';
    btnHunt.addEventListener('click', () => {
      executarAcaoJogo({
        tipo: 'alternar_caca',
        ligar: !estadoCaca.cacando,
      });
      render();
    });

    const btnIrCidade = document.createElement('button');
    btnIrCidade.id = 'btn-ir-cidade';
    btnIrCidade.type = 'button';
    btnIrCidade.className = estadoCaca.emCidade ? 'btn btn-tab active' : 'btn';
    btnIrCidade.style.padding = '8px 10px';
    btnIrCidade.textContent = estadoCaca.emCidade
      ? 'Voltar à caça'
      : 'Ir para a cidade';
    btnIrCidade.addEventListener('click', () => {
      if (estadoCaca.emCidade) {
        estadoCaca.emCidade = false;
        estadoCaca.acaoAtualBot = 'Explorando o mapa';
      } else {
        estadoCaca.emCidade = true;
        estadoCaca.cacando = false;
        configBot.ligado = false;
        estadoCaca.alvoMonstroUid = null;
        estadoCaca.jogadorX = 512;
        estadoCaca.jogadorY = 330;
        estadoCaca.jogadorAnteriorX = 512;
        estadoCaca.jogadorAnteriorY = 330;
        estadoCaca.acaoAtualBot = 'Na praça da Cidade de Aurora';
      }
      renderizadorMapa.limparParaNovoMapa();
      render();
    });

    const huntActionsRow = document.createElement('div');
    huntActionsRow.className = 'hunt-actions';
    if (estadoCaca.emCidade) {
      huntActionsRow.appendChild(btnIrCidade);
    } else {
      huntActionsRow.appendChild(btnHunt);
    }

    bottomCenter.append(huntActionsRow, slotsWrap);
    viewport.appendChild(bottomCenter);

    // 6) Navegação inferior (Véu Arcano: mask-image nos ícones de public/assets/ui/)
    const bottomNav = document.createElement('nav');
    bottomNav.className = 'hud-bottom-nav';
    const uiBase = `${import.meta.env.BASE_URL}assets/ui/`;
    const itensNav: Array<{
      id: JanelaAtiva;
      label: string;
      atalho?: string;
      iconMask: string;
      dataIcone?: string;
      mobileVisivel?: boolean;
    }> = [
      { id: 'ficha', label: 'Ficha', atalho: 'P', iconMask: `${uiBase}icone_menu_ficha.png`, mobileVisivel: true },
      { id: 'habilidades', label: 'Skills', atalho: 'K', iconMask: `${uiBase}icone_menu_skills.png`, mobileVisivel: true },
      { id: 'mochila', label: 'Mochila', atalho: 'I', iconMask: `${uiBase}icone_menu_mochila.png`, mobileVisivel: true },
      { id: 'cartas', label: 'Cartas', iconMask: `${uiBase}icone_menu_cartas.png` },
      { id: 'mapas', label: 'Mapas', atalho: 'M', iconMask: `${uiBase}icone_menu_mapas.png`, mobileVisivel: true },
      { id: 'mercado', label: 'Mercado', iconMask: `${uiBase}icone_menu_mercado.png` },
      { id: 'social', label: 'Social', iconMask: `${uiBase}icone_menu_social.png` },
      { id: 'bot', label: 'Bot', atalho: 'B', iconMask: `${uiBase}icone_menu_configuracoes.png`, dataIcone: 'icone_hunt' },
      { id: 'cidade', label: 'Cidade', iconMask: `${uiBase}icone_menu_mapas.png`, dataIcone: 'icone_cidade' },
      { id: 'mais', label: 'Mais', iconMask: `${uiBase}icone_menu_mais.png`, mobileVisivel: true },
    ];
    const badges = calcularBadgesHud();
    for (const item of itensNav) {
      const b = document.createElement('button');
      b.id = `hud-btn-${item.id}`;
      b.type = 'button';
      b.className = `${janelaAtiva === item.id ? 'hud-menu-btn active' : 'hud-menu-btn'}${
        item.mobileVisivel ? ' hud-menu-mobile-item' : ' hud-menu-desktop-only'
      }`;
      b.title = item.atalho ? `${item.label} (${item.atalho})` : item.label;
      if (item.dataIcone) b.setAttribute('data-icone', item.dataIcone);
      const qtdBadge = badges[item.id] ?? 0;
      b.innerHTML = `<span class="hud-menu-icon" style="--menu-icon-url:url('${item.iconMask}')"></span><span>${item.label}</span>${
        qtdBadge > 0
          ? `<span id="hud-badge-${item.id}" class="hud-menu-badge">${qtdBadge}</span>`
          : `<span id="hud-badge-${item.id}" class="hud-menu-badge" style="display:none">0</span>`
      }`;
      b.addEventListener('click', () => {
        npcAtivoCidade = null;
        if (item.id === 'cidade') {
          estadoCaca.emCidade = true;
          estadoCaca.emTorre = false;
          estadoCaca.cacando = false;
          configBot.ligado = false;
          estadoCaca.alvoMonstroUid = null;
          estadoCaca.jogadorX = 512;
          estadoCaca.jogadorY = 330;
          estadoCaca.jogadorAnteriorX = 512;
          estadoCaca.jogadorAnteriorY = 330;
          estadoCaca.acaoAtualBot = 'Na praça da Cidade de Aurora';
          janelaAtiva = null;
          renderizadorMapa.limparParaNovoMapa();
          render();
          return;
        }
        alternarJanela(item.id);
      });
      bottomNav.appendChild(b);
    }
    viewport.appendChild(bottomNav);

    // Ordem estrita: criação -> escolha da trilha -> tutorial (nunca 2 modais juntos)
    avancarTutorialSeNecessario();
    if (telaInicial === null && save.trilhaMissao === null) {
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
    } else if (
      telaInicial === null &&
      save.trilhaMissao !== null &&
      typeof save.tutorialPasso === 'number' &&
      save.tutorialPasso >= 0 &&
      save.tutorialPasso <= 5
    ) {
      const passosTutorial = [
        {
          alvoId: 'btn-hunt-toggle',
          texto: 'Passo 1/6: Clique em Caçar para iniciar a caça automática!',
        },
        {
          alvoId: 'hud-btn-habilidades',
          texto: 'Passo 2/6: Abra Skills e gaste 1 ponto de habilidade!',
        },
        {
          alvoId: 'hud-btn-ficha',
          texto: 'Passo 3/6: Abra Ficha e distribua seus atributos!',
        },
        {
          alvoId: 'hud-btn-mochila',
          texto: 'Passo 4/6: Abra a Mochila para ver os drops coletados!',
        },
        {
          alvoId: 'hud-btn-cidade',
          texto: 'Passo 5/6: Vá à Cidade para vender materiais e refinar!',
        },
        {
          alvoId: 'hud-btn-mapas',
          texto: 'Passo 6/6: Abra Mapas para explorar áreas mais fortes!',
        },
      ];
      const atualTut = passosTutorial[save.tutorialPasso];
      const alvoBtn = document.getElementById(atualTut.alvoId) ?? viewport.querySelector(`#${atualTut.alvoId}`);
      if (alvoBtn) alvoBtn.classList.add('tutorial-highlight');

      const bubble = document.createElement('div');
      bubble.id = 'hud-tutorial-bubble';
      bubble.className = 'hud-box';
      bubble.style.position = 'absolute';
      bubble.style.bottom = '92px';
      bubble.style.left = '50%';
      bubble.style.transform = 'translateX(-50%)';
      bubble.style.zIndex = '45';
      bubble.style.borderColor = '#ffd75e';
      bubble.style.maxWidth = 'min(360px, calc(100vw - 16px))';
      bubble.style.display = 'flex';
      bubble.style.alignItems = 'center';
      bubble.style.gap = '10px';
      bubble.innerHTML = `<span style="font-size:13px">⬇ ${atualTut.texto}</span>`;
      const btnPular = document.createElement('button');
      btnPular.type = 'button';
      btnPular.className = 'btn';
      btnPular.style.fontSize = '11px';
      btnPular.style.padding = '3px 7px';
      btnPular.textContent = 'Pular';
      btnPular.addEventListener('click', () => {
        save.tutorialPasso = null;
        salvarJogoLocal(save);
        render();
      });
      bubble.appendChild(btnPular);
      viewport.appendChild(bubble);
    }

    // Painel de alvo no topo (estilo MMO)
    const alvoAtual = estadoCaca.monstrosNoMapa.find(
      (m) => m.uid === estadoCaca.alvoMonstroUid && m.vivo
    );
    const targetPanel = document.createElement('section');
    targetPanel.id = 'hud-target-panel';
    targetPanel.className = 'hud-box';
    targetPanel.style.position = 'absolute';
    targetPanel.style.top = '10px';
    targetPanel.style.left = '50%';
    targetPanel.style.transform = 'translateX(-50%)';
    targetPanel.style.minWidth = '230px';
    targetPanel.style.zIndex = '15';
    targetPanel.style.display = alvoAtual ? 'flex' : 'none';
    targetPanel.style.alignItems = 'center';
    targetPanel.style.gap = '8px';
    targetPanel.style.padding = '6px 10px';
    targetPanel.title = 'Shift+clique: abrir na Wiki';
    targetPanel.addEventListener('click', (ev) => {
      if (!ev.shiftKey) return;
      const alvo = save.estadoCaca.monstrosNoMapa.find(
        (m) => m.uid === save.estadoCaca.alvoMonstroUid && m.vivo
      );
      if (!alvo) return;
      window.dispatchEvent(
        new CustomEvent('aurora:abrir-wiki', {
          detail: { tipo: 'monstro', id: alvo.definicao.id },
        })
      );
    });
    targetPanel.innerHTML = `
      <img id="hud-target-img" src="${
        alvoAtual ? obterUrlSpriteMonstro(alvoAtual.definicao.id) : ''
      }" onerror="this.onerror=null;this.src='${
        alvoAtual ? obterArteMonstro(alvoAtual.definicao.id).faceset : ''
      }'" alt="" width="32" height="32" style="image-rendering:pixelated;object-fit:contain;border-radius:4px;border:1px solid var(--border)" />
      <div style="flex:1;min-width:160px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
          <strong id="hud-target-nome">${alvoAtual?.definicao.nome ?? ''}</strong>
          <span id="hud-target-lvl" style="font-weight:bold"></span>
        </div>
        <div class="bar-track" style="height:8px;margin-top:3px">
          <div id="hud-target-hp-bar" class="bar-fill bar-hp" style="width:100%"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:10px;color:#cbd5f0;margin-top:2px">
          <span id="hud-target-hp-text"></span>
          <span id="hud-target-elem"></span>
        </div>
      </div>
      <button id="hud-btn-isca" type="button" class="btn" style="display:none;padding:3px 6px;font-size:10px">Isca</button>
    `;
    const btnIsca = targetPanel.querySelector('#hud-btn-isca') as HTMLButtonElement | null;
    btnIsca?.addEventListener('click', () => {
      const res = usarIscaNoAlvoAtual(save.personagem, save.estadoCaca);
      adicionarToast(res.mensagem, 'mais');
      atualizarHud();
    });
    viewport.appendChild(targetPanel);

    // Container de toasts no canto
    const toastWrap = document.createElement('div');
    toastWrap.id = 'hud-toast-wrap';
    toastWrap.style.position = 'absolute';
    toastWrap.style.right = '12px';
    toastWrap.style.bottom = '82px';
    toastWrap.style.display = 'flex';
    toastWrap.style.flexDirection = 'column';
    toastWrap.style.gap = '6px';
    toastWrap.style.zIndex = '25';
    toastWrap.style.pointerEvents = 'none';
    viewport.appendChild(toastWrap);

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

    const evWrap = document.createElement('div');
    evWrap.id = 'hud-event-wrap';
    evWrap.className = 'hud-box hud-alert-banner';
    evWrap.style.top = '96px';
    evWrap.style.borderColor = '#ffd75e';
    evWrap.style.display = estadoCaca.eventoMapa ? 'block' : 'none';
    evWrap.innerHTML = `<strong id="hud-event-nome" style="color:#ffd75e"></strong> <span id="hud-event-desc" style="font-size:11px"></span>`;
    viewport.appendChild(evWrap);

    // HUD da Torre Infinita
    if (estadoCaca.emTorre) {
      const totalOnda = Math.max(1, estadoCaca.monstrosNoMapa.length);
      const mortosOnda = estadoCaca.monstrosNoMapa.filter((m) => !m.vivo).length;
      const pctOnda = Math.round((mortosOnda / totalOnda) * 100);
      const segTorre = Math.floor((estadoCaca.torreTicksAndar ?? 0) / 20);
      const minT = Math.floor(segTorre / 60);
      const remT = segTorre % 60;

      const torreHud = document.createElement('div');
      torreHud.id = 'hud-torre-wrap';
      torreHud.className = 'hud-box hud-alert-banner';
      torreHud.style.borderColor = '#7b5cff';
      torreHud.style.minWidth = '280px';
      torreHud.innerHTML = `
        <div class="panel-header" style="margin-bottom:4px;gap:10px">
          <strong id="hud-torre-andar" style="color:#c4b5ff">Torre Infinita · Andar ${estadoCaca.torreAndar ?? 1}</strong>
          <span id="hud-torre-tempo" style="font-size:11px;color:#9ca3b8">${minT}:${String(remT).padStart(2, '0')}</span>
        </div>
        <div class="bar-track" style="height:8px;margin-bottom:6px">
          <div id="hud-torre-bar" class="bar-fill" style="width:${pctOnda}%;background:#7b5cff"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span id="hud-torre-progresso" style="font-size:11px">Onda: ${mortosOnda}/${totalOnda}</span>
          <button type="button" class="btn" id="btn-sair-torre" style="font-size:11px;padding:3px 8px">Sair e guardar progresso</button>
        </div>
      `;
      viewport.appendChild(torreHud);
      torreHud.querySelector('#btn-sair-torre')?.addEventListener('click', () => {
        if (!save.torre) save.torre = criarEstadoTorrePadrao();
        sairArenaTorre(personagem, estadoCaca, save.torre, true);
        renderizadorMapa.limparParaNovoMapa();
        render();
      });

      if (estadoCaca.torreResumoAndar) {
        const segRest = Math.max(
          1,
          Math.ceil((estadoCaca.torrePausaTicks ?? 0) / 20)
        );
        const resumoTorre = document.createElement('div');
        resumoTorre.id = 'hud-torre-resumo';
        resumoTorre.className = 'hud-box hud-alert-banner';
        resumoTorre.style.top = '112px';
        resumoTorre.style.borderColor = '#ffd75e';
        resumoTorre.innerHTML = `
          <div class="panel-header" style="margin-bottom:4px">
            <strong style="color:#ffd75e">Andar ${estadoCaca.torreResumoAndar.andar} concluído!</strong>
            <span id="hud-torre-pausa" style="font-size:11px">${segRest}s</span>
          </div>
          <div style="font-size:12px;margin-bottom:6px">${estadoCaca.torreResumoAndar.recompensas.join(' · ')}</div>
          <button type="button" class="btn btn-tab active" id="btn-proximo-andar-torre">Próximo andar</button>
        `;
        viewport.appendChild(resumoTorre);
        resumoTorre
          .querySelector('#btn-proximo-andar-torre')
          ?.addEventListener('click', () => {
            if (!save.torre) save.torre = criarEstadoTorrePadrao();
            avancarAndarTorreAgora(estadoCaca, save.torre);
            render();
          });
      }
    }

    if (estadoCaca.masmorraAtiva) {
      const mAt = estadoCaca.masmorraAtiva;
      const segRest = Math.max(0, Math.ceil(mAt.ticksRestantes / 20));
      const minM = Math.floor(segRest / 60);
      const remM = segRest % 60;
      const masmHud = document.createElement('div');
      masmHud.id = 'hud-masmorra-wrap';
      masmHud.className = 'hud-box hud-alert-banner';
      masmHud.style.borderColor = '#5fd3f5';
      masmHud.innerHTML = `
        <div class="panel-header" style="gap:10px">
          <strong style="color:#5fd3f5">Masmorra · Sala ${mAt.sala}/3</strong>
          <span style="font-size:11px;color:#ffd75e">${minM}:${String(remM).padStart(2, '0')}</span>
          <button type="button" class="btn" id="btn-sair-masmorra" style="font-size:11px;padding:2px 8px">Sair</button>
        </div>
      `;
      viewport.appendChild(masmHud);
      masmHud.querySelector('#btn-sair-masmorra')?.addEventListener('click', () => {
        sairMasmorra(personagem, estadoCaca);
        renderizadorMapa.limparParaNovoMapa();
        render();
      });
    }

    if (estadoCaca.raideAtiva) {
      const rd = estadoCaca.raideAtiva;
      const segR = Math.floor(rd.ticksDecorridos / 20);
      const raideHud = document.createElement('div');
      raideHud.id = 'hud-raide-wrap';
      raideHud.className = 'hud-box hud-alert-banner';
      raideHud.style.borderColor = '#e8505b';
      raideHud.innerHTML = `
        <div class="panel-header" style="gap:10px">
          <strong style="color:#ff8f8f">Raide · Colosso do Eclipse (Fase ${rd.fase}/3)</strong>
          <span style="font-size:11px;color:#ffd75e">${segR}s</span>
          <button type="button" class="btn" id="btn-sair-raide" style="font-size:11px;padding:2px 8px">Sair</button>
        </div>
      `;
      viewport.appendChild(raideHud);
      raideHud.querySelector('#btn-sair-raide')?.addEventListener('click', () => {
        sairRaide(personagem, estadoCaca);
        renderizadorMapa.limparParaNovoMapa();
        render();
      });
    }

    // Destaque de carta / resumo dormir / retorno offline / login diário
    if (estadoCaca.destaqueCarta) {
      const defCarta = buscarCartaPorId(estadoCaca.destaqueCarta.cartaId);
      const arteMonstro = defCarta
        ? obterArteMonstro(defCarta.monstroId)
        : null;
      const banner = document.createElement('div');
      banner.className = 'hud-box hud-alert-banner';
      banner.style.borderColor = '#ffd75e';
      banner.style.boxShadow = '0 0 18px rgba(255, 215, 94, 0.35)';
      banner.innerHTML = `
        <div style="display:flex;gap:10px;align-items:center">
          ${
            arteMonstro
              ? `<div style="width:46px;height:56px;border:2px solid #ffd75e;border-radius:4px;background:#191426;display:flex;align-items:center;justify-content:center;flex-shrink:0"><img src="${arteMonstro.faceset}" width="36" height="36" style="image-rendering:pixelated" alt="" /></div>`
              : ''
          }
          <div style="flex:1;min-width:0">
            <div class="panel-header" style="margin-bottom:2px">
              <strong style="color:#ffd75e">Carta Encontrada: ${estadoCaca.destaqueCarta.nome}</strong>
              <button type="button" class="btn" id="btn-fechar-destaque-carta">X</button>
            </div>
            <div style="font-size:12px">${estadoCaca.destaqueCarta.efeitoDescricao}</div>
          </div>
        </div>
      `;
      viewport.appendChild(banner);
      banner
        .querySelector('#btn-fechar-destaque-carta')
        ?.addEventListener('click', () => {
          estadoCaca.destaqueCarta = null;
          render();
        });
    } else if (telaInicial === null && save.trilhaMissao !== null && minutosForaSemDormir !== null) {
      const banner = document.createElement('div');
      banner.className = 'hud-box hud-alert-banner';
      banner.innerHTML = `
        <div class="panel-header">
          <strong style="color:#ffd75e">Enquanto você estava fora</strong>
          <button type="button" class="btn" id="btn-fechar-fora-sem-dormir">X</button>
        </div>
        <div style="font-size:12px;margin-bottom:6px">
          Você ficou fora ${minutosForaSemDormir} min. Ative o Dormir antes de sair para ganhar XP.
        </div>
        <button type="button" class="btn btn-tab active" id="btn-abrir-dormir">Ativar Dormir</button>
      `;
      viewport.appendChild(banner);
      banner
        .querySelector('#btn-fechar-fora-sem-dormir')
        ?.addEventListener('click', () => {
          minutosForaSemDormir = null;
          render();
        });
      banner
        .querySelector('#btn-abrir-dormir')
        ?.addEventListener('click', () => {
          minutosForaSemDormir = null;
          janelaAtiva = 'mais';
          subAbaMais = 'analise';
          render();
        });
    } else if (
      mostrarModalLoginDiario &&
      save.loginDiario
    ) {
      const dia = save.loginDiario.diaAtual;
      const rec =
        RECOMPENSAS_LOGIN_7_DIAS.find((r) => r.dia === dia) ??
        RECOMPENSAS_LOGIN_7_DIAS[0];
      const banner = document.createElement('div');
      banner.className = 'hud-box hud-alert-banner';
      banner.innerHTML = `
        <div class="panel-header">
          <strong style="color:#8fdc5a">Login Diário — Dia ${dia}/7</strong>
          <div class="slot-buttons">
            <button type="button" class="btn btn-tab active" id="btn-resgatar-login-diario"${
              save.loginDiario.resgatadoHoje ? ' disabled' : ''
            }>${save.loginDiario.resgatadoHoje ? 'Resgatado' : 'Resgatar'}</button>
            <button type="button" class="btn" id="btn-fechar-login-diario">X</button>
          </div>
        </div>
        <div style="font-size:12px">Recompensa de hoje: <strong>${rec.titulo}</strong></div>
      `;
      viewport.appendChild(banner);
      banner
        .querySelector('#btn-fechar-login-diario')
        ?.addEventListener('click', () => {
          mostrarModalLoginDiario = false;
          render();
        });
      banner
        .querySelector('#btn-resgatar-login-diario')
        ?.addEventListener('click', () => {
          if (!save.loginDiario) return;
          const res = resgatarLoginDiario(
            save.personagem,
            save.loginDiario,
            Date.now()
          );
          if (res.sucesso) {
            tocarSomLoot();
            adicionarToast(res.mensagem, 'mochila');
            salvarJogoLocal(save);
          }
          mostrarModalLoginDiario = false;
          render();
        });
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
      win.className =
        janelaAtiva !== ultimaJanelaRenderizada
          ? 'game-window janela-abrindo'
          : 'game-window';
      win.addEventListener('pointerenter', () => {
        ponteiroSobreJanela = true;
      });
      win.addEventListener('pointerleave', () => {
        ponteiroSobreJanela = false;
        if (janelaSuja) {
          janelaSuja = false;
          atualizarJanelaAtiva();
        }
      });
      if (janelaPos) {
        win.style.left = `${janelaPos.x}px`;
        win.style.top = `${janelaPos.y}px`;
        win.style.transform = 'none';
      }

      const winHeader = document.createElement('div');
      winHeader.className = 'game-window-header';
      const iconeJanela =
        ICONES_HUD_NINJA[
          janelaAtiva === 'codice'
            ? 'mais'
            : (janelaAtiva as keyof typeof ICONES_HUD_NINJA)
        ] ?? ICONES_HUD_NINJA.mais;
      winHeader.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px"><img src="${iconeJanela}" width="18" height="18" style="image-rendering:pixelated" alt="" /><strong>${TITULOS_JANELAS[janelaAtiva]}</strong></span>`;

      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.className =
        window.innerWidth <= 768 ? 'btn-icone btn-sm-text' : 'btn-icone btn-close';
      btnClose.textContent = window.innerWidth <= 768 ? '← Voltar' : 'X';
      btnClose.addEventListener('click', () => {
        janelaAtiva = null;
        tocarSomUiFechar();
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
    if (scrollPreservado > 0) {
      const novoWinBody = container.querySelector(
        '.game-window .game-window-body'
      ) as HTMLElement | null;
      if (novoWinBody) novoWinBody.scrollTop = scrollPreservado;
    }
    ultimaJanelaRenderizada = janelaAtiva;
    renderizarToasts();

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

  function calcularBadgesHud(): Partial<Record<JanelaAtiva, number>> {
    const { personagem, diarioAbates } = save;
    const chefes = save.estadoCaca.chefesDerrotados ?? save.chefesDerrotados ?? {};
    const trilha = save.trilhaMissao ?? 'com-historia';
    const missoesProntas = CATALOGO_MISSOES.filter(
      (m) =>
        m.trilha === trilha &&
        !save.missoesConcluidas.includes(m.id) &&
        m.verificarConcluida(personagem, diarioAbates, chefes)
    ).length;
    const contratosProntos = (save.quadroContratos?.contratos ?? []).filter(
      (c) => !c.entregue && progressoContrato(personagem, c) >= c.quantidadeNecessaria
    ).length;
    const cartasLivres = Object.values(personagem.cartasLivres ?? {}).reduce(
      (acc, v) => acc + v,
      0
    );
    return {
      habilidades:
        personagem.pontosHabilidadeLivres +
        (podeIniciarProvaClasse(personagem).pode ? 1 : 0),
      ficha: personagem.pontosAtributoLivres,
      cartas: cartasLivres,
      mais: missoesProntas + contratosProntos,
    };
  }

  function avancarTutorialSeNecessario(): void {
    const passo = save.tutorialPasso;
    if (typeof passo !== 'number') return;
    const { personagem, estadoCaca } = save;
    if (passo === 0 && estadoCaca.cacando) {
      save.tutorialPasso = 1;
    } else if (
      passo === 1 &&
      Object.values(personagem.habilidadesAprendidas).some((n) => n > 0)
    ) {
      save.tutorialPasso = 2;
    } else if (
      passo === 2 &&
      personagem.pontosAtributoLivres < PONTOS_INICIAIS_ATRIBUTO
    ) {
      save.tutorialPasso = 3;
    } else if (passo === 3 && janelaAtiva === 'mochila') {
      save.tutorialPasso = 4;
    } else if (passo === 4 && janelaAtiva === 'cidade') {
      save.tutorialPasso = 5;
    } else if (passo === 5 && janelaAtiva === 'mapas') {
      save.tutorialPasso = null;
    }
  }

  function desenharMinimapa(): void {
    const minimap = document.getElementById('hud-minimap') as HTMLCanvasElement | null;
    if (!minimap) return;
    const ctx = minimap.getContext('2d');
    if (!ctx) return;

    const sx = minimap.width / MAPA_LARGURA;
    const sy = minimap.height / MAPA_ALTURA;

    const cenarioMiniId = save.estadoCaca.emCidade
      ? 'cidade-aurora'
      : save.estadoCaca.mapaAtualId;
    const cenarioMini = !save.estadoCaca.emTorre
      ? carregarCenarioMapa(cenarioMiniId)
      : null;
    if (cenarioMini) {
      ctx.drawImage(cenarioMini, 0, 0, minimap.width, minimap.height);
    } else {
      ctx.fillStyle = '#0d0b12';
      ctx.fillRect(0, 0, minimap.width, minimap.height);
    }

    if (save.estadoCaca.emCidade) {
      ctx.fillStyle = '#3b3648';
      for (const obs of OBSTACULOS_CIDADE) {
        ctx.fillRect(
          Math.round(obs.x * sx),
          Math.round(obs.y * sy),
          Math.max(3, Math.round(obs.w * sx)),
          Math.max(3, Math.round(obs.h * sy))
        );
      }
      ctx.fillStyle = '#ffd75e';
      for (const npc of NPCS_CIDADE) {
        ctx.fillRect(Math.round(npc.x * sx) - 1, Math.round(npc.y * sy) - 1, 3, 3);
      }
      ctx.fillStyle = '#5fd3f5';
      ctx.fillRect(
        Math.round(save.estadoCaca.jogadorX * sx) - 2,
        Math.round(save.estadoCaca.jogadorY * sy) - 2,
        4,
        4
      );
      return;
    }

    // Zonas de bônus (destaque para Zona Abençoada no minimapa)
    if (!save.estadoCaca.emCidade && save.estadoCaca.zonasAtivas) {
      for (const z of save.estadoCaca.zonasAtivas) {
        if (z.tipo === 'zona_abencoada') {
          ctx.fillStyle = 'rgba(124, 242, 255, 0.35)';
          ctx.strokeStyle = '#7cf2ff';
          ctx.lineWidth = 1;
          ctx.fillRect(Math.round(z.x * sx), Math.round(z.y * sy), Math.max(4, Math.round(z.w * sx)), Math.max(4, Math.round(z.h * sy)));
          ctx.strokeRect(Math.round(z.x * sx), Math.round(z.y * sy), Math.max(4, Math.round(z.w * sx)), Math.max(4, Math.round(z.h * sy)));
        } else {
          ctx.fillStyle = z.tipo === 'veio_dourado' ? 'rgba(255, 215, 94, 0.16)' : 'rgba(95, 174, 79, 0.16)';
          ctx.fillRect(Math.round(z.x * sx), Math.round(z.y * sy), Math.max(3, Math.round(z.w * sx)), Math.max(3, Math.round(z.h * sy)));
        }
      }
    }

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

    // Membros do grupo
    if (grupoAtivo) {
      ctx.fillStyle = '#38e8ff';
      for (const m of grupoAtivo.membros) {
        if (m.nick === save.personagem.nome || m.mapaId !== save.estadoCaca.mapaAtualId) continue;
        ctx.fillRect(Math.round(m.x * sx) - 1, Math.round(m.y * sy) - 1, 3, 3);
      }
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

    const deltaCoroas = personagem.coroas - coroasUltimas;
    if (deltaCoroas !== 0) {
      coroasUltimas = personagem.coroas;
      if (deltaCoroas > 0) {
        coroasGanhasSessao += deltaCoroas;
        coroasGanhasHoje += deltaCoroas;
        try {
          localStorage.setItem(
            'aurora_coroas_hoje_v1',
            JSON.stringify({ data: dataHojeBr, total: coroasGanhasHoje })
          );
        } catch {
          // ignore
        }
      }
      spawnDeltaCoroas(deltaCoroas);
    }
    if (Math.abs(personagem.coroas - coroasExibidas) <= 1) {
      coroasExibidas = personagem.coroas;
    } else {
      coroasExibidas += (personagem.coroas - coroasExibidas) * 0.35;
    }
    const coroasValEl = document.getElementById('hud-coroas-val');
    if (coroasValEl) coroasValEl.textContent = formatarCoroas(coroasExibidas);
    const selosValEl = document.getElementById('hud-selos-val');
    if (selosValEl) selosValEl.textContent = String(personagem.selosCaca ?? 0);
    const almasValEl = document.getElementById('hud-almas-val');
    if (almasValEl) almasValEl.textContent = String(personagem.almasEstelares ?? 0);
    const coroasTipEl = document.getElementById('hud-coroas-tooltip');
    if (coroasTipEl) {
      const horasSessao = Math.max(1 / 3600, (Date.now() - coroasSessaoInicioMs) / 3_600_000);
      const porHora = Math.round(coroasGanhasSessao / horasSessao);
      const meta = estimarCustoProximoRefino(personagem);
      coroasTipEl.innerHTML = `
        <div><strong>Coroas:</strong> ${personagem.coroas.toLocaleString('pt-BR')}</div>
        <div><strong>Sessão:</strong> ${porHora.toLocaleString('pt-BR')}/h</div>
        <div><strong>Ganho hoje:</strong> ${coroasGanhasHoje.toLocaleString('pt-BR')}</div>
        <div><strong>${meta.nomeMeta}:</strong> ${
          meta.faltam > 0
            ? `faltam ${meta.faltam.toLocaleString('pt-BR')}`
            : 'pronto!'
        }</div>
      `;
    }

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

    const zoneBuffEl = document.getElementById('hud-zone-buff');
    if (zoneBuffEl) {
      const zAtual =
        !estadoCaca.emCidade && !estadoCaca.emTorre && !estadoCaca.masmorraAtiva && !estadoCaca.raideAtiva
          ? obterZonaNoPonto(estadoCaca.zonasAtivas, estadoCaca.jogadorX, estadoCaca.jogadorY)
          : null;
      if (zAtual) {
        zoneBuffEl.style.display = 'flex';
        const corZ =
          zAtual.tipo === 'zona_abencoada'
            ? '#7cf2ff'
            : zAtual.tipo === 'veio_dourado'
              ? '#ffd75e'
              : '#5fae4f';
        const iconeZ =
          zAtual.tipo === 'zona_abencoada' ? '✦' : zAtual.tipo === 'veio_dourado' ? '🪙' : '🌿';
        const partes: string[] = [];
        if (zAtual.bonusXp > 0) partes.push(`+${Math.round(zAtual.bonusXp * 100)}% XP`);
        if (zAtual.bonusCoroas > 0) partes.push(`+${Math.round(zAtual.bonusCoroas * 100)}% Coroas`);
        zoneBuffEl.style.borderColor = corZ;
        zoneBuffEl.style.color = corZ;
        zoneBuffEl.textContent = `${iconeZ} ${zAtual.nome} (${partes.join(' · ')})`;
      } else {
        zoneBuffEl.style.display = 'none';
      }
    }

    if (estadoCaca.avisoZonaAbencoadaPendente) {
      const nomeMapaZona = estadoCaca.avisoZonaAbencoadaPendente;
      estadoCaca.avisoZonaAbencoadaPendente = null;
      if (estadoNuvemUi.usuario) {
        void enviarMensagemChatNuvem(
          'global',
          'Anúncio',
          `Uma Zona Abençoada surgiu em ${nomeMapaZona}! (+100% XP e Coroas)`
        );
      }
    }

    // Atualiza cooldowns & SP na barra 1..9
    for (let i = 0; i < 9; i += 1) {
      const btn = document.getElementById(`hud-skill-slot-${i}`);
      const cdEl = document.getElementById(`hud-slot-cd-${i}`);
      const habId =
        save.atalhosSkills?.[i] ?? save.configBot.ataque.rotacaoHabilidades[i];
      if (!btn || !habId) continue;
      const habDef = buscarHabilidadeClasse(personagem.classe, habId);
      if (!habDef) continue;
      const semSp = personagem.sp < habDef.custoSp;
      btn.style.filter = semSp ? 'grayscale(1)' : 'none';
      btn.style.opacity = semSp ? '0.55' : '1';
      if (cdEl) {
        const ticksCd = estadoCaca.recargaHabilidades[habId] ?? 0;
        if (ticksCd > 0) {
          const cdSeg = Math.ceil(ticksCd / 20);
          const pct =
            habDef.recargaTicks > 0
              ? Math.min(1, ticksCd / habDef.recargaTicks)
              : 0;
          const deg = Math.round(pct * 360);
          cdEl.style.display = 'flex';
          cdEl.style.background = `conic-gradient(rgba(0,0,0,0.72) ${deg}deg, transparent 0deg)`;
          cdEl.textContent = `${cdSeg}s`;
        } else {
          cdEl.style.display = 'none';
        }
      }
    }

    // Atualiza painel de alvo MMO no topo
    const alvoAtual = estadoCaca.monstrosNoMapa.find(
      (m) => m.uid === estadoCaca.alvoMonstroUid && m.vivo
    );
    const targetPanel = document.getElementById('hud-target-panel');
    if (targetPanel) {
      if (alvoAtual) {
        targetPanel.style.display = 'flex';
        const imgEl = document.getElementById('hud-target-img') as HTMLImageElement | null;
        if (imgEl) {
          const fallbackSrc = obterArteMonstro(alvoAtual.definicao.id).faceset;
          const novoSrc = obterUrlSpriteMonstro(alvoAtual.definicao.id);
          if (imgEl.getAttribute('data-mob-id') !== alvoAtual.definicao.id) {
            imgEl.setAttribute('data-mob-id', alvoAtual.definicao.id);
            imgEl.onerror = () => {
              imgEl.onerror = null;
              imgEl.src = fallbackSrc;
            };
            imgEl.src = novoSrc;
          }
        }
        const nomeEl = document.getElementById('hud-target-nome');
        if (nomeEl) nomeEl.textContent = alvoAtual.definicao.nome;
        const lvlEl = document.getElementById('hud-target-lvl');
        if (lvlEl) {
          const diff = alvoAtual.definicao.nivel - personagem.nivelBase;
          lvlEl.style.color =
            diff >= 5
              ? '#ff6b6b'
              : diff >= 1
                ? '#ffd75e'
                : diff >= -5
                  ? '#f5f2ec'
                  : '#8fdc5a';
          lvlEl.textContent = `Nv.${alvoAtual.definicao.nivel}`;
        }
        const hpBarT = document.getElementById('hud-target-hp-bar');
        if (hpBarT) {
          const pctT = Math.max(
            0,
            Math.min(100, Math.round((alvoAtual.hpAtual / alvoAtual.hpMaximo) * 100))
          );
          hpBarT.style.width = `${pctT}%`;
        }
        const hpTextT = document.getElementById('hud-target-hp-text');
        if (hpTextT) hpTextT.textContent = `${alvoAtual.hpAtual}/${alvoAtual.hpMaximo}`;
        const elemT = document.getElementById('hud-target-elem');
        if (elemT) {
          const { elemento, nivel } = obterElementoMonstro(alvoAtual.definicao);
          const fraq = fraquezaElemental(elemento);
          const prefixo = alvoAtual.isChefe
            ? 'Chefe · '
            : alvoAtual.isElite
              ? 'Elite · '
              : '';
          const statusTxt =
            alvoAtual.statusAtivos && alvoAtual.statusAtivos.length > 0
              ? ` · ${alvoAtual.statusAtivos
                  .map((s) =>
                    s.tipo === 'congelar'
                      ? '❄'
                      : s.tipo === 'atordoar'
                        ? '⚡'
                        : s.tipo === 'veneno'
                          ? '☠'
                          : '🩸'
                  )
                  .join('')}`
              : '';
          const fraqHtml = fraq
            ? ` · <span style="color:${COR_ELEMENTO[fraq]}">Fraco: ${ROTULO_ELEMENTO[fraq]}</span>`
            : '';
          elemT.innerHTML = `${prefixo}<span style="color:${COR_ELEMENTO[elemento]}">${ROTULO_ELEMENTO[elemento]} ${nivel}</span>${fraqHtml}${statusTxt}`;
        }
        const btnIscaHud = document.getElementById('hud-btn-isca') as HTMLButtonElement | null;
        if (btnIscaHud) {
          const defPet = buscarMascotePorMonstroId(alvoAtual.definicao.id);
          const podeIsca =
            Boolean(defPet) &&
            alvoAtual.hpAtual / Math.max(1, alvoAtual.hpMaximo) <= 0.3 &&
            contarItemPorId(personagem, defPet!.iscaItemId) >= 1;
          btnIscaHud.style.display = podeIsca ? 'inline-block' : 'none';
        }
      } else {
        targetPanel.style.display = 'none';
      }
    }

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

    const evWrap = document.getElementById('hud-event-wrap');
    if (evWrap) {
      if (estadoCaca.eventoMapa) {
        evWrap.style.display = 'block';
        const seg = Math.max(0, Math.ceil(estadoCaca.eventoMapa.ticksRestantes / 20));
        const min = Math.floor(seg / 60);
        const rem = seg % 60;
        const nomeEv = document.getElementById('hud-event-nome');
        const descEv = document.getElementById('hud-event-desc');
        if (nomeEv) {
          nomeEv.textContent = `Evento: ${estadoCaca.eventoMapa.nome} (${min}:${String(rem).padStart(2, '0')})`;
        }
        if (descEv) {
          descEv.textContent = `— ${estadoCaca.eventoMapa.descricao}`;
        }
      } else {
        evWrap.style.display = 'none';
      }
    }

    if (estadoCaca.emTorre) {
      const totalOnda = Math.max(1, estadoCaca.monstrosNoMapa.length);
      const mortosOnda = estadoCaca.monstrosNoMapa.filter((m) => !m.vivo).length;
      const pctOnda = Math.round((mortosOnda / totalOnda) * 100);
      const segTorre = Math.floor((estadoCaca.torreTicksAndar ?? 0) / 20);
      const minT = Math.floor(segTorre / 60);
      const remT = segTorre % 60;
      const elAndar = document.getElementById('hud-torre-andar');
      if (elAndar) {
        elAndar.textContent = `Torre Infinita · Andar ${estadoCaca.torreAndar ?? 1}`;
      }
      const elTempo = document.getElementById('hud-torre-tempo');
      if (elTempo) {
        elTempo.textContent = `${minT}:${String(remT).padStart(2, '0')}`;
      }
      const elBar = document.getElementById('hud-torre-bar');
      if (elBar) elBar.style.width = `${pctOnda}%`;
      const elProg = document.getElementById('hud-torre-progresso');
      if (elProg) elProg.textContent = `Onda: ${mortosOnda}/${totalOnda}`;
      const elPausa = document.getElementById('hud-torre-pausa');
      if (elPausa && estadoCaca.torrePausaTicks) {
        elPausa.textContent = `${Math.max(1, Math.ceil(estadoCaca.torrePausaTicks / 20))}s`;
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

    const badges = calcularBadgesHud();
    for (const key of ['habilidades', 'ficha', 'cartas', 'mais'] as JanelaAtiva[]) {
      const el = document.getElementById(`hud-badge-${key}`);
      if (!el) continue;
      const val = badges[key] ?? 0;
      if (val > 0) {
        el.style.display = 'block';
        el.textContent = String(val);
      } else {
        el.style.display = 'none';
      }
    }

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
    const provaAntes = podeIniciarProvaClasse(save.personagem).pode;
    const desbloqueadasAntes = new Set(
      DEFINICOES_CLASSES[save.personagem.classe]
        ? SKILLS.filter(
            (s) =>
              s.classe === save.personagem.classe &&
              requisitosHabilidadeAtendidos(
                save.personagem.classe,
                save.personagem.habilidadesAprendidas,
                s.id
              ).atendidos
          ).map((s) => s.id)
        : []
    );
    const mapaAntes = save.estadoCaca.mapaAtualId;
    const cacandoAntes = save.estadoCaca.cacando;
    const emCidadeAntes = save.estadoCaca.emCidade;
    const recAntes = save.estadoCaca.ticksRecuperacaoRestantes > 0;
    const cartaAntes = save.estadoCaca.destaqueCarta?.cartaId ?? null;
    const emTorreAntes = Boolean(save.estadoCaca.emTorre);
    const torreResumoAntes = save.estadoCaca.torreResumoAndar?.andar ?? null;

    let executouTick = false;
    let craftConcluiu = false;
    let ticksNoQuadro = 0;
    while (acumuladorTickMs >= DURACAO_TICK_MS && ticksNoQuadro < 20) {
      acumuladorTickMs -= DURACAO_TICK_MS;
      ticksNoQuadro += 1;
      executouTick = true;

      if (canalMapaConn?.estaAutoritativo()) {
        // Com servidor autoritativo ativo, o navegador não simula processarTickCombate; apenas interpola snapshots.
        continue;
      }

      const cartaTickAntes = save.estadoCaca.destaqueCarta?.cartaId ?? null;
      const abatesTickAntes = save.estadoCaca.totalAbates;
      const nivelBaseTickAntes = save.personagem.nivelBase;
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
          save.quadroContratos,
          save.torre,
          save.masmorras,
          save.raideSemanal
        );
      }
      if (!save.missoesDoDia) {
        save.missoesDoDia = criarEstadoMissoesDoDiaPadrao(agoraMs);
      } else {
        garantirMissoesDoDia(save.missoesDoDia, agoraMs);
      }
      const dAbates = save.estadoCaca.totalAbates - abatesTickAntes;
      const dNiveis = save.personagem.nivelBase - nivelBaseTickAntes;
      if (dAbates > 0) {
        for (const tit of registrarProgressoTarefa(save.missoesDoDia, 'abater_150', dAbates)) {
          adicionarToast(`Tarefa concluída: ${tit}!`, 'missoes_dia');
        }
      }
      if (dNiveis > 0) {
        for (const tit of registrarProgressoTarefa(save.missoesDoDia, 'subir_5_niveis', dNiveis)) {
          adicionarToast(`Tarefa concluída: ${tit}!`, 'missoes_dia');
        }
      }
      if ((save.filaCraft?.length ?? 0) > 0) {
        if (!save.profissoes) save.profissoes = criarEstadoProfissoesPadrao();
        const craftsFeitos = processarFilaCraft(
          save.personagem,
          save.profissoes,
          save.filaCraft!,
          agoraMs
        );
        for (const cr of craftsFeitos) {
          tocarSomLoot();
          const qInfo = INFO_QUALIDADE[cr.qualidade];
          adicionarToast(
            `Craft pronto: ${cr.itemNome} (${qInfo.nome})!`,
            'mochila'
          );
          craftConcluiu = true;
        }
      }

      if (dAbates > 0 || dNiveis > 0) {
        const resConq = avaliarConquistas(save);
        save.conquistasDesbloqueadas = resConq.desbloqueadas;
        save.personagem.bonusConquistaXpPercent = resConq.bonusXpPercent;
        for (const cNova of resConq.novas) {
          tocarSomNivel();
          adicionarToast(`🏆 Conquista: ${cNova.nome} (+${cNova.pontos} pts)!`, 'mais');
        }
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
        else if (ev.tipo === 'loot') tocarSomLoot();
        else if (ev.tipo === 'dano' || ev.tipo === 'skill') tocarSomAtaque();
      }
      if (
        save.estadoCaca.destaqueCarta &&
        save.estadoCaca.destaqueCarta.cartaId !== cartaTickAntes
      ) {
        tocarSomCarta();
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
    if (save.personagem.nivelClasse > nivelClasseAntes) {
      adicionarToast(
        `Nível de classe ${save.personagem.nivelClasse}! +1 ponto de habilidade`,
        'habilidades'
      );
      for (const s of SKILLS) {
        if (
          s.classe === save.personagem.classe &&
          !desbloqueadasAntes.has(s.id) &&
          requisitosHabilidadeAtendidos(
            save.personagem.classe,
            save.personagem.habilidadesAprendidas,
            s.id
          ).atendidos
        ) {
          adicionarToast(`Nova skill liberada: ${s.nome}`, 'habilidades');
        }
      }
    }
    if (!provaAntes && podeIniciarProvaClasse(save.personagem).pode) {
      adicionarToast('Pronto para a prova de evolução de classe!', 'habilidades');
    }
    if (
      save.estadoCaca.emCidade &&
      npcPendenteCidade &&
      Math.hypot(
        npcPendenteCidade.x - save.estadoCaca.jogadorX,
        npcPendenteCidade.y - save.estadoCaca.jogadorY
      ) <= 34
    ) {
      const npc = npcPendenteCidade;
      npcPendenteCidade = null;
      npcAtivoCidade = npc;
      if (npc.id === 'classes') {
        janelaAtiva = 'habilidades';
      } else if (npc.id === 'armazem') {
        janelaAtiva = 'mochila';
      } else if (npc.id === 'masmorras') {
        janelaAtiva = 'masmorras';
      } else if (npc.id === 'ferreiro') {
        estadoProfissoesUi.aba = 'oficina';
        subAbaMais = 'profissoes';
        janelaAtiva = 'mais';
      } else {
        janelaAtiva = 'cidade';
      }
      tocarSomUiAbrir();
      return { houveTick: executouTick, mudancaEstrutural: true };
    }

    const mudancaEstrutural =
      executouTick &&
      (save.personagem.nivelBase !== nivelBaseAntes ||
        save.personagem.nivelClasse !== nivelClasseAntes ||
        save.personagem.classe !== classeAntes ||
        save.estadoCaca.mapaAtualId !== mapaAntes ||
        save.estadoCaca.cacando !== cacandoAntes ||
        save.estadoCaca.emCidade !== emCidadeAntes ||
        (save.estadoCaca.ticksRecuperacaoRestantes > 0) !== recAntes ||
        Boolean(save.estadoCaca.emTorre) !== emTorreAntes ||
        (save.estadoCaca.torreResumoAndar?.andar ?? null) !== torreResumoAntes ||
        cartaDepois !== cartaAntes ||
        craftConcluiu);

    return { houveTick: executouTick, mudancaEstrutural };
  }

  function loopAnimacao(agoraPerfMs: number): void {
    const { houveTick, mudancaEstrutural } = avancarLogica(agoraPerfMs);
    if (!document.hidden) {
      if (mudancaEstrutural) {
        if (janelaAtiva !== null) {
          atualizarHud();
          atualizarJanelaAtiva();
        } else {
          render();
        }
        ultimoHudMs = agoraPerfMs;
      } else if (houveTick && agoraPerfMs - ultimoHudMs >= 200) {
        atualizarHud();
        ultimoHudMs = agoraPerfMs;
      }
      const alphaTick = Math.min(
        1,
        Math.max(0, acumuladorTickMs / DURACAO_TICK_MS)
      );
      const minDelta = configJogador.graficos.fpsLimite === 30 ? 32 : 0;
      if (agoraPerfMs - ultimoFrameDesenhoMs >= minDelta) {
        ultimoFrameDesenhoMs = agoraPerfMs;
        try {
          renderizadorMapa.desenhar(
            canvasMapa,
            save.personagem,
            save.estadoCaca,
            alphaTick,
            agoraPerfMs,
            {
              qualidade: configJogador.graficos.qualidade,
              mostrarNomes: configJogador.graficos.mostrarNomes,
              mostrarHp: configJogador.graficos.mostrarHp,
              mostrarDano: configJogador.graficos.mostrarDano,
              mostrarOutrosJogadores: configJogador.graficos.mostrarOutrosJogadores,
              esconderChapeu: configJogador.graficos.esconderChapeu,
              editorColisao: estadoDebugUi.editorColisaoAtivo,
              outrosJogadores: Array.from(outrosJogadoresMapa.values()),
              marcadoresNpc: save.estadoCaca.emCidade
                ? Object.fromEntries(
                    NPCS_CIDADE.map((n) => [
                      n.id,
                      marcadorNpcCidade(
                        n.id,
                        save.personagem,
                        save.missoesConcluidas,
                        save.diarioAbates,
                        save.chefesDerrotados
                      ),
                    ])
                  )
                : undefined,
            }
          );
        } catch (err) {
          console.error('[MapRenderer]', err);
        }
      }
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
    if (!realtimeConfigurado() || !configJogador.privacidade.aparecerOnline) return;
    garantirCanalMapa();
    canalMapaConn?.enviarPosicao(montarPayloadMapaAtual());
  }, 500);
  garantirCanalMapa();

  window.setInterval(() => {
    if (
      estadoNuvemUi.usuario &&
      estadoNuvemUi.personagemAtivoId &&
      !filaAcoesCtrl.temAcoesPendentes() &&
      !canalMapaConn?.estaAutoritativo()
    ) {
      const charId = estadoNuvemUi.personagemAtivoId;
      const resumoSync = {
        mapaId: save.estadoCaca.mapaAtualId,
        duracaoSeg: 60,
        abatesPorMonstro: {},
        itensColetados: [],
        coroasGanhas: 0,
        coroasGastas: 0,
        nivelBase: save.personagem.nivelBase,
        nivelClasse: save.personagem.nivelClasse,
      };
      void sincronizarPersonagemNuvem(charId, save, resumoSync).then((res) => {
        if (filaAcoesCtrl.temAcoesPendentes()) return;
        if (res.sucesso && res.saveServidor) {
          save = res.saveServidor;
          estadoNuvemUi.ultimoSyncTexto = `Servidor: ${new Date().toLocaleTimeString(
            'pt-BR'
          )}`;
          salvarJogoLocal(save);
          atualizarHud();
          atualizarJanelaAtiva();
        } else if (!res.sucesso && res.saveServidor) {
          save = res.saveServidor;
          adicionarToast(`Sync recusado: ${res.mensagem}`, 'mais');
          salvarJogoLocal(save);
          atualizarHud();
          atualizarJanelaAtiva();
        }
      });
    }
  }, 60000);

  window.addEventListener('beforeunload', () => {
    salvarJogoLocal(save);
  });

  window.addEventListener(
    'pointerdown',
    () => {
      tocarMusicaMapa(save.estadoCaca.mapaAtualId);
    },
    { once: true }
  );

  void atualizarEstadoNuvem(estadoNuvemUi, () => {
    if (estadoNuvemUi.usuario) {
      if (telaInicial === 'titulo' || telaInicial === 'login') {
        if (
          !estadoNuvemUi.usuario.is_anonymous &&
          existeSaveLocal() &&
          !localStorage.getItem(CHAVE_IMPORT_LOCAL_OFERECIDO)
        ) {
          mostrarImportacaoLocal = true;
        }
        telaInicial = 'selecao';
      }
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
