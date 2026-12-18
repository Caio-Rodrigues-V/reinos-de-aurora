import { calcularBonusAlbum, type BonusAlbumTotal } from './cards';
import { DEFINICOES_CLASSES } from './data/attributes';
import { multiplicadorQualidade } from './crafting';
import { somarBonusRunasEquipamentos } from './runes';
import { buscarCartaPorId } from './data/cards';
import { combosAtivosNoEquipamento } from './data/comboCartas';
import {
  CONJUNTOS_EQUIPAMENTO,
  contarPecasConjuntoEquipadas,
  type BonusConjunto,
} from './data/sets';
import {
  CATALOGO_CLASSES,
  TRANSCENDIDAS_POR_SEGUNDA,
  buscarHabilidadeClasse,
} from './data/classes';
import { buscarDefinicaoItem } from './data/items';
import type { DefinicaoMonstro } from './data/maps';
import type { Elemento } from './data/skills';
import { calcularBonusDiario } from './journal';
import { calcularBonusMascoteAtivo } from './pets';
import type { Atributos, EstatisticasDerivadas, Personagem } from './types';

interface BonusPassivosSkills {
  ataqueFisico: number;
  ataqueMagico: number;
  defesaFisica: number;
  esquiva: number;
  critico: number;
  velocidadeAtaque: number;
  hpMaximo: number;
}

function somarPassivosHabilidades(personagem: Personagem): BonusPassivosSkills {
  const soma: BonusPassivosSkills = {
    ataqueFisico: 0,
    ataqueMagico: 0,
    defesaFisica: 0,
    esquiva: 0,
    critico: 0,
    velocidadeAtaque: 0,
    hpMaximo: 0,
  };

  for (const [habId, nivel] of Object.entries(
    personagem.habilidadesAprendidas ?? {}
  )) {
    if (nivel <= 0) continue;
    const def = buscarHabilidadeClasse(personagem.classe, habId);
    const p = def?.bonusPassivo;
    if (!p) continue;
    soma.ataqueFisico += (p.ataqueFisicoPorNivel ?? 0) * nivel;
    soma.ataqueMagico += (p.ataqueMagicoPorNivel ?? 0) * nivel;
    soma.defesaFisica += (p.defesaFisicaPorNivel ?? 0) * nivel;
    soma.esquiva += (p.esquivaPorNivel ?? 0) * nivel;
    soma.critico += (p.criticoPorNivel ?? 0) * nivel;
    soma.velocidadeAtaque += (p.velocidadeAtaquePorNivel ?? 0) * nivel;
    soma.hpMaximo += (p.hpMaximoPorNivel ?? 0) * nivel;
  }

  return soma;
}

interface BonusEquipamentos {
  atributos: Atributos;
  ataque: number;
  defesa: number;
  critico: number;
  esquiva: number;
}

