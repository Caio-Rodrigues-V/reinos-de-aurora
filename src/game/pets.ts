import { contarItemPorId, consumirItemPorId } from './inventory';
import { proximoRng } from './rng';
import type { Personagem } from './types';

export type TipoBonusMascote =
  | 'critico'
  | 'ataque'
  | 'ataqueMagico'
  | 'defesa'
  | 'esquiva'
  | 'hp'
  | 'sp'
  | 'velocidade';

export interface DefinicaoMascote {
  id: string;
  nome: string;
  monstroId: string;
  mapaId: string;
  iscaItemId: string;
  comidaItemId: string;
  comidaNome: string;
  chanceCapturaPercent: number;
  bonusTipo: TipoBonusMascote;
  bonusBase: number;
  descricao: string;
}

export const CATALOGO_MASCOTES: DefinicaoMascote[] = [
  {
    id: 'pet-gelinho',
    nome: 'Gelinho Domesticado',
    monstroId: 'gelinho',
    mapaId: 'campos-de-aurora',
    iscaItemId: 'isca-campos',
    comidaItemId: 'gota-gelada',
    comidaNome: 'Gota Gelada',
    chanceCapturaPercent: 20,
    bonusTipo: 'hp',
    bonusBase: 3,
    descricao: '+3% HP máx. (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-lobo',
    nome: 'Filhote de Lobo Cinza',
    monstroId: 'lobo-cinza',
    mapaId: 'bosque-nebuloso',
    iscaItemId: 'isca-bosque',
    comidaItemId: 'presa-cinza',
    comidaNome: 'Presa Cinzenta',
    chanceCapturaPercent: 16,
    bonusTipo: 'critico',
    bonusBase: 3,
    descricao: '+3% Crítico (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-morcego',
    nome: 'Morcego-Rubi Fiel',
    monstroId: 'morcego-rubi',
    mapaId: 'ruinas-de-solis',
    iscaItemId: 'isca-ruinas',
    comidaItemId: 'asa-rubi',
    comidaNome: 'Asa Carmesim',
    chanceCapturaPercent: 14,
    bonusTipo: 'esquiva',
    bonusBase: 5,
    descricao: '+5 Esquiva (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-serpe',
    nome: 'Pequena Serpe de Cinzas',
    monstroId: 'serpe-de-cinzas',
    mapaId: 'desfiladeiro-da-bruma',
    iscaItemId: 'isca-desfiladeiro',
    comidaItemId: 'escama-cinza',
    comidaNome: 'Escama de Cinzas',
    chanceCapturaPercent: 12,
    bonusTipo: 'ataque',
    bonusBase: 4,
    descricao: '+4% Ataque Físico (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-sapo',
    nome: 'Sapo-Névoa Companheiro',
    monstroId: 'sapo-nevoa',
    mapaId: 'pantano-de-cinza',
    iscaItemId: 'isca-pantano',
    comidaItemId: 'muco-prata',
    comidaNome: 'Essência do Brejo',
    chanceCapturaPercent: 12,
    bonusTipo: 'sp',
    bonusBase: 4,
    descricao: '+4% SP máx. (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-serpente',
    nome: 'Serpente das Dunas',
    monstroId: 'serpente-duna',
    mapaId: 'dunas-de-ambar',
    iscaItemId: 'isca-dunas',
    comidaItemId: 'escama-ambar',
    comidaNome: 'Escama de Âmbar',
    chanceCapturaPercent: 10,
    bonusTipo: 'velocidade',
    bonusBase: 4,
    descricao: '+4% Vel. Ataque (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-gargula',
    nome: 'Mini Gárgula de Quartzo',
    monstroId: 'gargula-quartzo',
    mapaId: 'cidadela-de-vidro',
    iscaItemId: 'isca-cidadela',
    comidaItemId: 'lasca-vidro',
    comidaNome: 'Lasca de Vidro',
    chanceCapturaPercent: 9,
    bonusTipo: 'defesa',
    bonusBase: 5,
    descricao: '+5% Defesa Física (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-cranio',
    nome: 'Crânio Flutuante',
    monstroId: 'cranio-errante',
    mapaId: 'catacumbas-esquecidas',
    iscaItemId: 'isca-catacumbas',
    comidaItemId: 'osso-antigo',
    comidaNome: 'Osso Antigo',
    chanceCapturaPercent: 8,
    bonusTipo: 'ataqueMagico',
    bonusBase: 5,
    descricao: '+5% Ataque Mágico (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-cao',
    nome: 'Cão de Magma Leal',
    monstroId: 'cao-magma',
    mapaId: 'forja-vulcanica',
    iscaItemId: 'isca-forja',
    comidaItemId: 'brasa-eterna',
    comidaNome: 'Brasa Eterna',
    chanceCapturaPercent: 7,
    bonusTipo: 'ataque',
    bonusBase: 6,
    descricao: '+6% Ataque Físico (dobra com 100 de intimidade).',
  },
  {
    id: 'pet-grifo',
    nome: 'Grifo da Aurora',
    monstroId: 'grifo-aurora',
    mapaId: 'pico-estelar',
    iscaItemId: 'isca-pico',
    comidaItemId: 'pena-estelar',
    comidaNome: 'Pena Estelar',
    chanceCapturaPercent: 5,
    bonusTipo: 'critico',
    bonusBase: 5,
    descricao: '+5% Crítico (dobra com 100 de intimidade).',
  },
];

