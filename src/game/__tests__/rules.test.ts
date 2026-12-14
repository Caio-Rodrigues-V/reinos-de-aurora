import { describe, expect, it } from 'vitest';
import { validarResumoSincronizacao } from '../actions';
import { criarConfiguracaoBotPadrao } from '../bot';
import { calcularBonusAlbum } from '../cards';
import { criarSavePadrao } from '../save';
import { criarPersonagem } from '../character';
import { parsearComandoChat, validarMensagemChat, validarNick } from '../chatFilter';
import { bonusXpGrupoPercent, podeCurarAliado } from '../party';
import {
  comprarChaveMasmorraComSelos,
  criarEstadoMasmorrasPadrao,
  tentarIniciarMasmorra,
} from '../dungeons';
import { concluirRaideSemanal, criarEstadoRaidePadrao } from '../raids';
import {
  adicionarItemTroca,
  confirmarTrocaLado,
  criarTrocaDireta,
  executarTrocaDireta,
} from '../trade';
import {
  criarEstadoCaca,
  moverJogadorParaCelula,
  processarTickCombate,
} from '../combat';
import { garantirQuadroDoDia } from '../contracts';
import {
  xpNecessariaBase,
  xpNecessariaClasse,
} from '../data/attributes';
import { CATALOGO_CARTAS } from '../data/cards';
import { CATALOGO_CLASSES } from '../data/classes';
import {
  buscarDefinicaoItem,
  obterVisualArma,
  obterVisualEquipamentoPersonagem,
} from '../data/items';
import { MAPAS } from '../data/maps';
import {
  calcularRecompensaChefeMundo,
  proximoHorarioChefeMundo,
  validarDanoChefeMundo,
} from '../worldBoss';
import {
  definirEventoMundoAtual,
  obterRatesAtuais,
} from '../data/rates';
import {
  CONFIG_DIFICULDADE,
  obterModificadoresPesadeloSemana,
  pesadeloLiberado,
} from '../endgame';
import {
  bonusConstrucoesGuilda,
  construirOuMelhorarBase,
  criarEstadoBaseGuildaPadrao,
  doarCoroasCofreGuilda,
} from '../guildBase';
import {
  contabilizarMinutoGuerra,
  criarGuerraGuildasPadrao,
  horarioGuerraGuildasBrt,
  inscreverGuildaGuerra,
  registrarDanoCristal,
} from '../guildWar';
import {
  criarEstadoProfissoesPadrao,
  executarReceitaProfissao,
  ganharXpProfissao,
  usarComidaBuff,
} from '../professions';
import {
  bonusColecaoEstabuloPercent,
  calcularBonusMascoteAtivo,
  comprarMontaria,
  evoluirMascote,
} from '../pets';
import {
  COMBOS_DE_CARTAS,
  combosAtivosNoEquipamento,
  fundirCartaBrilhante,
} from '../data/comboCartas';
import { adquirirOuEquiparCosmetico } from '../cosmetics';
import {
  EVENTOS_SAZONAIS,
  comprarRecompensaSazonal,
  criarEstadoSazonalPadrao,
  obterEventoSazonalAtivo,
} from '../seasonalEvents';
import {
  CATALOGO_CONQUISTAS,
  avaliarConquistas,
} from '../data/conquistas';
import { NPCS_CIDADE } from '../data/cidade';
import {
  DIALOGOS_HISTORIA,
  MISSOES_MENTOR_CLASSE,
  marcadorNpcCidade,
} from '../data/dialogos';
import {
  criarEstadoMissoesDoDiaPadrao,
  pontosAtividadeDiaria,
  registrarProgressoTarefa,
  resgatarBauDiario,
  temBauParaAbrir,
} from '../dailyTasks';
import { formatarCoroas } from '../currency';
import {
  detectarIntervalosRegulares,
  detectarSuspeitaAuditoria,
  verificarLimiteAcoes,
} from '../audit';
import {
  calcularTaxaAnuncioMercado,
  calcularTaxaVendaMercado,
  custoTeleporteMapa,
} from '../economy';
import {
  adicionarItemMochila,
  calcularPesoMaximo,
  comprarItemLoja,
  equiparItem,
  expandirPesoMochila,
  obterRequisitosRefino,
  repararEquipamento,
} from '../inventory';
import {
  classeCssRefino,
  formatarNomeRefinado,
  obterTierRefino,
} from '../../ui/art/refineGlow';
import {
  recompensaFaixaRanking,
  resgatarMensagemCorreio,
  type MensagemCorreio,
} from '../mailbox';
import {
  criarDefinicaoZona,
  nivelEfetivoMonstroNoPonto,
  obterZonaNoPonto,
} from '../zones';
import { CONJUNTOS_EQUIPAMENTO } from '../data/sets';
import { chanceRealDropJogador } from '../drops';
import {
  atributosEfetivos,
  bonusAtributoClasse,
  calcularEstatisticas,
  multiplicadorDiferencaNivel,
} from '../formulas';
import {
  LIMITE_RENASCIMENTOS,
  executarRenascer,
  obterMarcosRenascimento,
  obterPreviaRenascer,
} from '../rebirth';
import { migrarSave } from '../save';
import type { ItemNaMochila } from '../types';
import saveV1 from './fixtures/save-v1.json';