function somarBonusEquipamentos(personagem: Personagem): BonusEquipamentos {
  const bonus: BonusEquipamentos = {
    atributos: {
      forca: 0,
      agilidade: 0,
      vitalidade: 0,
      inteligencia: 0,
      destreza: 0,
      sorte: 0,
    },
    ataque: 0,
    defesa: 0,
    critico: 0,
    esquiva: 0,
  };

  const equipamentos = personagem.equipamentos;
  if (!equipamentos) {
    return bonus;
  }

  for (const [slot, item] of Object.entries(equipamentos)) {
    if (!item) continue;
    const def = buscarDefinicaoItem(item.itemId);
    if (!def) continue;

    const multDur = (item.durabilidade ?? 100) <= 0 ? 0.5 : 1;
    const multQual = multiplicadorQualidade(item.qualidade);
    const multBase = multDur * multQual;

    if (def.ataqueBonus) bonus.ataque += Math.floor(def.ataqueBonus * multBase);
    if (def.defesaBonus) bonus.defesa += Math.floor(def.defesaBonus * multBase);

    if (slot === 'arma') {
      bonus.ataque += Math.floor(item.nivelRefino * 3 * multDur);
    } else if (slot === 'acessorio1' || slot === 'acessorio2') {
      bonus.ataque += Math.floor(item.nivelRefino * multDur);
      bonus.defesa += Math.floor(item.nivelRefino * multDur);
    } else {
      bonus.defesa += Math.floor(item.nivelRefino * 2 * multDur);
    }

    if (def.bonusAtributos) {
      bonus.atributos.forca += Math.floor((def.bonusAtributos.forca ?? 0) * multBase);
      bonus.atributos.agilidade += Math.floor((def.bonusAtributos.agilidade ?? 0) * multBase);
      bonus.atributos.vitalidade += Math.floor((def.bonusAtributos.vitalidade ?? 0) * multBase);
      bonus.atributos.inteligencia += Math.floor((def.bonusAtributos.inteligencia ?? 0) * multBase);
      bonus.atributos.destreza += Math.floor((def.bonusAtributos.destreza ?? 0) * multBase);
      bonus.atributos.sorte += Math.floor((def.bonusAtributos.sorte ?? 0) * multBase);
    }

    if (item.encanto) {
      bonus.atributos[item.encanto.atributo] += item.encanto.valor;
    }

    for (const cartaId of item.cartasEncaixadas ?? []) {
      const carta = buscarCartaPorId(cartaId);
      if (!carta) continue;
      const ef = carta.efeito;
      if (ef.ataqueBonus) bonus.ataque += ef.ataqueBonus;
      if (ef.defesaBonus) bonus.defesa += ef.defesaBonus;
      if (ef.criticoBonus) bonus.critico += ef.criticoBonus;
      if (ef.esquivaBonus) bonus.esquiva += ef.esquivaBonus;
      if (ef.bonusAtributos) {
        bonus.atributos.forca += ef.bonusAtributos.forca ?? 0;
        bonus.atributos.agilidade += ef.bonusAtributos.agilidade ?? 0;
        bonus.atributos.vitalidade += ef.bonusAtributos.vitalidade ?? 0;
        bonus.atributos.inteligencia += ef.bonusAtributos.inteligencia ?? 0;
        bonus.atributos.destreza += ef.bonusAtributos.destreza ?? 0;
        bonus.atributos.sorte += ef.bonusAtributos.sorte ?? 0;
      }
    }
  }

  const aplicarBonusConjunto = (bc: BonusConjunto) => {
    bonus.ataque += bc.ataque ?? 0;
    bonus.defesa += bc.defesa ?? 0;
    bonus.critico += bc.critico ?? 0;
    bonus.esquiva += bc.esquiva ?? 0;
    if (bc.atributos) {
      bonus.atributos.forca += bc.atributos.forca ?? 0;
      bonus.atributos.agilidade += bc.atributos.agilidade ?? 0;
      bonus.atributos.vitalidade += bc.atributos.vitalidade ?? 0;
      bonus.atributos.inteligencia += bc.atributos.inteligencia ?? 0;
      bonus.atributos.destreza += bc.atributos.destreza ?? 0;
      bonus.atributos.sorte += bc.atributos.sorte ?? 0;
    }
  };

  for (const conjunto of CONJUNTOS_EQUIPAMENTO) {
    const pecas = contarPecasConjuntoEquipadas(personagem, conjunto);
    if (pecas >= 2) aplicarBonusConjunto(conjunto.bonus2);
    if (pecas >= 4) aplicarBonusConjunto(conjunto.bonus4);
  }

  const runasBonus = somarBonusRunasEquipamentos(personagem);
  bonus.ataque += runasBonus.ataque;
  bonus.defesa += runasBonus.defesa;
  bonus.critico += runasBonus.critico;
  bonus.atributos.forca += runasBonus.atributos.forca;
  bonus.atributos.agilidade += runasBonus.atributos.agilidade;
  bonus.atributos.vitalidade += runasBonus.atributos.vitalidade;
  bonus.atributos.inteligencia += runasBonus.atributos.inteligencia;
  bonus.atributos.destreza += runasBonus.atributos.destreza;
  bonus.atributos.sorte += runasBonus.atributos.sorte;

  return bonus;
}

