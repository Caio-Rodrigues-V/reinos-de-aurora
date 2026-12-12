import { ganharXpBase, resetarAtributosForcado } from './character';
import { buscarDefinicaoItem } from './data/items';
import { MAPAS, type DefinicaoMonstro } from './data/maps';
import {
  adicionarItemMochila,
  consumirItemPorId,
  contarItemPorId,
} from './inventory';
import { proximoRng, rngInteiro } from './rng';
import type { Personagem } from './types';

export type TipoContrato = 'abate' | 'entrega';

export interface ContratoCaca {
  id: string;
  tipo: TipoContrato;
  monstroId: string;
  monstroNome: string;
  itemId?: string;
  itemNome?: string;
  quantidadeNecessaria: number;
  progressoAbates: number;
  recompensaXpBase: number;
  recompensaCoroas: number;
  recompensaSelos: number;
  entregue: boolean;
}

export interface EstadoQuadroContratos {
  dataDia: string;
  contratos: ContratoCaca[];
}

export interface ItemLojaSelos {
  id:
    | 'pocao-hp-grande'
    | 'pergaminho-xp-50'
    | 'pergaminho-carta-100'
    | 'reset-atributos';
  nome: string;
  custoSelos: number;
  descricao: string;
}

export const ITENS_LOJA_SELOS: ItemLojaSelos[] = [
  {
    id: 'pocao-hp-grande',
    nome: 'Poção Grande de HP',
    custoSelos: 1,
    descricao: 'Recupera 320 de HP instantaneamente.',
  },
  {
    id: 'pergaminho-xp-50',
    nome: 'Pergaminho de Treino (+50% XP · 30 min)',
    custoSelos: 5,
    descricao: 'Multiplica XP base e de classe recebidos por 1,5x durante 30 minutos.',
  },
  {
    id: 'pergaminho-carta-100',
    nome: 'Pergaminho da Fortuna (+100% Carta · 30 min)',
    custoSelos: 10,
    descricao: 'Dobra a chance de drop de cartas durante 30 minutos.',
  },
  {
    id: 'reset-atributos',
    nome: 'Pergaminho de Reset de Atributos',
    custoSelos: 20,
    descricao: 'Reinicia todos os atributos para 1 e devolve os pontos gastos.',
  },
];

export function dataChaveSaoPaulo(agoraMs = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(agoraMs));
  } catch {
    const brt = new Date(agoraMs - 3 * 3600 * 1000);
    return brt.toISOString().slice(0, 10);
  }
}

