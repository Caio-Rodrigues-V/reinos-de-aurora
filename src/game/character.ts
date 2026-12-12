import {
  ATRIBUTOS_INICIAIS,
  DEFINICOES_CLASSES,
  NIVEL_BASE_MAXIMO,
  PONTOS_INICIAIS_ATRIBUTO,
  VALOR_INICIAL_ATRIBUTO,
  VALOR_MAXIMO_ATRIBUTO,
  custoProximoPontoAtributo,
  pontosAtributoPorNivelBase,
  xpNecessariaBase,
  xpNecessariaClasse,
} from './data/attributes';
import {
  calcularEstatisticas,
  calcularHpMaximo,
  calcularSpMaximo,
} from './formulas';
import {
  adicionarItemMochila,
  criarEquipamentosVazios,
} from './inventory';
import type {
  AtributoId,
  Atributos,
  EstatisticasDerivadas,
  Personagem,
} from './types';

export interface SimulacaoAtributo {
  custo: number;
  noMaximo: boolean;
  podeAumentar: boolean;
  deltas: EstatisticasDerivadas;
}

export interface ResultadoAcao {
  sucesso: boolean;
  mensagem: string;
}

export function criarPersonagem(nome = 'Viajante'): Personagem {
  const personagem: Personagem = {
    nome: nome.trim() || 'Viajante',
    classe: 'aprendiz',
    nivelBase: 1,
    xpBase: 0,
    xpBaseProximo: xpNecessariaBase(1),
    nivelClasse: 1,
    xpClasse: 0,
    xpClasseProximo: xpNecessariaClasse(1, 'aprendiz'),
    coroas: 0,
    hp: 0,
    sp: 0,
    atributos: { ...ATRIBUTOS_INICIAIS },
    pontosAtributoLivres: PONTOS_INICIAIS_ATRIBUTO,
    pontosHabilidadeLivres: 0,
    habilidadesAprendidas: {},
    provaClasseAtiva: null,
    slotsDistribuicao: [
      { id: 1, atributos: null, salvoEm: null },
      { id: 2, atributos: null, salvoEm: null },
      { id: 3, atributos: null, salvoEm: null },
      { id: 4, atributos: null, salvoEm: null },
    ],
    mochila: [],
    equipamentos: criarEquipamentosVazios(),
    proximoItemUid: 1,
    cartasLivres: {},
    albumCartas: {},
    abatesSemCarta: {},
    renascimentos: 0,
    almasEstelares: 0,
    transcendido: false,
    selosCaca: 0,
    titulo: null,
    buffsTemporarios: {},
  };

  adicionarItemMochila(personagem, 'pocao-hp-menor', 15);
  adicionarItemMochila(personagem, 'pocao-sp-menor', 5);

  personagem.hp = calcularHpMaximo(personagem);
  personagem.sp = calcularSpMaximo(personagem);
  return personagem;
}

export function ganharXpBase(personagem: Personagem, quantidade: number): number {
  if (quantidade <= 0 || personagem.nivelBase >= NIVEL_BASE_MAXIMO) {
    return 0;
  }

  let niveisGanhos = 0;
  personagem.xpBase += Math.floor(quantidade);

  while (
    personagem.nivelBase < NIVEL_BASE_MAXIMO &&
    personagem.xpBase >= personagem.xpBaseProximo
  ) {
    personagem.xpBase -= personagem.xpBaseProximo;
    personagem.nivelBase += 1;
    personagem.pontosAtributoLivres += pontosAtributoPorNivelBase(
      personagem.nivelBase
    );
    personagem.xpBaseProximo = xpNecessariaBase(personagem.nivelBase);
    niveisGanhos += 1;
  }

  if (personagem.nivelBase >= NIVEL_BASE_MAXIMO) {
    personagem.xpBase = 0;
  }

  if (niveisGanhos > 0) {
    personagem.hp = calcularHpMaximo(personagem);
    personagem.sp = calcularSpMaximo(personagem);
  }

  return niveisGanhos;
}