export function calcularModificadoresCartasCombate(
  personagem: Personagem,
  monstroId: string
): { danoExtraPercent: number; rouboHpPercent: number } {
  let danoExtraPercent = 0;
  let rouboHpPercent = 0;

  for (const item of Object.values(personagem.equipamentos ?? {})) {
    if (!item) continue;
    for (const cartaId of item.cartasEncaixadas ?? []) {
      const carta = buscarCartaPorId(cartaId);
      if (!carta) continue;
      if (carta.efeito.rouboHpPercent) {
        rouboHpPercent += carta.efeito.rouboHpPercent;
      }
      if (
        carta.efeito.danoExtraMonstroId === monstroId &&
        carta.efeito.danoExtraPercent
      ) {
        danoExtraPercent += carta.efeito.danoExtraPercent;
      }
    }
  }

  const runasBonus = somarBonusRunasEquipamentos(personagem);
  rouboHpPercent += runasBonus.rouboVidaPercent;

  return { danoExtraPercent, rouboHpPercent };
}

export function bonusAtributoClasse(personagem: Personagem): Atributos {
  const bonus: Atributos = {
    forca: 0,
    agilidade: 0,
    vitalidade: 0,
    inteligencia: 0,
    destreza: 0,
    sorte: 0,
  };
  const pares = CATALOGO_CLASSES[personagem.classe]?.atributosClasse;
  if (!pares) return bonus;

  const ehTranscendida = Object.values(TRANSCENDIDAS_POR_SEGUNDA).includes(
    personagem.classe
  );
  const porPasso = ehTranscendida ? 2 : 1;
  const passos = Math.floor(personagem.nivelClasse / 5);
  for (let i = 0; i < passos; i += 1) {
    bonus[pares[i % 2]] += porPasso;
  }
  return bonus;
}

export function atributosEfetivos(personagem: Personagem): {
  atributos: Atributos;
  ataqueEquip: number;
  defesaEquip: number;
  criticoEquip: number;
  esquivaEquip: number;
} {
  const b = somarBonusEquipamentos(personagem);
  const bc = bonusAtributoClasse(personagem);
  return {
    atributos: {
      forca: personagem.atributos.forca + b.atributos.forca + bc.forca,
      agilidade:
        personagem.atributos.agilidade + b.atributos.agilidade + bc.agilidade,
      vitalidade:
        personagem.atributos.vitalidade + b.atributos.vitalidade + bc.vitalidade,
      inteligencia:
        personagem.atributos.inteligencia +
        b.atributos.inteligencia +
        bc.inteligencia,
      destreza:
        personagem.atributos.destreza + b.atributos.destreza + bc.destreza,
      sorte: personagem.atributos.sorte + b.atributos.sorte + bc.sorte,
    },
    ataqueEquip: b.ataque,
    defesaEquip: b.defesa,
    criticoEquip: b.critico,
    esquivaEquip: b.esquiva,
  };
}

export function calcularAtaqueFisico(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, ataqueEquip } = atributosEfetivos(personagem);
  const passivo = somarPassivosHabilidades(personagem).ataqueFisico;
  const { forca, destreza, sorte } = atributos;
  const bruto =
    12 +
    ataqueEquip +
    passivo +
    personagem.nivelBase * 2 +
    forca * 3 +
    Math.floor((forca * forca) / 45) +
    Math.floor(destreza * 0.7) +
    Math.floor(sorte * 0.35);
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const combosAtq = combosAtivosNoEquipamento(personagem).reduce(
    (s, c) => s + (c.bonus.ataquePercent ?? 0),
    0
  );
  return Math.floor(
    bruto *
      (1 +
        (album.ataquePercent + album.danoPercent + pet.ataquePercent + combosAtq) / 100)
  );
}