function hashSeedDia(dataDia: string): number {
  let h = 2166136261;
  for (let i = 0; i < dataDia.length; i += 1) {
    h ^= dataDia.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

function listarTodosMonstrosComuns(): DefinicaoMonstro[] {
  const todos: DefinicaoMonstro[] = [];
  for (const m of MAPAS) {
    for (const mon of m.monstros) {
      todos.push(mon);
    }
  }
  return todos;
}

function criarContratoParaMonstro(
  dataDia: string,
  indice: number,
  monstro: DefinicaoMonstro,
  tipo: TipoContrato,
  xpBaseProximo: number
): ContratoCaca {
  const material = monstro.tabelaDrops.find((d) => {
    const def = buscarDefinicaoItem(d.itemId);
    return def?.categoria === 'material';
  });

  const tipoFinal: TipoContrato =
    tipo === 'entrega' && material ? 'entrega' : 'abate';

  return {
    id: `${dataDia}-${indice}-${monstro.id}`,
    tipo: tipoFinal,
    monstroId: monstro.id,
    monstroNome: monstro.nome,
    itemId: tipoFinal === 'entrega' ? material?.itemId : undefined,
    itemNome: tipoFinal === 'entrega' ? material?.nome : undefined,
    quantidadeNecessaria: tipoFinal === 'entrega' ? 20 : 150,
    progressoAbates: 0,
    recompensaXpBase: Math.max(15, Math.floor(xpBaseProximo * 0.03)),
    recompensaCoroas: Math.max(50, monstro.coroas * 20),
    recompensaSelos: 1,
    entregue: false,
  };
}

export function garantirQuadroDoDia(
  personagem: Personagem,
  quadroAtual: EstadoQuadroContratos | undefined,
  isVip: boolean,
  agoraMs = Date.now()
): EstadoQuadroContratos {
  const dataDia = dataChaveSaoPaulo(agoraMs);
  const metaQtd = isVip ? 4 : 3;

  if (
    quadroAtual &&
    quadroAtual.dataDia === dataDia &&
    quadroAtual.contratos.length >= metaQtd
  ) {
    return quadroAtual;
  }

  const todos = listarTodosMonstrosComuns();
  const minNivel = personagem.nivelBase - 10;
  const maxNivel = personagem.nivelBase + 5;
  let candidatos = todos.filter(
    (m) => m.nivel >= minNivel && m.nivel <= maxNivel
  );
  if (candidatos.length === 0) {
    candidatos = [...todos].sort(
      (a, b) =>
        Math.abs(a.nivel - personagem.nivelBase) -
        Math.abs(b.nivel - personagem.nivelBase)
    );
  }

  let seed = hashSeedDia(dataDia);
  const baseContratos =
    quadroAtual && quadroAtual.dataDia === dataDia
      ? [...quadroAtual.contratos]
      : [];

  for (let i = 0; i < metaQtd; i += 1) {
    const rMon = rngInteiro(seed, 0, candidatos.length - 1);
    seed = rMon.proximaSeed;
    const rTipo = proximoRng(seed);
    seed = rTipo.proximaSeed;
    if (i < baseContratos.length) continue;

    const monstro = candidatos[rMon.valor];
    const tipo: TipoContrato = rTipo.valor < 0.5 ? 'abate' : 'entrega';
    baseContratos.push(
      criarContratoParaMonstro(
        dataDia,
        i + 1,
        monstro,
        tipo,
        personagem.xpBaseProximo
      )
    );
  }

  return {
    dataDia,
    contratos: baseContratos,
  };
}

export function registrarAbateContrato(
  quadro: EstadoQuadroContratos | undefined,
  monstroId: string
): void {
  if (!quadro) return;
  for (const c of quadro.contratos) {
    if (!c.entregue && c.tipo === 'abate' && c.monstroId === monstroId) {
      c.progressoAbates = Math.min(
        c.quantidadeNecessaria,
        c.progressoAbates + 1
      );
    }
  }
}

export function progressoContrato(
  personagem: Personagem,
  contrato: ContratoCaca
): number {
  if (contrato.tipo === 'abate') {
    return Math.min(contrato.quantidadeNecessaria, contrato.progressoAbates);
  }
  if (!contrato.itemId) return 0;
  return Math.min(
    contrato.quantidadeNecessaria,
    contarItemPorId(personagem, contrato.itemId)
  );
}

export function entregarContrato(
  personagem: Personagem,
  quadro: EstadoQuadroContratos,
  contratoId: string
): { sucesso: boolean; mensagem: string } {
  const contrato = quadro.contratos.find((c) => c.id === contratoId);
  if (!contrato) {
    return { sucesso: false, mensagem: 'Contrato não encontrado.' };
  }
  if (contrato.entregue) {
    return { sucesso: false, mensagem: 'Contrato já entregue.' };
  }

  const prog = progressoContrato(personagem, contrato);
  if (prog < contrato.quantidadeNecessaria) {
    return {
      sucesso: false,
      mensagem: `Progresso insuficiente (${prog}/${contrato.quantidadeNecessaria}).`,
    };
  }

  if (contrato.tipo === 'entrega' && contrato.itemId) {
    if (!consumirItemPorId(personagem, contrato.itemId, contrato.quantidadeNecessaria)) {
      return {
        sucesso: false,
        mensagem: `Faltam ${contrato.itemNome ?? 'itens'} na mochila.`,
      };
    }
  }

  contrato.entregue = true;
  ganharXpBase(personagem, contrato.recompensaXpBase);
  personagem.coroas += contrato.recompensaCoroas;
  personagem.selosCaca = (personagem.selosCaca ?? 0) + contrato.recompensaSelos;

  return {
    sucesso: true,
    mensagem: `Contrato entregue! +${contrato.recompensaXpBase} XP, +${contrato.recompensaCoroas} Coroas e +${contrato.recompensaSelos} Selo de Caça.`,
  };
}

export function comprarComSelos(
  personagem: Personagem,
  itemId: ItemLojaSelos['id'],
  agoraMs = Date.now()
): { sucesso: boolean; mensagem: string } {
  const item = ITENS_LOJA_SELOS.find((i) => i.id === itemId);
  if (!item) {
    return { sucesso: false, mensagem: 'Item inválido na loja de Selos.' };
  }
  const selos = personagem.selosCaca ?? 0;
  if (selos < item.custoSelos) {
    return {
      sucesso: false,
      mensagem: `Selos insuficientes (precisa de ${item.custoSelos}).`,
    };
  }

  if (item.id === 'pocao-hp-grande') {
    const add = adicionarItemMochila(personagem, 'pocao-hp-grande', 1);
    if (!add.sucesso) return add;
  } else if (item.id === 'pergaminho-xp-50') {
    personagem.buffsTemporarios = personagem.buffsTemporarios ?? {};
    const base = Math.max(agoraMs, personagem.buffsTemporarios.xpAteMs ?? 0);
    personagem.buffsTemporarios.xpAteMs = base + 30 * 60 * 1000;
  } else if (item.id === 'pergaminho-carta-100') {
    personagem.buffsTemporarios = personagem.buffsTemporarios ?? {};
    const base = Math.max(agoraMs, personagem.buffsTemporarios.cartaAteMs ?? 0);
    personagem.buffsTemporarios.cartaAteMs = base + 30 * 60 * 1000;
  } else if (item.id === 'reset-atributos') {
    resetarAtributosForcado(personagem);
  }

  personagem.selosCaca = selos - item.custoSelos;
  return {
    sucesso: true,
    mensagem: `${item.nome} adquirido com sucesso!`,
  };
}