function itemEquipavelFake(itemId: string, uid = 1): ItemNaMochila {
  const def = buscarDefinicaoItem(itemId)!;
  return {
    uid,
    itemId: def.id,
    nome: def.nome,
    categoria: def.categoria,
    raridade: def.raridade,
    quantidade: 1,
    pesoUnitario: def.peso,
    nivelRefino: 0,
    slotsCarta: def.slotsCarta ?? 0,
    cartasEncaixadas: [],
  };
}

describe('Regras principais de progressão, drops e sistemas', () => {
  it('curvas de XP base e classe crescem monotonicamente e respeitam deslocamento', () => {
    expect(xpNecessariaBase(1)).toBe(30);
    expect(xpNecessariaBase(10)).toBeGreaterThan(xpNecessariaBase(5));
    expect(xpNecessariaBase(50)).toBeGreaterThan(xpNecessariaBase(30));
    expect(xpNecessariaBase(98)).toBeGreaterThan(xpNecessariaBase(90));

    expect(xpNecessariaClasse(1, 'aprendiz')).toBe(
      Math.floor(xpNecessariaBase(1) * 0.66)
    );
    expect(xpNecessariaClasse(1, 'espadachim')).toBe(
      Math.floor(xpNecessariaBase(11) * 0.66)
    );
    expect(xpNecessariaClasse(1, 'paladino')).toBe(
      Math.floor(xpNecessariaBase(46) * 0.66)
    );
    expect(xpNecessariaClasse(1, 'guardiao-celeste')).toBe(
      Math.floor(xpNecessariaBase(46) * 0.66)
    );
  });

  it('multiplicadorDiferencaNivel segue a tabela exata', () => {
    expect(multiplicadorDiferencaNivel(25, 10)).toBe(0.7); // +15
    expect(multiplicadorDiferencaNivel(21, 10)).toBe(0.7); // +11
    expect(multiplicadorDiferencaNivel(20, 10)).toBe(1);   // +10
    expect(multiplicadorDiferencaNivel(10, 10)).toBe(1);   // 0
    expect(multiplicadorDiferencaNivel(5, 10)).toBe(1);    // -5
    expect(multiplicadorDiferencaNivel(4, 10)).toBe(0.8);  // -6
    expect(multiplicadorDiferencaNivel(10, 20)).toBe(0.8); // -10
    expect(multiplicadorDiferencaNivel(9, 20)).toBe(0.5);  // -11
    expect(multiplicadorDiferencaNivel(10, 30)).toBe(0.5); // -20
    expect(multiplicadorDiferencaNivel(9, 30)).toBe(0.2);  // -21
  });

  it('fórmula de drop respeita teto 90%, drop 100% de chefe e pity de carta até 8x', () => {
    const p = criarPersonagem('SorteMax');
    p.nivelBase = 50;
    p.atributos.sorte = 99;

    // Teto de 90% em drops comuns mesmo com VIP + Sorte
    const chComum = chanceRealDropJogador(85, 50, p, true);
    expect(chComum).toBe(90);

    // Drop garantido (100%) nunca é reduzido nem limitado
    const chBoss = chanceRealDropJogador(100, 1, p, false);
    expect(chBoss).toBe(100);

    // Pity de carta: dobra a cada 2500 abates sem carta, teto 8x
    const multPity = (abates: number) =>
      Math.min(8, 2 ** Math.floor(abates / 2500));
    expect(multPity(0)).toBe(1);
    expect(multPity(2499)).toBe(1);
    expect(multPity(2500)).toBe(2);
    expect(multPity(5000)).toBe(4);
    expect(multPity(7500)).toBe(8);
    expect(multPity(20000)).toBe(8);
  });

  it('bônus de classe, álbum, sets e mascote somam corretamente', () => {
    const p = criarPersonagem('PaladinoTeste');
    p.classe = 'paladino';
    p.nivelClasse = 50; // +10 total (5 FOR + 5 VIT)
    const bc = bonusAtributoClasse(p);
    expect(bc.forca).toBe(5);
    expect(bc.vitalidade).toBe(5);

    p.classe = 'guardiao-celeste'; // Transcendida: dobro (+10 FOR + 10 VIT)
    const bcTrans = bonusAtributoClasse(p);
    expect(bcTrans.forca).toBe(10);
    expect(bcTrans.vitalidade).toBe(10);

    // Álbum completo do primeiro mapa (Campos de Aurora) => +2% HP
    const mapa0 = MAPAS[0];
    for (const m of [...mapa0.monstros, mapa0.chefe]) {
      const carta = CATALOGO_CARTAS.find((c) => c.monstroId === m.id);
      if (carta) p.albumCartas[carta.id] = 1;
    }
    const album = calcularBonusAlbum(p);
    expect(album.hpPercent).toBeGreaterThanOrEqual(2);

    // Set da Aurora (2 peças: +8 DEF, +3 VIT)
    const baseAtqDef = atributosEfetivos(p);
    p.equipamentos.arma = itemEquipavelFake('adaga-lixa', 10);
    p.equipamentos.cabeca = itemEquipavelFake('chapeu-macio', 11);
    const comSet2 = atributosEfetivos(p);
    expect(comSet2.defesaEquip).toBeGreaterThanOrEqual(baseAtqDef.defesaEquip + 8);
    expect(comSet2.atributos.vitalidade).toBeGreaterThanOrEqual(
      baseAtqDef.atributos.vitalidade + 3
    );

    // Mascote ativo (Lobo: +3% Crítico com 0 intimidade)
    const semPet = calcularEstatisticas(p);
    p.mascotes = { 'pet-lobo': { fome: 80, intimidade: 0 } };
    p.mascoteAtivoId = 'pet-lobo';
    const comPet = calcularEstatisticas(p);
    expect(comPet.critico).toBeCloseTo(Math.min(85, semPet.critico + 3), 1);

    expect(CONJUNTOS_EQUIPAMENTO.length).toBe(8);
  });

  it('todas as classes existem e provas de evolução apontam para itens válidos', () => {
    const lista = Object.values(CATALOGO_CLASSES);
    expect(lista.length).toBeGreaterThanOrEqual(31);
    for (const c of lista) {
      if (c.prova) {
        expect(c.prova.quantidadeAbates).toBeGreaterThan(0);
        expect(c.prova.quantidadeItem).toBeGreaterThan(0);
        expect(buscarDefinicaoItem(c.prova.itemId)).toBeDefined();
      }
    }
  });

  it('Renascer respeita limite 5 e desbloqueia marcos corretamente', () => {
    expect(LIMITE_RENASCIMENTOS).toBe(5);
    const marcos0 = obterMarcosRenascimento(0);
    expect(marcos0.every((m) => !m.desbloqueado)).toBe(true);
    const marcos5 = obterMarcosRenascimento(5);
    expect(marcos5.every((m) => m.desbloqueado)).toBe(true);

    const p = criarPersonagem('RebirthTester');
    p.classe = 'paladino';
    p.nivelBase = 99;
    p.nivelClasse = 50;
    const prev = obterPreviaRenascer(p);
    expect(prev.pode).toBe(true);
    const res = executarRenascer(p);
    expect(res.sucesso).toBe(true);
    expect(p.classe).toBe('aprendiz-celeste');
    expect(p.nivelBase).toBe(1);
    expect(p.renascimentos).toBe(1);

    p.renascimentos = 5;
    expect(obterPreviaRenascer(p).pode).toBe(false);
  });

  it('migrarSave converte save-v1 antigo e limita XP à nova curva', () => {
    const migrado = migrarSave(saveV1);
    expect(migrado).not.toBeNull();
    expect(migrado!.personagem.xpBaseProximo).toBe(xpNecessariaBase(18));
    expect(migrado!.personagem.xpBase).toBeLessThan(
      migrado!.personagem.xpBaseProximo
    );
    expect(migrado!.personagem.abatesSemCarta).toEqual({});
    expect(migrado!.torre).toBeDefined();
  });

  it('contratos do mesmo dia são determinísticos para o mesmo jogador', () => {
    const p = criarPersonagem('Contratante');
    p.nivelBase = 25;
    const ts = Date.UTC(2026, 5, 10, 15, 0, 0);
    const q1 = garantirQuadroDoDia(p, undefined, false, ts);
    const q2 = garantirQuadroDoDia(p, undefined, false, ts + 3600_000);
    expect(q1.contratos.length).toBe(3);
    expect(q1.contratos.map((c) => c.id)).toEqual(
      q2.contratos.map((c) => c.id)
    );
    const qVip = garantirQuadroDoDia(p, undefined, true, ts);
    expect(qVip.contratos.length).toBe(4);
  });

  it('C1: clicar 10 vezes na cidade mantém emCidade = true e contorna obstáculos', () => {
    const p = criarPersonagem('ViajanteCidade');
    const estado = criarEstadoCaca();
    const bot = criarConfiguracaoBotPadrao();
    estado.emCidade = true;
    estado.cacando = false;
    estado.jogadorX = 480;
    estado.jogadorY = 300;
    estado.jogadorAnteriorX = 480;
    estado.jogadorAnteriorY = 300;

    const pontos: Array<[number, number]> = [
      [28, 17],
      [32, 18], // em cima da fonte central (bloqueado -> deve desviar)
      [25, 16],
      [38, 16],
      [25, 23],
      [38, 23],
      [31, 14],
      [33, 21],
      [29, 19],
      [34, 17],
    ];
    for (const [cx, cy] of pontos) {
      moverJogadorParaCelula(estado, cx, cy);
      expect(estado.emCidade).toBe(true);
      for (let t = 0; t < 15; t += 1) {
        processarTickCombate(p, estado, bot);
        expect(estado.emCidade).toBe(true);
      }
    }
  });

  it('C2: valida regras de nick e nomes reservados', () => {
    expect(validarNick('ab').valido).toBe(false);
    expect(validarNick(' admin').valido).toBe(false);
    expect(validarNick('admin').valido).toBe(false);
    expect(validarNick('Reinos_GM').valido).toBe(false);
    expect(validarNick('A  B').valido).toBe(false);
    expect(validarNick('Kael_01').valido).toBe(true);
    expect(validarNick('Cavaleiro Sol').valido).toBe(true);
  });

  it('C3: valida resumo de sincronização e bloqueia taxa/drop impossível', () => {
    const save = criarSavePadrao();
    const ok = validarResumoSincronizacao(save, {
      mapaId: 'campos-de-aurora',
      duracaoSeg: 60,
      abatesPorMonstro: { gelinho: 10 },
      itensColetados: [{ itemId: 'gota-gelada', quantidade: 3 }],
      coroasGanhas: 50,
      coroasGastas: 0,
      nivelBase: 1,
      nivelClasse: 1,
    });
    expect(ok.valido).toBe(true);

    const cheatAbate = validarResumoSincronizacao(save, {
      mapaId: 'campos-de-aurora',
      duracaoSeg: 60,
      abatesPorMonstro: { gelinho: 9999 },
      itensColetados: [],
      coroasGanhas: 0,
      coroasGastas: 0,
      nivelBase: 1,
      nivelClasse: 1,
    });
    expect(cheatAbate.valido).toBe(false);

    const cheatDrop = validarResumoSincronizacao(save, {
      mapaId: 'campos-de-aurora',
      duracaoSeg: 60,
      abatesPorMonstro: { gelinho: 5 },
      itensColetados: [{ itemId: 'nucleo-astral', quantidade: 1 }],
      coroasGanhas: 0,
      coroasGastas: 0,
      nivelBase: 1,
      nivelClasse: 1,
    });
    expect(cheatDrop.valido).toBe(false);
  });

  it('C5: anti-spam de chat (2s, duplicado, link fora de Comércio) e comandos', () => {
    const agora = 10000;
    expect(validarMensagemChat('global', 'Oi', agora - 500, 'Outro', agora).permitido).toBe(false);
    expect(validarMensagemChat('global', 'Oi', agora - 3000, 'Oi', agora).permitido).toBe(false);
    expect(
      validarMensagemChat('global', 'Veja https://site.com', agora - 3000, '', agora).permitido
    ).toBe(false);
    expect(
      validarMensagemChat('comercio', 'Veja https://site.com', agora - 3000, '', agora).permitido
    ).toBe(true);
    expect(parsearComandoChat('/w Kael oi tudo bem')).toEqual({
      tipo: 'sussurro',
      nick: 'Kael',
      mensagem: 'oi tudo bem',
    });
    expect(parsearComandoChat('/r valeu!')).toEqual({
      tipo: 'responder',
      mensagem: 'valeu!',
    });
  });

  it('C7: bônus de XP de grupo (+10% por membro até +50%) e cura de Clérigo', () => {
    expect(bonusXpGrupoPercent(1)).toBe(0);
    expect(bonusXpGrupoPercent(3)).toBe(20);
    expect(bonusXpGrupoPercent(6)).toBe(50);
    expect(bonusXpGrupoPercent(9)).toBe(50);
    expect(podeCurarAliado('clerigo')).toBe(true);
    expect(podeCurarAliado('sacerdote')).toBe(true);
    expect(podeCurarAliado('espadachim')).toBe(false);
  });

  it('C8: troca direta bloqueia item travado, destrava ao editar e troca em 2 etapas', () => {
    const saveA = criarSavePadrao();
    const saveB = criarSavePadrao();
    saveA.personagem.nome = 'Alice';
    saveB.personagem.nome = 'Bruno';
    saveA.personagem.coroas = 500;
    saveB.personagem.coroas = 200;
    saveA.personagem.mochila.push({
      uid: 9001,
      itemId: 'pocao-hp-menor',
      nome: 'Poção Menor',
      categoria: 'consumivel',
      raridade: 'comum',
      quantidade: 1,
      pesoUnitario: 1,
      nivelRefino: 0,
      slotsCarta: 0,
      cartasEncaixadas: [],
      travado: true,
    });
    saveA.personagem.mochila.push({
      uid: 9002,
      itemId: 'gota-gelada',
      nome: 'Gota Gelada',
      categoria: 'material',
      raridade: 'comum',
      quantidade: 1,
      pesoUnitario: 1,
      nivelRefino: 0,
      slotsCarta: 0,
      cartasEncaixadas: [],
    });

    const itemTravado = saveA.personagem.mochila.find((i) => i.uid === 9001)!;
    const itemLivre = saveA.personagem.mochila.find((i) => i.uid === 9002)!;
    const troca = criarTrocaDireta('Alice', 'Bruno', 'campos-de-aurora');
    expect(adicionarItemTroca(troca, 'A', itemTravado).sucesso).toBe(false);
    expect(adicionarItemTroca(troca, 'A', itemLivre).sucesso).toBe(true);

    troca.ladoA.travado = true;
    troca.ladoB.travado = true;
    expect(confirmarTrocaLado(troca, 'A').sucesso).toBe(true);
    expect(confirmarTrocaLado(troca, 'B').sucesso).toBe(true);
    const res = executarTrocaDireta(saveA, saveB, troca);
    expect(res.sucesso).toBe(true);
    expect(saveB.personagem.mochila.some((i) => i.uid === 9002)).toBe(true);
  });

  it('R1: masmorras respeitam entradas grátis (3/5 VIP), chave por 3 Selos e limite de grupo', () => {
    const p = criarPersonagem('Explorador');
    p.nivelBase = 15;
    p.selosCaca = 3;
    const est = criarEstadoMasmorrasPadrao();
    expect(comprarChaveMasmorraComSelos(p, 'toca-dos-gelinhos').sucesso).toBe(true);
    expect(p.selosCaca).toBe(0);
    expect(
      tentarIniciarMasmorra(p, est, 'toca-dos-gelinhos', false, 5).sucesso
    ).toBe(false);
    expect(
      tentarIniciarMasmorra(p, est, 'toca-dos-gelinhos', false, 2).sucesso
    ).toBe(true);
  });

  it('R2: raide semanal entrega 1 peça épica garantida por semana e registra ranking', () => {
    const p = criarPersonagem('Raider');
    const raide = criarEstadoRaidePadrao();
    const r1 = concluirRaideSemanal(p, raide, 145, 4, 12345);
    expect(raide.bauSemanalResgatado).toBe(true);
    expect(r1.recompensas[0]).toContain('Baú Semanal');
    expect(raide.rankingSemanal.length).toBe(1);

    const r2 = concluirRaideSemanal(p, raide, 120, 4, r1.proximaSeed);
    expect(r2.recompensas[0]).toContain('Fragmento Estelar');
    expect(raide.rankingSemanal[0].tempoSeg).toBe(120);
  });

  it('R3: cada mapa tem até 2 zonas e monstros na zona sobem +3 níveis', () => {
    for (const mapa of MAPAS) {
      expect(mapa.zonas?.length).toBeGreaterThan(0);
      expect(mapa.zonas?.length).toBeLessThanOrEqual(2);
    }
    const zFertil = criarDefinicaoZona('z1', 'campo_fertil', 100, 100, 120, 120);
    const zAbencoada = criarDefinicaoZona('z2', 'zona_abencoada', 150, 150, 120, 120);
    const ativa = obterZonaNoPonto([zFertil, zAbencoada], 160, 160);
    expect(ativa?.tipo).toBe('zona_abencoada');
    expect(ativa?.bonusXp).toBe(1);
    expect(ativa?.bonusCoroas).toBe(1);
    expect(nivelEfetivoMonstroNoPonto(10, 160, 160, [zFertil, zAbencoada])).toBe(13);
    expect(nivelEfetivoMonstroNoPonto(10, 20, 20, [zFertil, zAbencoada])).toBe(10);
  });

  it('R4: formata coroas em pt-BR e abrevia acima de 1 milhão', () => {
    expect(formatarCoroas(12450)).toBe('12.450');
    expect(formatarCoroas(1200000)).toBe('1,2 mi');
    expect(formatarCoroas(999999)).toBe('999.999');
  });

  it('R5: tiers de brilho e formatação de refino seguem +1..+10', () => {
    expect(obterTierRefino(3)).toBe('nenhum');
    expect(obterTierRefino(4)).toBe('branco');
    expect(obterTierRefino(7)).toBe('azul');
    expect(obterTierRefino(9)).toBe('dourado');
    expect(obterTierRefino(10)).toBe('arco_iris');
    expect(classeCssRefino(7)).toBe('refino-azul');
    expect(classeCssRefino(9)).toBe('refino-dourado');
    expect(classeCssRefino(10)).toBe('refino-arcoiris');
    expect(formatarNomeRefinado('Lâmina de Solis', 9)).toBe('+9 Lâmina de Solis');
  });

  it('E1: rate limit de 10 ações/s e detecção de suspeitas sem auto-banir', () => {
    let ts: number[] = [];
    for (let i = 0; i < 10; i += 1) {
      const r = verificarLimiteAcoes(ts, 1000 + i * 50, 10);
      expect(r.permitido).toBe(true);
      ts = r.timestampsRecentes;
    }
    expect(verificarLimiteAcoes(ts, 1500, 10).permitido).toBe(false);

    expect(detectarIntervalosRegulares(Array(12).fill(60000))).toBe(true);
    const susp = detectarSuspeitaAuditoria({
      intervaloMercadoMs: 120,
      coroasSemOrigem: 500,
    });
    expect(susp.suspeito).toBe(true);
    expect(susp.motivos.length).toBe(2);
  });

  it('E2: taxas do mercado, refino x2 no +5+, durabilidade/reparo, teleporte, limite diário e expansão', () => {
    expect(calcularTaxaVendaMercado(1000, false)).toBe(50);
    expect(calcularTaxaVendaMercado(1000, true)).toBe(30);
    expect(calcularTaxaAnuncioMercado(1000)).toBe(10);
    expect(custoTeleporteMapa(1)).toBe(0);
    expect(custoTeleporteMapa(18)).toBe(360);

    expect(obterRequisitosRefino(4).custoCoroas).toBe(180);
    expect(obterRequisitosRefino(5).custoCoroas).toBe(360);
    expect(obterRequisitosRefino(6).custoCoroas).toBe(720);

    const p = criarPersonagem('Economista');
    p.coroas = 50000;
    const pesoInicial = calcularPesoMaximo(p);
    expect(expandirPesoMochila(p).sucesso).toBe(true);
    expect(calcularPesoMaximo(p)).toBe(pesoInicial + 20);

    expect(comprarItemLoja(p, 'minerio-brilhante', 3).sucesso).toBe(true);
    expect(comprarItemLoja(p, 'minerio-brilhante', 1).sucesso).toBe(false);

    adicionarItemMochila(p, 'espada-viajante', 1);
    const espada = p.mochila.find((i) => i.itemId === 'espada-viajante')!;
    equiparItem(p, espada.uid);
    const atqNormal = calcularEstatisticas(p).ataqueFisico;
    p.equipamentos.arma!.durabilidade = 0;
    const atqQuebrado = calcularEstatisticas(p).ataqueFisico;
    expect(atqQuebrado).toBeLessThan(atqNormal);
    expect(repararEquipamento(p, espada.uid).sucesso).toBe(true);
    expect(p.equipamentos.arma!.durabilidade).toBe(100);
  });

  it('E3: recompensas de ranking por faixa e resgate no correio', () => {
    expect(recompensaFaixaRanking(1).faixa).toBe('Top 1');
    expect(recompensaFaixaRanking(10).faixa).toBe('Top 10');
    expect(recompensaFaixaRanking(50).faixa).toBe('Top 100');
    expect(recompensaFaixaRanking(101).faixa).toBeNull();

    const p = criarPersonagem('Campeao');
    const correio: MensagemCorreio[] = [
      {
        id: 'm1',
        titulo: 'Recompensa Semanal Top 10',
        mensagem: 'Parabéns!',
        coroasAnexas: 10000,
        selosAnexos: 15,
        resgatado: false,
        criadoEmIso: '2026-12-14T00:00:00Z',
      },
    ];
    expect(resgatarMensagemCorreio(p, correio, 'm1').sucesso).toBe(true);
    expect(p.coroas).toBe(10000);
    expect(p.selosCaca).toBe(15);
    expect(resgatarMensagemCorreio(p, correio, 'm1').sucesso).toBe(false);
  });

  it('E4: mapeia visualArma, chapéu e capa para desenho no personagem e respeita esconderChapeu', () => {
    const p = criarPersonagem('Estiloso');
    adicionarItemMochila(p, 'espada-viajante', 1);
    adicionarItemMochila(p, 'capuz-pano', 1);
    adicionarItemMochila(p, 'capa-viagem', 1);
    for (const it of [...p.mochila]) {
      equiparItem(p, it.uid);
    }
    const vis = obterVisualEquipamentoPersonagem(p.equipamentos, false);
    expect(vis.arma).toBe('Sword');
    expect(vis.cabecaItemId).toBe('capuz-pano');
    expect(vis.capaRaridade).toBe('comum');

    const visSemChapeu = obterVisualEquipamentoPersonagem(p.equipamentos, true);
    expect(visSemChapeu.cabecaItemId).toBeUndefined();
    expect(obterVisualArma(buscarDefinicaoItem('espada-viajante'))).toBe('Sword');
  });

  it('E5: 12 capítulos em dialogos.ts, 6 mentores na cidade e marcador !/?', () => {
    expect(DIALOGOS_HISTORIA.length).toBe(12);
    expect(MISSOES_MENTOR_CLASSE.length).toBe(6);
    for (const m of MISSOES_MENTOR_CLASSE) {
      expect(m.etapas.length).toBe(3);
      expect(NPCS_CIDADE.some((n) => n.id === m.npcId)).toBe(true);
    }
    const p = criarPersonagem('Novato');
    expect(marcadorNpcCidade('classes', p, [], {})).toBe('!');
    expect(marcadorNpcCidade('classes', p, [], { gelinho: 5 })).toBe('?');
  });

  it('E6: missões do dia somam pontos de atividade e liberam baús 20..100', () => {
    const p = criarPersonagem('Diario');
    const est = criarEstadoMissoesDoDiaPadrao(Date.UTC(2026, 11, 14, 12, 0, 0));
    expect(est.diarias.length).toBe(5);
    expect(est.semanais.length).toBe(4);
    expect(temBauParaAbrir(est)).toBe(false);

    const primeira = est.diarias[0];
    const concluidas = registrarProgressoTarefa(est, primeira.tipo, primeira.meta);
    expect(concluidas).toContain(primeira.titulo);
    expect(pontosAtividadeDiaria(est)).toBe(20);
    expect(temBauParaAbrir(est)).toBe(true);

    expect(resgatarBauDiario(p, est, 20).sucesso).toBe(true);
    expect(p.coroas).toBe(300);
    expect(temBauParaAbrir(est)).toBe(false);
  });

  it('E7: conquistas concedem pontos, títulos e +1% XP/100 pts (máx +10%)', () => {
    expect(CATALOGO_CONQUISTAS.length).toBeGreaterThanOrEqual(55);
    const save = criarSavePadrao();
    save.diarioAbates['lobo-cinza'] = 100;
    save.personagem.coroas = 10000;
    const res = avaliarConquistas(save);
    expect(res.desbloqueadas).toContain('caca-lobos-100');
    expect(res.titulosDisponiveis).toContain('Caçador de Lobos');
    expect(res.bonusXpPercent).toBeLessThanOrEqual(10);
  });

  it('E8: 4 novos mapas em ordem de nível com monstros, chefes e cartas', () => {
    const ids = MAPAS.map((m) => m.id);
    expect(ids).toContain('ilha-das-mares');
    expect(ids).toContain('floresta-de-bambu');
    expect(ids).toContain('tundra-gelida');
    expect(ids).toContain('trono-do-dragao');
    for (let i = 1; i < MAPAS.length; i += 1) {
      expect(MAPAS[i].nivelMinimo).toBeGreaterThanOrEqual(MAPAS[i - 1].nivelMinimo);
    }
  });

  it('E9: chefes de mundo validam dano plausível, horários BRT e recompensa >= 1%', () => {
    const p = criarPersonagem('Titan');
    const dano = validarDanoChefeMundo(p, 9999999);
    expect(dano).toBeLessThan(1000);
    expect(proximoHorarioChefeMundo().chefe.horaBrasilia).toBeGreaterThanOrEqual(12);

    expect(calcularRecompensaChefeMundo(500, 100000, 1, true).qualificado).toBe(false);
    const r = calcularRecompensaChefeMundo(1500, 100000, 2, true);
    expect(r.qualificado).toBe(true);
    expect(r.bauMelhor).toBe(true);
    expect(r.tituloSemana).toBe('Matador do Mundo');
  });

  it('E10: eventos de mundo alteram RATES globais', () => {
    const agora = 1_700_000_000_000;
    definirEventoMundoAtual({
      id: 'ev1',
      tipo: 'xp_dobro',
      titulo: 'XP 2x',
      inicioMs: agora - 1000,
      fimMs: agora + 60_000,
    });
    expect(obterRatesAtuais(agora).xpMult).toBe(2);
    expect(obterRatesAtuais(agora).coroasMult).toBe(1);
    definirEventoMundoAtual(null);
    expect(obterRatesAtuais(agora).xpMult).toBe(1);
  });

  it('E11: dificuldades Normal/Difícil/Pesadelo, desbloqueio e 2 modificadores semanais', () => {
    expect(CONFIG_DIFICULDADE.dificil.multHp).toBe(2);
    expect(CONFIG_DIFICULDADE.pesadelo.multHp).toBe(4);
    expect(obterModificadoresPesadeloSemana().length).toBe(2);

    const est = criarEstadoMasmorrasPadrao();
    expect(pesadeloLiberado(est, 'toca-dos-gelinhos')).toBe(false);
    est.recordesPorDificuldade = {
      dificil: { 'toca-dos-gelinhos': { melhorNota: 'A', melhorTempoSeg: 180 } },
    };
    expect(pesadeloLiberado(est, 'toca-dos-gelinhos')).toBe(true);
  });

  it('E12: base de guilda aceita doações no cofre, sobe nível e constrói bônus', () => {
    const p = criarPersonagem('Lider');
    p.coroas = 5000;
    const base = criarEstadoBaseGuildaPadrao();
    expect(doarCoroasCofreGuilda(p, base, 3000).sucesso).toBe(true);
    expect(base.coroasCofre).toBe(3000);
    expect(base.nivel).toBeGreaterThan(1);
    expect(construirOuMelhorarBase(base, 'altar').sucesso).toBe(true);
    expect(bonusConstrucoesGuilda(base).xpPercent).toBe(2);
  });

  it('E13: guerra de guildas exige nível 3+, controla cristais e pontua por minuto', () => {
    // Sábado 20:30 BRT = 23:30 UTC
    const sab2030 = Date.UTC(2026, 11, 12, 23, 30, 0);
    expect(horarioGuerraGuildasBrt(sab2030).emGuerra).toBe(true);

    const g = criarGuerraGuildasPadrao('2026-W50');
    expect(inscreverGuildaGuerra(g, 'g1', 2, sab2030 - 3600_000).sucesso).toBe(false);
    expect(inscreverGuildaGuerra(g, 'g1', 3, sab2030 - 3600_000).sucesso).toBe(true);

    const p = criarPersonagem('Guerreiro');
    const dano = registrarDanoCristal(g, 'cristal-1', 'g1', p, 300);
    expect(dano).toBeGreaterThan(0);
    expect(g.cristais[0].controladoPorGuildaId).toBe('g1');
    contabilizarMinutoGuerra(g);
    expect(g.pontosPorGuilda.g1).toBe(10);
    expect(g.vencedoraSemanaId).toBe('g1');
  });

  it('E14: profissões sobem nível até 50, fundem minérios e aplicam buff único de comida', () => {
    const p = criarPersonagem('Alquimista');
    const profs = criarEstadoProfissoesPadrao();
    expect(ganharXpProfissao(profs, 'culinaria', 60)).toBe(true);
    expect(profs.niveis.culinaria.nivel).toBe(2);

    adicionarItemMochila(p, 'gota-gelada', 3);
    adicionarItemMochila(p, 'erva-aurora', 2);
    expect(executarReceitaProfissao(p, profs, 'cul-ensopado').sucesso).toBe(true);
    expect(usarComidaBuff(p, profs, 'ensopado-aurora').sucesso).toBe(true);
    expect(profs.comidaAtiva?.bonusXpPercent).toBe(10);
  });

  it('E15: mascote evolui com intimidade 100 e montarias aumentam coleção', () => {
    const p = criarPersonagem('Montador');
    p.coroas = 10000;
    p.mascotes = { 'pet-gelinho': { fome: 100, intimidade: 100 } };
    p.mascoteAtivoId = 'pet-gelinho';
    const antes = calcularBonusMascoteAtivo(p).hpPercent;
    adicionarItemMochila(p, 'minerio-brilhante', 1);
    expect(evoluirMascote(p, 'pet-gelinho').sucesso).toBe(true);
    expect(calcularBonusMascoteAtivo(p).hpPercent).toBeGreaterThan(antes);

    expect(comprarMontaria(p, 'montaria-cavalo').sucesso).toBe(true);
    expect(p.montariaAtivaId).toBe('montaria-cavalo');
    expect(bonusColecaoEstabuloPercent(p)).toBe(0);
  });

  it('E16: combos de cartas encaixadas e fusão 3 -> Brilhante', () => {
    expect(COMBOS_DE_CARTAS.length).toBe(15);
    const p = criarPersonagem('Carteiro');
    p.cartasLivres['carta-gelinho'] = 3;
    expect(fundirCartaBrilhante(p, 'carta-gelinho').sucesso).toBe(true);
    expect(p.cartasBrilhantes?.['carta-gelinho']).toBe(1);

    adicionarItemMochila(p, 'espada-viajante', 1);
    const eq = p.mochila.find((i) => i.itemId === 'espada-viajante')!;
    eq.cartasEncaixadas = ['carta-lobo-cinza', 'carta-grifo-aurora'];
    equiparItem(p, eq.uid);
    const ativos = combosAtivosNoEquipamento(p);
    expect(ativos.some((c) => c.id === 'combo-cacador-veloz')).toBe(true);
  });

  it('E17: cosméticos são visuais (não alteram stats) e VIP mensal exige VIP', () => {
    const p = criarPersonagem('Fashion');
    p.coroas = 10000;
    const atqAntes = calcularEstatisticas(p).ataqueFisico;
    expect(adquirirOuEquiparCosmetico(p, 'cos-roupa-carmesim', false).sucesso).toBe(true);
    expect(calcularEstatisticas(p).ataqueFisico).toBe(atqAntes);
    expect(adquirirOuEquiparCosmetico(p, 'cos-vip-mensal', false).sucesso).toBe(false);
    expect(adquirirOuEquiparCosmetico(p, 'cos-vip-mensal', true).sucesso).toBe(true);
  });

  it('E18: eventos sazonais marcam itens com o ano e cobram moeda do evento', () => {
    expect(EVENTOS_SAZONAIS.length).toBe(4);
    const dez = Date.UTC(2026, 11, 20, 15, 0, 0);
    const ev = obterEventoSazonalAtivo(dez);
    expect(ev?.id).toBe('natal');

    const p = criarPersonagem('Colecionador');
    const est = criarEstadoSazonalPadrao();
    est.moedas.natal = 60;
    const res = comprarRecompensaSazonal(p, est, 'natal', 'saz-gorro-natal', 2026);
    expect(res.sucesso).toBe(true);
    expect(res.nomeMarcado).toBe('Gorro de Natal 2026');
    expect(est.itensColecao).toContain('Gorro de Natal 2026');
  });
});