export function calcularAtaqueMagico(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, ataqueEquip } = atributosEfetivos(personagem);
  const passivo = somarPassivosHabilidades(personagem).ataqueMagico;
  const { inteligencia, destreza, sorte } = atributos;
  const bruto =
    10 +
    Math.floor(ataqueEquip * 0.6) +
    passivo +
    personagem.nivelBase * 2 +
    inteligencia * 3 +
    Math.floor((inteligencia * inteligencia) / 42) +
    Math.floor(destreza * 0.4) +
    Math.floor(sorte * 0.25);
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const combosMag = combosAtivosNoEquipamento(personagem).reduce(
    (s, c) => s + (c.bonus.ataqueMagicoPercent ?? 0),
    0
  );
  return Math.floor(
    bruto *
      (1 +
        (album.ataqueMagicoPercent +
          album.danoPercent +
          pet.ataqueMagicoPercent +
          combosMag) /
          100)
  );
}

export function calcularPrecisao(personagem: Personagem): number {
  const { destreza, sorte } = atributosEfetivos(personagem).atributos;
  return (
    75 +
    Math.floor(personagem.nivelBase * 1.4) +
    destreza * 2 +
    Math.floor(sorte * 0.5)
  );
}

export function calcularEsquiva(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, esquivaEquip } = atributosEfetivos(personagem);
  const { agilidade, sorte } = atributos;
  const passivo = somarPassivosHabilidades(personagem).esquiva;
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const bruto =
    18 +
    esquivaEquip +
    passivo +
    pet.esquiva +
    Math.floor(personagem.nivelBase * 1.3) +
    agilidade * 2 +
    Math.floor(sorte * 0.4);
  return Math.floor(bruto * (1 + album.esquivaPercent / 100));
}

export function calcularCritico(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, criticoEquip } = atributosEfetivos(personagem);
  const { sorte, destreza } = atributos;
  const passivo = somarPassivosHabilidades(personagem).critico;
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const bruto =
    2 +
    criticoEquip +
    passivo +
    album.criticoPercent +
    pet.critico +
    sorte * 0.45 +
    destreza * 0.08;
  return Math.min(85, Math.round(bruto * 10) / 10);
}

export function calcularDefesaFisica(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, defesaEquip } = atributosEfetivos(personagem);
  const passivo = somarPassivosHabilidades(personagem).defesaFisica;
  const { vitalidade, forca } = atributos;
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const bruto =
    4 +
    defesaEquip +
    passivo +
    Math.floor(personagem.nivelBase * 0.6) +
    Math.floor(vitalidade * 1.35) +
    Math.floor(forca * 0.25);
  return Math.floor(
    bruto * (1 + (album.defesaPercent + pet.defesaPercent) / 100)
  );
}

export function calcularDefesaMagica(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { atributos, defesaEquip } = atributosEfetivos(personagem);
  const { inteligencia, vitalidade } = atributos;
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const bruto =
    4 +
    Math.floor(defesaEquip * 0.5) +
    Math.floor(personagem.nivelBase * 0.55) +
    Math.floor(inteligencia * 1.35) +
    Math.floor(vitalidade * 0.35);
  return Math.floor(
    bruto * (1 + (album.defesaPercent + album.defesaMagicaPercent) / 100)
  );
}

export function calcularVelocidadeAtaque(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { agilidade, destreza } = atributosEfetivos(personagem).atributos;
  const passivo = somarPassivosHabilidades(personagem).velocidadeAtaque;
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const velocidade =
    (1.0 +
      passivo +
      agilidade * 0.022 +
      destreza * 0.01 +
      personagem.nivelBase * 0.003) *
    (1 + (album.velocidadeAtaquePercent + pet.velocidadePercent) / 100);
  return Math.min(4.5, Math.round(velocidade * 100) / 100);
}