export function ganharXpClasse(
  personagem: Personagem,
  quantidade: number
): number {
  const maxClasse = DEFINICOES_CLASSES[personagem.classe].nivelClasseMaximo;
  if (quantidade <= 0 || personagem.nivelClasse >= maxClasse) {
    return 0;
  }

  let niveisGanhos = 0;
  personagem.xpClasse += Math.floor(quantidade);

  while (
    personagem.nivelClasse < maxClasse &&
    personagem.xpClasse >= personagem.xpClasseProximo
  ) {
    personagem.xpClasse -= personagem.xpClasseProximo;
    personagem.nivelClasse += 1;
    personagem.pontosHabilidadeLivres += 1;
    personagem.xpClasseProximo = xpNecessariaClasse(
      personagem.nivelClasse,
      personagem.classe
    );
    niveisGanhos += 1;
  }

  if (personagem.nivelClasse >= maxClasse) {
    personagem.xpClasse = 0;
  }

  return niveisGanhos;
}

export function aumentarAtributo(
  personagem: Personagem,
  atributo: AtributoId
): ResultadoAcao {
  const valorAtual = personagem.atributos[atributo];
  if (valorAtual >= VALOR_MAXIMO_ATRIBUTO) {
    return { sucesso: false, mensagem: 'Atributo já está no nível máximo (99).' };
  }

  const custo = custoProximoPontoAtributo(valorAtual);
  if (personagem.pontosAtributoLivres < custo) {
    return { sucesso: false, mensagem: 'Pontos de atributo insuficientes.' };
  }

  const hpAntes = calcularHpMaximo(personagem);
  const spAntes = calcularSpMaximo(personagem);

  personagem.pontosAtributoLivres -= custo;
  personagem.atributos[atributo] += 1;

  const hpDepois = calcularHpMaximo(personagem);
  const spDepois = calcularSpMaximo(personagem);
  personagem.hp = Math.min(hpDepois, personagem.hp + Math.max(0, hpDepois - hpAntes));
  personagem.sp = Math.min(spDepois, personagem.sp + Math.max(0, spDepois - spAntes));

  return { sucesso: true, mensagem: 'Atributo aumentado.' };
}

export function simularIncrementoAtributo(
  personagem: Personagem,
  atributo: AtributoId
): SimulacaoAtributo {
  const valorAtual = personagem.atributos[atributo];
  const noMaximo = valorAtual >= VALOR_MAXIMO_ATRIBUTO;
  const custo = custoProximoPontoAtributo(valorAtual);
  const podeAumentar = !noMaximo && personagem.pontosAtributoLivres >= custo;

  const atual = calcularEstatisticas(personagem);
  if (noMaximo) {
    return {
      custo: 0,
      noMaximo: true,
      podeAumentar: false,
      deltas: {
        ataqueFisico: 0,
        ataqueMagico: 0,
        precisao: 0,
        esquiva: 0,
        critico: 0,
        defesaFisica: 0,
        defesaMagica: 0,
        velocidadeAtaque: 0,
        hpMaximo: 0,
        spMaximo: 0,
      },
    };
  }

  const simulado: Personagem = {
    ...personagem,
    atributos: {
      ...personagem.atributos,
      [atributo]: valorAtual + 1,
    },
  };
  const proximo = calcularEstatisticas(simulado);

  return {
    custo,
    noMaximo: false,
    podeAumentar,
    deltas: {
      ataqueFisico: proximo.ataqueFisico - atual.ataqueFisico,
      ataqueMagico: proximo.ataqueMagico - atual.ataqueMagico,
      precisao: proximo.precisao - atual.precisao,
      esquiva: proximo.esquiva - atual.esquiva,
      critico: Math.round((proximo.critico - atual.critico) * 10) / 10,
      defesaFisica: proximo.defesaFisica - atual.defesaFisica,
      defesaMagica: proximo.defesaMagica - atual.defesaMagica,
      velocidadeAtaque:
        Math.round((proximo.velocidadeAtaque - atual.velocidadeAtaque) * 100) /
        100,
      hpMaximo: proximo.hpMaximo - atual.hpMaximo,
      spMaximo: proximo.spMaximo - atual.spMaximo,
    },
  };
}

export function calcularPontosGastosNoAtributo(valorFinal: number): number {
  let total = 0;
  for (let v = VALOR_INICIAL_ATRIBUTO; v < valorFinal; v += 1) {
    total += custoProximoPontoAtributo(v);
  }
  return total;
}

export function calcularPontosTotaisGastos(atributos: Atributos): number {
  return (Object.values(atributos) as number[]).reduce(
    (acc, valor) => acc + calcularPontosGastosNoAtributo(valor),
    0
  );
}

