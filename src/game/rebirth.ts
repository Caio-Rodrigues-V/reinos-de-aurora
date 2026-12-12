import {
  ATRIBUTOS_INICIAIS,
  PONTOS_INICIAIS_ATRIBUTO,
  xpNecessariaBase,
  xpNecessariaClasse,
} from './data/attributes';
import { SEGUNDAS_CLASSES, TRANSCENDIDAS_POR_SEGUNDA } from './data/classes';
import { calcularHpMaximo, calcularSpMaximo } from './formulas';
import type { Personagem } from './types';

export const LIMITE_RENASCIMENTOS = 5;
export const ALMAS_POR_RENASCIMENTO = 10;
export const PONTOS_EXTRA_POR_RENASCIMENTO = 24;

export interface MarcoRenascimento {
  numero: number;
  descricao: string;
  desbloqueado: boolean;
}

export interface PreviaRenascer {
  pode: boolean;
  motivo: string;
  almasGanhas: number;
  almasTotaisDepois: number;
  bonusXpPercentDepois: number;
  pontosAtributoIniciaisDepois: number;
  marcos: MarcoRenascimento[];
}

export function bonusXpAlmasPercent(almasEstelares: number): number {
  return Math.round(almasEstelares * 1.5 * 10) / 10;
}

export function obterMarcosRenascimento(
  renascimentosAtuais: number
): MarcoRenascimento[] {
  return [
    {
      numero: 1,
      descricao: '1º: Libera classes Transcendidas',
      desbloqueado: renascimentosAtuais >= 1,
    },
    {
      numero: 2,
      descricao: '2º: +1 slot de distribuição de atributos',
      desbloqueado: renascimentosAtuais >= 2,
    },
    {
      numero: 3,
      descricao: '3º: +10% peso máximo na mochila',
      desbloqueado: renascimentosAtuais >= 3,
    },
    {
      numero: 4,
      descricao: '4º: Título "Lenda de Aurora" no ranking',
      desbloqueado: renascimentosAtuais >= 4,
    },
    {
      numero: 5,
      descricao: '5º: Aura Estelar visual no personagem',
      desbloqueado: renascimentosAtuais >= 5,
    },
  ];
}

export function podeRenascer(personagem: Personagem): {
  pode: boolean;
  motivo: string;
} {
  if ((personagem.renascimentos ?? 0) >= LIMITE_RENASCIMENTOS) {
    return {
      pode: false,
      motivo: `Limite máximo de ${LIMITE_RENASCIMENTOS} Renascimentos atingido.`,
    };
  }
  const classesElegiveis = new Set([
    ...SEGUNDAS_CLASSES,
    ...Object.values(TRANSCENDIDAS_POR_SEGUNDA),
  ]);

  if (!classesElegiveis.has(personagem.classe)) {
    return {
      pode: false,
      motivo: 'Disponível apenas após alcançar a 2ª classe.',
    };
  }
  if (personagem.nivelBase < 99) {
    return {
      pode: false,
      motivo: `Requer Nível Base 99 (atual: ${personagem.nivelBase}).`,
    };
  }
  if (personagem.nivelClasse < 50) {
    return {
      pode: false,
      motivo: `Requer Nível de Classe 50 (atual: ${personagem.nivelClasse}).`,
    };
  }
  return {
    pode: true,
    motivo: 'Pronto para Renascer como Aprendiz Celeste!',
  };
}

export function obterPreviaRenascer(personagem: Personagem): PreviaRenascer {
  const checagem = podeRenascer(personagem);
  const almasTotaisDepois = personagem.almasEstelares + ALMAS_POR_RENASCIMENTO;
  const renascimentosDepois = personagem.renascimentos + 1;

  return {
    pode: checagem.pode,
    motivo: checagem.motivo,
    almasGanhas: ALMAS_POR_RENASCIMENTO,
    almasTotaisDepois,
    bonusXpPercentDepois: bonusXpAlmasPercent(almasTotaisDepois),
    pontosAtributoIniciaisDepois:
      PONTOS_INICIAIS_ATRIBUTO +
      renascimentosDepois * PONTOS_EXTRA_POR_RENASCIMENTO,
    marcos: obterMarcosRenascimento(personagem.renascimentos ?? 0),
  };
}

export function executarRenascer(
  personagem: Personagem
): { sucesso: boolean; mensagem: string } {
  const previa = obterPreviaRenascer(personagem);
  if (!previa.pode) {
    return { sucesso: false, mensagem: previa.motivo };
  }

  personagem.renascimentos += 1;
  personagem.almasEstelares = previa.almasTotaisDepois;
  personagem.transcendido = true;
  if (personagem.renascimentos >= 4) {
    personagem.titulo = 'Lenda de Aurora';
  }
  personagem.classe = 'aprendiz-celeste';
  personagem.nivelBase = 1;
  personagem.xpBase = 0;
  personagem.xpBaseProximo = xpNecessariaBase(1);
  personagem.nivelClasse = 1;
  personagem.xpClasse = 0;
  personagem.xpClasseProximo = xpNecessariaClasse(1, 'aprendiz-celeste');

  personagem.atributos = { ...ATRIBUTOS_INICIAIS };
  personagem.pontosAtributoLivres = previa.pontosAtributoIniciaisDepois;
  personagem.pontosHabilidadeLivres = 0;
  personagem.habilidadesAprendidas = {};
  personagem.provaClasseAtiva = null;

  personagem.hp = calcularHpMaximo(personagem);
  personagem.sp = calcularSpMaximo(personagem);

  return {
    sucesso: true,
    mensagem: `Renasceu como Aprendiz Celeste! +${previa.almasGanhas} Almas Estelares (+${previa.bonusXpPercentDepois}% XP permanente) e ${previa.pontosAtributoIniciaisDepois} pontos de atributo iniciais.`,
  };
}