export function calcularHpMaximo(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { vitalidade } = atributosEfetivos(personagem).atributos;
  const passivo = somarPassivosHabilidades(personagem).hpMaximo;
  const classe = DEFINICOES_CLASSES[personagem.classe];
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const base =
    65 +
    passivo +
    personagem.nivelBase * 18 +
    Math.floor(Math.pow(personagem.nivelBase, 1.35) * 1.8) +
    vitalidade * 14;
  return Math.floor(
    base *
      (1 + vitalidade * 0.012) *
      classe.multiplicadorHp *
      (1 + (album.hpPercent + pet.hpPercent) / 100)
  );
}

export function calcularSpMaximo(
  personagem: Personagem,
  bonusAlbum?: BonusAlbumTotal
): number {
  const { inteligencia } = atributosEfetivos(personagem).atributos;
  const classe = DEFINICOES_CLASSES[personagem.classe];
  const album = bonusAlbum ?? calcularBonusAlbum(personagem);
  const pet = calcularBonusMascoteAtivo(personagem);
  const base =
    25 +
    personagem.nivelBase * 4 +
    personagem.nivelClasse * 3 +
    inteligencia * 5;
  return Math.floor(
    base *
      (1 + inteligencia * 0.01) *
      classe.multiplicadorSp *
      (1 + (album.spPercent + pet.spPercent) / 100)
  );
}

const cacheEstatisticas = new WeakMap<
  Personagem,
  { chave: string; stats: EstatisticasDerivadas }
>();

function chaveCacheEstatisticas(
  p: Personagem,
  diarioAbates: Record<string, number>
): string {
  const a = p.atributos;
  const eq = p.equipamentos;
  let eqKey = '';
  for (const slot in eq) {
    const it = eq[slot as keyof typeof eq];
    if (it) {
      const quebrado = it.durabilidade !== undefined && it.durabilidade <= 0 ? 1 : 0;
      const runasKey = it.runas ? it.runas.join(',') : '';
      eqKey += `${slot}:${it.uid}:${it.nivelRefino}:${it.cartasEncaixadas?.length ?? 0}:${runasKey}:${quebrado}:${it.qualidade ?? ''}:${it.encanto?.valor ?? 0};`;
    }
  }
  let habSoma = 0;
  for (const k in p.habilidadesAprendidas) {
    habSoma += p.habilidadesAprendidas[k] ?? 0;
  }
  let diarioSoma = 0;
  for (const k in diarioAbates) {
    diarioSoma += diarioAbates[k] ?? 0;
  }
  const buffCount = p.buffsTemporarios ? Object.keys(p.buffsTemporarios).length : 0;
  const petAtivo = p.mascoteAtivoId ?? '';
  const petEvo = petAtivo && p.mascotes?.[petAtivo]?.evoluido ? 1 : 0;
  return `${p.classe}|${p.nivelBase}|${p.nivelClasse}|${p.renascimentos ?? 0}|${a.forca},${a.agilidade},${a.vitalidade},${a.inteligencia},${a.destreza},${a.sorte}|${eqKey}|${Object.keys(p.albumCartas ?? {}).length}|${habSoma}|${diarioSoma}|${buffCount}|${petAtivo}:${petEvo}`;
}