export function resetarAtributos(personagem: Personagem): ResultadoAcao {
  if (
    personagem.classe !== 'aprendiz' &&
    personagem.classe !== 'aprendiz-celeste'
  ) {
    return {
      sucesso: false,
      mensagem: 'Reset gratuito disponível apenas enquanto for Aprendiz.',
    };
  }

  const pontosRecuperados = calcularPontosTotaisGastos(personagem.atributos);
  personagem.atributos = { ...ATRIBUTOS_INICIAIS };
  personagem.pontosAtributoLivres += pontosRecuperados;
  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));

  return {
    sucesso: true,
    mensagem: `Atributos resetados gratuitamente (+${pontosRecuperados} pontos).`,
  };
}

export function resetarAtributosForcado(personagem: Personagem): ResultadoAcao {
  const pontosRecuperados = calcularPontosTotaisGastos(personagem.atributos);
  personagem.atributos = { ...ATRIBUTOS_INICIAIS };
  personagem.pontosAtributoLivres += pontosRecuperados;
  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));

  return {
    sucesso: true,
    mensagem: `Atributos resetados (+${pontosRecuperados} pontos recuperados).`,
  };
}

export function salvarSlotDistribuicao(
  personagem: Personagem,
  slotId: 1 | 2 | 3 | 4,
  isVip = false
): ResultadoAcao {
  if (slotId === 4 && !isVip && (personagem.renascimentos ?? 0) < 2) {
    return {
      sucesso: false,
      mensagem: 'Slot 4 requer VIP ou 2 Renascimentos.',
    };
  }
  let slot = personagem.slotsDistribuicao.find((s) => s.id === slotId);
  if (!slot && slotId === 4) {
    slot = { id: 4, atributos: null, salvoEm: null };
    personagem.slotsDistribuicao.push(slot);
  }
  if (!slot) {
    return { sucesso: false, mensagem: 'Slot inválido.' };
  }

  slot.atributos = { ...personagem.atributos };
  slot.salvoEm = new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    sucesso: true,
    mensagem: `Distribuição salva no Slot ${slotId}.`,
  };
}

export function aplicarSlotDistribuicao(
  personagem: Personagem,
  slotId: 1 | 2 | 3 | 4,
  isVip = false
): ResultadoAcao {
  if (slotId === 4 && !isVip && (personagem.renascimentos ?? 0) < 2) {
    return {
      sucesso: false,
      mensagem: 'Slot 4 requer VIP ou 2 Renascimentos.',
    };
  }
  const slot = personagem.slotsDistribuicao.find((s) => s.id === slotId);
  if (!slot || !slot.atributos) {
    return { sucesso: false, mensagem: `Slot ${slotId} está vazio.` };
  }

  const alvo = slot.atributos;
  const pontosTotaisDisponiveis =
    personagem.pontosAtributoLivres +
    calcularPontosTotaisGastos(personagem.atributos);
  const custoAlvo = calcularPontosTotaisGastos(alvo);

  if (
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste'
  ) {
    if (custoAlvo > pontosTotaisDisponiveis) {
      return {
        sucesso: false,
        mensagem: `Faltam ${custoAlvo - pontosTotaisDisponiveis} pontos para aplicar o Slot ${slotId}.`,
      };
    }

    personagem.atributos = { ...alvo };
    personagem.pontosAtributoLivres = pontosTotaisDisponiveis - custoAlvo;
    personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
    personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));
    return {
      sucesso: true,
      mensagem: `Slot ${slotId} aplicado com sucesso.`,
    };
  }

  // Para classes futuras sem reset gratuito, só aplica se não diminuir nenhum atributo
  const chaves = Object.keys(alvo) as AtributoId[];
  let custoAdicional = 0;
  for (const chave of chaves) {
    if (alvo[chave] < personagem.atributos[chave]) {
      return {
        sucesso: false,
        mensagem:
          'Sem reset gratuito nesta classe: o slot reduziria atributos atuais.',
      };
    }
    for (let v = personagem.atributos[chave]; v < alvo[chave]; v += 1) {
      custoAdicional += custoProximoPontoAtributo(v);
    }
  }

  if (custoAdicional > personagem.pontosAtributoLivres) {
    return {
      sucesso: false,
      mensagem: `Pontos livres insuficientes para aplicar o Slot ${slotId}.`,
    };
  }

  personagem.atributos = { ...alvo };
  personagem.pontosAtributoLivres -= custoAdicional;
  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));
  return {
    sucesso: true,
    mensagem: `Slot ${slotId} aplicado.`,
  };
}