export function buscarMascotePorId(id: string): DefinicaoMascote | undefined {
  return CATALOGO_MASCOTES.find((m) => m.id === id);
}

export function buscarMascotePorMonstroId(
  monstroId: string
): DefinicaoMascote | undefined {
  return CATALOGO_MASCOTES.find((m) => m.monstroId === monstroId);
}

export function tentarCapturarMascote(
  personagem: Personagem,
  monstroId: string,
  hpAtual: number,
  hpMaximo: number,
  seed: number
): { sucesso: boolean; capturado: boolean; mensagem: string; proximaSeed: number } {
  const def = buscarMascotePorMonstroId(monstroId);
  if (!def) {
    return {
      sucesso: false,
      capturado: false,
      mensagem: 'Este monstro não pode ser capturado como mascote.',
      proximaSeed: seed,
    };
  }
  if (hpAtual / Math.max(1, hpMaximo) > 0.3) {
    return {
      sucesso: false,
      capturado: false,
      mensagem: 'Enfraqueça o monstro abaixo de 30% de HP antes de usar a Isca!',
      proximaSeed: seed,
    };
  }
  if (contarItemPorId(personagem, def.iscaItemId) < 1) {
    return {
      sucesso: false,
      capturado: false,
      mensagem: `Precisa de 1x Isca deste mapa (crie no Ferreiro).`,
      proximaSeed: seed,
    };
  }

  consumirItemPorId(personagem, def.iscaItemId, 1);
  const r = proximoRng(seed);
  if (r.valor * 100 >= def.chanceCapturaPercent) {
    return {
      sucesso: true,
      capturado: false,
      mensagem: `${def.nome} escapou da isca! (${def.chanceCapturaPercent}% de chance)`,
      proximaSeed: r.proximaSeed,
    };
  }

  if (!personagem.mascotes) personagem.mascotes = {};
  const jaTem = personagem.mascotes[def.id];
  if (jaTem) {
    jaTem.intimidade = Math.min(100, jaTem.intimidade + 15);
    jaTem.fome = 100;
    return {
      sucesso: true,
      capturado: true,
      mensagem: `Intimidade com ${def.nome} aumentou para ${jaTem.intimidade}!`,
      proximaSeed: r.proximaSeed,
    };
  }

  personagem.mascotes[def.id] = { fome: 80, intimidade: 10 };
  if (!personagem.mascoteAtivoId) {
    personagem.mascoteAtivoId = def.id;
  }
  return {
    sucesso: true,
    capturado: true,
    mensagem: `Você capturou ${def.nome}!`,
    proximaSeed: r.proximaSeed,
  };
}

export function alimentarMascote(
  personagem: Personagem,
  mascoteId: string
): { sucesso: boolean; mensagem: string } {
  const def = buscarMascotePorId(mascoteId);
  const estado = personagem.mascotes?.[mascoteId];
  if (!def || !estado) {
    return { sucesso: false, mensagem: 'Mascote não encontrado.' };
  }
  if (contarItemPorId(personagem, def.comidaItemId) < 1) {
    return {
      sucesso: false,
      mensagem: `Falta 1x ${def.comidaNome} para alimentar.`,
    };
  }
  consumirItemPorId(personagem, def.comidaItemId, 1);
  estado.fome = Math.min(100, estado.fome + 40);
  estado.intimidade = Math.min(100, estado.intimidade + 8);
  return {
    sucesso: true,
    mensagem: `${def.nome} alimentado! Fome ${estado.fome}% · Intimidade ${estado.intimidade}.`,
  };
}

export function definirMascoteAtivo(
  personagem: Personagem,
  mascoteId: string | null
): void {
  if (mascoteId === null) {
    personagem.mascoteAtivoId = null;
    return;
  }
  if (personagem.mascotes?.[mascoteId]) {
    personagem.mascoteAtivoId = mascoteId;
  }
}