export function calcularEstatisticas(
  personagem: Personagem,
  diarioAbates: Record<string, number> = {}
): EstatisticasDerivadas {
  const chave = chaveCacheEstatisticas(personagem, diarioAbates);
  const emCache = cacheEstatisticas.get(personagem);
  if (emCache && emCache.chave === chave) {
    return emCache.stats;
  }
  const diario = calcularBonusDiario(diarioAbates);
  const album = calcularBonusAlbum(personagem);
  const stats: EstatisticasDerivadas = {
    ataqueFisico: calcularAtaqueFisico(personagem, album) + diario.ataqueFisico,
    ataqueMagico: calcularAtaqueMagico(personagem, album) + diario.ataqueMagico,
    precisao: calcularPrecisao(personagem),
    esquiva: calcularEsquiva(personagem, album),
    critico: calcularCritico(personagem, album),
    defesaFisica: calcularDefesaFisica(personagem, album),
    defesaMagica: calcularDefesaMagica(personagem, album),
    velocidadeAtaque: calcularVelocidadeAtaque(personagem, album),
    hpMaximo: calcularHpMaximo(personagem, album) + diario.hpMaximo,
    spMaximo: calcularSpMaximo(personagem, album),
  };
  cacheEstatisticas.set(personagem, { chave, stats });
  return stats;
}

export interface ResultadoCalculadoraDano {
  chanceAcertoPercent: number;
  danoMin: number;
  danoMedio: number;
  danoMax: number;
  danoCritico: number;
  dpsEstimado: number;
  golpesParaMatar: number;
  segundosParaMatar: number;
  chanceAcertoMonstroPercent: number;
  danoMonstroMedio: number;
}

export function simularDanoContraMonstro(
  personagem: Personagem,
  monstro: DefinicaoMonstro,
  habilidadeId = '',
  diarioAbates: Record<string, number> = {}
): ResultadoCalculadoraDano {
  const stats = calcularEstatisticas(personagem, diarioAbates);
  const modCartas = calcularModificadoresCartasCombate(personagem, monstro.id);
  const multCarta = 1 + modCartas.danoExtraPercent / 100;

  let baseAtk = stats.ataqueFisico;
  let multSkill = 1;
  let defAlvo = monstro.defesa;

  if (habilidadeId) {
    const hab = buscarHabilidadeClasse(personagem.classe, habilidadeId);
    const nv = personagem.habilidadesAprendidas[habilidadeId] ?? 1;
    if (hab && hab.tipo === 'ativa' && hab.multiplicadorDano > 0) {
      baseAtk = hab.usaAtaqueMagico ? stats.ataqueMagico : stats.ataqueFisico;
      multSkill = hab.multiplicadorDano + Math.max(0, nv - 1) * 0.12;
      defAlvo = Math.floor(monstro.defesa * 0.5);
    }
  }

  const chanceAcerto = Math.max(
    0.2,
    Math.min(0.98, 0.8 + (stats.precisao - monstro.esquiva) * 0.008)
  );
  const danoMin = Math.max(
    1,
    Math.floor((baseAtk * 0.9 * multSkill - defAlvo) * multCarta)
  );
  const danoMedio = Math.max(
    1,
    Math.floor((baseAtk * multSkill - defAlvo) * multCarta)
  );
  const danoMax = Math.max(
    1,
    Math.floor((baseAtk * 1.1 * multSkill - defAlvo) * multCarta)
  );
  const danoCritico = Math.max(
    1,
    Math.floor(baseAtk * multSkill * 1.5 * multCarta)
  );

  const danoEsperadoPorGolpe =
    chanceAcerto *
    ((1 - stats.critico / 100) * danoMedio +
      (stats.critico / 100) * danoCritico);
  const dpsEstimado =
    Math.round(danoEsperadoPorGolpe * stats.velocidadeAtaque * 10) / 10;
  const golpesParaMatar = Math.ceil(
    monstro.hpMaximo / Math.max(1, danoEsperadoPorGolpe)
  );
  const segundosParaMatar =
    Math.round((golpesParaMatar / Math.max(0.1, stats.velocidadeAtaque)) * 10) /
    10;

  const chanceAcertoMonstro = Math.max(
    0.15,
    Math.min(0.95, 0.75 + (monstro.nivel * 1.5 - stats.esquiva) * 0.01)
  );
  const danoMonstroMedio = Math.max(
    1,
    Math.floor(monstro.ataque - stats.defesaFisica * 0.75)
  );

  return {
    chanceAcertoPercent: Math.round(chanceAcerto * 100),
    danoMin,
    danoMedio,
    danoMax,
    danoCritico,
    dpsEstimado,
    golpesParaMatar,
    segundosParaMatar,
    chanceAcertoMonstroPercent: Math.round(chanceAcertoMonstro * 100),
    danoMonstroMedio,
  };
}

export function multiplicadorDiferencaNivel(
  nivelMonstro: number,
  nivelJogador: number
): number {
  const dif = nivelMonstro - nivelJogador;
  if (dif >= 11) return 0.7;
  if (dif >= -5) return 1;
  if (dif >= -10) return 0.8;
  if (dif >= -20) return 0.5;
  return 0.2;
}

export const TABELA_ELEMENTAL: Record<Elemento, Record<Elemento, number>> = {
  neutro: { neutro: 1, fogo: 1, agua: 1, terra: 1, vento: 1, sagrado: 1, sombra: 1, veneno: 1 },
  fogo: { neutro: 1, fogo: 0.5, agua: 0.5, terra: 0.85, vento: 1.25, sagrado: 1, sombra: 1.15, veneno: 1.5 },
  agua: { neutro: 1, fogo: 1.5, agua: 0.5, terra: 1.2, vento: 0.75, sagrado: 1, sombra: 1, veneno: 1.1 },
  terra: { neutro: 1, fogo: 1.25, agua: 0.85, terra: 0.5, vento: 1.5, sagrado: 1, sombra: 1, veneno: 1.15 },
  vento: { neutro: 1, fogo: 0.85, agua: 1.5, terra: 0.5, vento: 0.5, sagrado: 1, sombra: 1, veneno: 1.1 },
  sagrado: { neutro: 1, fogo: 1, agua: 1, terra: 1, vento: 1, sagrado: 0.5, sombra: 1.5, veneno: 1.25 },
  sombra: { neutro: 1, fogo: 1, agua: 1, terra: 1, vento: 1, sagrado: 1.5, sombra: 0.5, veneno: 0.85 },
  veneno: { neutro: 1, fogo: 0.85, agua: 1.25, terra: 0.85, vento: 1.25, sagrado: 0.75, sombra: 0.75, veneno: 0.5 },
};

export const ROTULO_ELEMENTO: Record<Elemento, string> = {
  neutro: 'Neutro',
  fogo: 'Fogo',
  agua: 'Água',
  terra: 'Terra',
  vento: 'Vento',
  sagrado: 'Sagrado',
  sombra: 'Sombra',
  veneno: 'Veneno',
};

export function multiplicadorElemental(
  atacante: Elemento,
  defensor: Elemento,
  nivelDefensor: 1 | 2 | 3 = 1
): number {
  const base = TABELA_ELEMENTAL[atacante]?.[defensor] ?? 1;
  if (base === 1) return 1;
  const fatorNivel = 1 + (nivelDefensor - 1) * 0.25;
  if (base > 1) {
    return Math.round((1 + (base - 1) * fatorNivel) * 100) / 100;
  }
  return Math.max(0.25, Math.round((1 - (1 - base) * fatorNivel) * 100) / 100);
}

export function fraquezaElemental(defensor: Elemento): Elemento | null {
  if (defensor === 'neutro') return null;
  let melhor: Elemento | null = null;
  let maior = 1;
  for (const el of Object.keys(TABELA_ELEMENTAL) as Elemento[]) {
    const mult = TABELA_ELEMENTAL[el][defensor] ?? 1;
    if (mult > maior) {
      maior = mult;
      melhor = el;
    }
  }
  return melhor;
}

export function elementoAtaqueJogador(personagem: Personagem): Elemento {
  const arma = personagem.equipamentos.arma;
  if (!arma) return 'neutro';
  return buscarDefinicaoItem(arma.itemId)?.elemento ?? 'neutro';
}