export function calcularBonusMascoteAtivo(personagem: Personagem): {
  ataquePercent: number;
  ataqueMagicoPercent: number;
  defesaPercent: number;
  critico: number;
  esquiva: number;
  hpPercent: number;
  spPercent: number;
  velocidadePercent: number;
} {
  const res = {
    ataquePercent: 0,
    ataqueMagicoPercent: 0,
    defesaPercent: 0,
    critico: 0,
    esquiva: 0,
    hpPercent: 0,
    spPercent: 0,
    velocidadePercent: 0,
  };
  const ativoId = personagem.mascoteAtivoId;
  if (!ativoId) return res;
  const def = buscarMascotePorId(ativoId);
  const estado = personagem.mascotes?.[ativoId];
  if (!def || !estado) return res;

  const multIntimidade = 1 + estado.intimidade / 100;
  const multFome = estado.fome > 0 ? 1 : 0.5;
  const multEvol = estado.evoluido ? 1.5 : 1;
  const valor = Math.round(def.bonusBase * multIntimidade * multFome * multEvol * 10) / 10;

  if (def.bonusTipo === 'ataque') res.ataquePercent = valor;
  else if (def.bonusTipo === 'ataqueMagico') res.ataqueMagicoPercent = valor;
  else if (def.bonusTipo === 'defesa') res.defesaPercent = valor;
  else if (def.bonusTipo === 'critico') res.critico = valor;
  else if (def.bonusTipo === 'esquiva') res.esquiva = valor;
  else if (def.bonusTipo === 'hp') res.hpPercent = valor;
  else if (def.bonusTipo === 'sp') res.spPercent = valor;
  else if (def.bonusTipo === 'velocidade') res.velocidadePercent = valor;
  return res;
}

export interface DefinicaoMontaria {
  id: string;
  nome: string;
  pastaAnimal: 'Horse' | 'WildBoar' | 'Lion' | 'DogBlack';
  bonusVelocidadePercent: number; // +30..+60%
  custoCoroas: number;
  custoSelos: number;
}

export const CATALOGO_MONTARIAS: DefinicaoMontaria[] = [
  {
    id: 'montaria-cavalo',
    nome: 'Corcel de Aurora',
    pastaAnimal: 'Horse',
    bonusVelocidadePercent: 30,
    custoCoroas: 5000,
    custoSelos: 0,
  },
  {
    id: 'montaria-javali',
    nome: 'Javali Blindado',
    pastaAnimal: 'WildBoar',
    bonusVelocidadePercent: 40,
    custoCoroas: 0,
    custoSelos: 15,
  },
  {
    id: 'montaria-lobo',
    nome: 'Mastim Sombrio',
    pastaAnimal: 'DogBlack',
    bonusVelocidadePercent: 50,
    custoCoroas: 15000,
    custoSelos: 0,
  },
  {
    id: 'montaria-leao',
    nome: 'Leão Dourado',
    pastaAnimal: 'Lion',
    bonusVelocidadePercent: 60,
    custoCoroas: 25000,
    custoSelos: 0,
  },
];

export function evoluirMascote(
  personagem: Personagem,
  mascoteId: string
): { sucesso: boolean; mensagem: string } {
  const est = personagem.mascotes?.[mascoteId];
  const def = buscarMascotePorId(mascoteId);
  if (!est || !def) return { sucesso: false, mensagem: 'Mascote não encontrado.' };
  if (est.evoluido) return { sucesso: false, mensagem: 'Mascote já evoluído.' };
  if (est.intimidade < 100) {
    return { sucesso: false, mensagem: 'Exige intimidade máxima (100) para evoluir.' };
  }
  const matEvolucao = 'minerio-brilhante';
  if (contarItemPorId(personagem, matEvolucao) < 1) {
    return { sucesso: false, mensagem: 'Precisa de 1x Minério Brilhante para evoluir.' };
  }
  consumirItemPorId(personagem, matEvolucao, 1);
  est.evoluido = true;
  return {
    sucesso: true,
    mensagem: `${def.nome} evoluiu! Bônus x1.5 e habilidade passiva ativa.`,
  };
}

export function comprarMontaria(
  personagem: Personagem,
  montariaId: string
): { sucesso: boolean; mensagem: string } {
  const m = CATALOGO_MONTARIAS.find((x) => x.id === montariaId);
  if (!m) return { sucesso: false, mensagem: 'Montaria inválida.' };
  const atuais = personagem.montarias ?? [];
  if (atuais.includes(m.id)) {
    personagem.montariaAtivaId = m.id;
    return { sucesso: true, mensagem: `${m.nome} equipada!` };
  }
  if (m.custoCoroas > 0 && personagem.coroas < m.custoCoroas) {
    return { sucesso: false, mensagem: `Precisa de ${m.custoCoroas} Coroas.` };
  }
  if (m.custoSelos > 0 && (personagem.selosCaca ?? 0) < m.custoSelos) {
    return { sucesso: false, mensagem: `Precisa de ${m.custoSelos} Selos de Caça.` };
  }
  if (m.custoCoroas > 0) personagem.coroas -= m.custoCoroas;
  if (m.custoSelos > 0) personagem.selosCaca = (personagem.selosCaca ?? 0) - m.custoSelos;
  personagem.montarias = [...atuais, m.id];
  personagem.montariaAtivaId = m.id;
  return { sucesso: true, mensagem: `${m.nome} adquirida e equipada!` };
}

export function bonusColecaoEstabuloPercent(personagem: Personagem): number {
  const total =
    Object.keys(personagem.mascotes ?? {}).length +
    (personagem.montarias?.length ?? 0);
  return Math.floor(total / 5);
}
