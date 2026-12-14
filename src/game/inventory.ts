import { CATALOGO_CLASSES } from './data/classes';
import {
  ORDEM_RARIDADE,
  RECEITAS_FERREIRO,
  buscarDefinicaoItem,
  type CategoriaItem,
  type SlotEquipamento,
} from './data/items';
import { calcularHpMaximo, calcularSpMaximo } from './formulas';
import { sortearSlotsRuna } from './runes';
import {
  COSMETICOS_COROAS,
  LIMITE_DIARIO_MINERIO_BRILHANTE,
  LIMITE_EXPANSAO_PESO,
  PASSO_EXPANSAO_PESO,
  custoProximaExpansaoPeso,
  custoReparoItem,
} from './economy';
import { proximoRng, rngInteiro } from './rng';
import type {
  AtributoId,
  EquipamentosPersonagem,
  ItemNaMochila,
  Personagem,
} from './types';

export type OrdenacaoMochila = 'nome' | 'raridade' | 'peso' | 'valor';

export const NIVEL_REFINO_MAXIMO = 10;

export function criarEquipamentosVazios(): EquipamentosPersonagem {
  return {
    arma: null,
    escudo: null,
    cabeca: null,
    armadura: null,
    capa: null,
    botas: null,
    acessorio1: null,
    acessorio2: null,
  };
}

export function calcularPesoMaximo(personagem: Personagem): number {
  const base = 200 + personagem.atributos.forca * 8 + (personagem.expansaoPeso ?? 0);
  return (personagem.renascimentos ?? 0) >= 3
    ? Math.floor(base * 1.1)
    : base;
}

export function calcularPesoAtual(personagem: Personagem): number {
  return personagem.mochila.reduce(
    (acc, item) => acc + item.pesoUnitario * item.quantidade,
    0
  );
}

export function adicionarItemMochila(
  personagem: Personagem,
  itemId: string,
  quantidade = 1
): { sucesso: boolean; mensagem: string } {
  const def = buscarDefinicaoItem(itemId);
  if (!def || quantidade <= 0) {
    return { sucesso: false, mensagem: 'Item inválido.' };
  }

  const pesoAdicional = def.peso * quantidade;
  const pesoAtual = calcularPesoAtual(personagem);
  const pesoMax = calcularPesoMaximo(personagem);
  if (pesoAtual + pesoAdicional > pesoMax) {
    return { sucesso: false, mensagem: 'Mochila sem capacidade de peso.' };
  }

  if (def.categoria !== 'equipamento') {
    const existente = personagem.mochila.find((i) => i.itemId === itemId);
    if (existente) {
      existente.quantidade += quantidade;
      return { sucesso: true, mensagem: `${def.nome} x${quantidade} adicionado.` };
    }
    personagem.mochila.push({
      uid: personagem.proximoItemUid++,
      itemId: def.id,
      nome: def.nome,
      categoria: def.categoria,
      raridade: def.raridade,
      quantidade,
      pesoUnitario: def.peso,
      nivelRefino: 0,
      slotsCarta: 0,
      cartasEncaixadas: [],
    });
    return { sucesso: true, mensagem: `${def.nome} x${quantidade} adicionado.` };
  }

  for (let i = 0; i < quantidade; i += 1) {
    personagem.mochila.push({
      uid: personagem.proximoItemUid++,
      itemId: def.id,
      nome: def.nome,
      categoria: def.categoria,
      raridade: def.raridade,
      quantidade: 1,
      pesoUnitario: def.peso,
      nivelRefino: 0,
      slotsCarta: Math.min(4, Math.max(0, def.slotsCarta ?? 0)),
      cartasEncaixadas: [],
      slotsRuna: def.categoria === 'equipamento' ? sortearSlotsRuna() : 0,
      runas: [],
    });
  }
  return { sucesso: true, mensagem: `${def.nome} adicionado à mochila.` };
}

export function removerItemMochila(
  personagem: Personagem,
  uid: number,
  quantidade = 1
): boolean {
  const idx = personagem.mochila.findIndex((i) => i.uid === uid);
  if (idx === -1 || quantidade <= 0) return false;

  const item = personagem.mochila[idx];
  if (item.quantidade < quantidade) return false;

  item.quantidade -= quantidade;
  if (item.quantidade <= 0) {
    personagem.mochila.splice(idx, 1);
  }
  return true;
}

export function contarItemPorId(personagem: Personagem, itemId: string): number {
  return personagem.mochila
    .filter((i) => i.itemId === itemId)
    .reduce((acc, i) => acc + i.quantidade, 0);
}

export function consumirItemPorId(
  personagem: Personagem,
  itemId: string,
  quantidade = 1
): boolean {
  if (contarItemPorId(personagem, itemId) < quantidade) return false;
  let restante = quantidade;
  for (let i = personagem.mochila.length - 1; i >= 0 && restante > 0; i -= 1) {
    const item = personagem.mochila[i];
    if (item.itemId !== itemId) continue;
    const usar = Math.min(restante, item.quantidade);
    item.quantidade -= usar;
    restante -= usar;
    if (item.quantidade <= 0) {
      personagem.mochila.splice(i, 1);
    }
  }
  return true;
}

export function usarConsumivel(
  personagem: Personagem,
  uid: number
): { sucesso: boolean; mensagem: string } {
  const item = personagem.mochila.find((i) => i.uid === uid);
  if (!item || item.categoria !== 'consumivel') {
    return { sucesso: false, mensagem: 'Item não é consumível.' };
  }

  const def = buscarDefinicaoItem(item.itemId);
  if (!def) {
    return { sucesso: false, mensagem: 'Definição do item não encontrada.' };
  }

  const hpMax = calcularHpMaximo(personagem);
  const spMax = calcularSpMaximo(personagem);

  if (def.curaHp) {
    personagem.hp = Math.min(hpMax, personagem.hp + def.curaHp);
  }
  if (def.curaSp) {
    personagem.sp = Math.min(spMax, personagem.sp + def.curaSp);
  }

  removerItemMochila(personagem, uid, 1);
  return { sucesso: true, mensagem: `${def.nome} utilizado.` };
}

export function equiparItem(
  personagem: Personagem,
  uid: number
): { sucesso: boolean; mensagem: string } {
  const idx = personagem.mochila.findIndex((i) => i.uid === uid);
  if (idx === -1) {
    return { sucesso: false, mensagem: 'Item não encontrado na mochila.' };
  }

  const item = personagem.mochila[idx];
  const def = buscarDefinicaoItem(item.itemId);
  if (!def || def.categoria !== 'equipamento' || !def.slotEquipamento) {
    return { sucesso: false, mensagem: 'Este item não pode ser equipado.' };
  }

  if (def.slotEquipamento === 'arma' && def.tipoArma) {
    const classeDef = CATALOGO_CLASSES[personagem.classe];
    if (!classeDef.armasPermitidas.includes(def.tipoArma)) {
      return {
        sucesso: false,
        mensagem: `${classeDef.nome} não pode equipar armas do tipo ${def.tipoArma}.`,
      };
    }
  }

  let slotAlvo: SlotEquipamento;
  if (def.slotEquipamento === 'acessorio') {
    slotAlvo = !personagem.equipamentos.acessorio1
      ? 'acessorio1'
      : !personagem.equipamentos.acessorio2
        ? 'acessorio2'
        : 'acessorio1';
  } else {
    slotAlvo = def.slotEquipamento;
  }

  const anterior = personagem.equipamentos[slotAlvo];
  personagem.mochila.splice(idx, 1);
  personagem.equipamentos[slotAlvo] = item;

  if (anterior) {
    personagem.mochila.push(anterior);
  }

  const hpMax = calcularHpMaximo(personagem);
  const spMax = calcularSpMaximo(personagem);
  personagem.hp = Math.min(personagem.hp, hpMax);
  personagem.sp = Math.min(personagem.sp, spMax);

  return { sucesso: true, mensagem: `${item.nome} equipado.` };
}

export function desequiparSlot(
  personagem: Personagem,
  slot: SlotEquipamento
): { sucesso: boolean; mensagem: string } {
  const equipado = personagem.equipamentos[slot];
  if (!equipado) {
    return { sucesso: false, mensagem: 'Slot já está vazio.' };
  }

  if (
    calcularPesoAtual(personagem) + equipado.pesoUnitario >
    calcularPesoMaximo(personagem)
  ) {
    return { sucesso: false, mensagem: 'Sem espaço de peso na mochila.' };
  }

  personagem.equipamentos[slot] = null;
  personagem.mochila.push(equipado);

  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));

  return { sucesso: true, mensagem: `${equipado.nome} desequipado.` };
}

export function comprarItemLoja(
  personagem: Personagem,
  itemId: string,
  quantidade = 1
): { sucesso: boolean; mensagem: string } {
  const def = buscarDefinicaoItem(itemId);
  if (!def || def.valorCompra <= 0 || quantidade <= 0) {
    return { sucesso: false, mensagem: 'Item indisponível na loja.' };
  }

  const hojeBr = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
  if (itemId === 'minerio-brilhante') {
    if (!personagem.comprasDiariasLoja || personagem.comprasDiariasLoja.data !== hojeBr) {
      personagem.comprasDiariasLoja = { data: hojeBr, itens: {} };
    }
    const jaComprado = personagem.comprasDiariasLoja.itens[itemId] ?? 0;
    if (jaComprado + quantidade > LIMITE_DIARIO_MINERIO_BRILHANTE) {
      return {
        sucesso: false,
        mensagem: `Limite diário de ${LIMITE_DIARIO_MINERIO_BRILHANTE}x Minério Brilhante atingido.`,
      };
    }
  }

  const custoTotal = def.valorCompra * quantidade;
  if (personagem.coroas < custoTotal) {
    return {
      sucesso: false,
      mensagem: `Coroas insuficientes (precisa de ${custoTotal}).`,
    };
  }

  const add = adicionarItemMochila(personagem, itemId, quantidade);
  if (!add.sucesso) {
    return add;
  }

  if (itemId === 'minerio-brilhante' && personagem.comprasDiariasLoja) {
    personagem.comprasDiariasLoja.itens[itemId] =
      (personagem.comprasDiariasLoja.itens[itemId] ?? 0) + quantidade;
  }

  personagem.coroas -= custoTotal;
  return {
    sucesso: true,
    mensagem: `Comprou ${def.nome} x${quantidade} por ${custoTotal} Coroas.`,
  };
}

export function venderItemMochila(
  personagem: Personagem,
  uid: number,
  quantidade = 1
): { sucesso: boolean; mensagem: string } {
  const item = personagem.mochila.find((i) => i.uid === uid);
  if (!item || quantidade <= 0 || item.quantidade < quantidade) {
    return { sucesso: false, mensagem: 'Quantidade inválida para venda.' };
  }
  if (item.travado) {
    return { sucesso: false, mensagem: `${item.nome} está travado! Destrave antes de vender.` };
  }

  const def = buscarDefinicaoItem(item.itemId);
  const valorUnitario =
    (def?.valorVenda ?? 5) + item.nivelRefino * 15;
  const ganho = valorUnitario * quantidade;

  removerItemMochila(personagem, uid, quantidade);
  personagem.coroas += ganho;

  return {
    sucesso: true,
    mensagem: `Vendeu ${item.nome} x${quantidade} por ${ganho} Coroas.`,
  };
}

export function venderTodosMateriais(
  personagem: Personagem
): { quantidade: number; coroas: number } {
  let quantidade = 0;
  let coroas = 0;

  for (let i = personagem.mochila.length - 1; i >= 0; i -= 1) {
    const item = personagem.mochila[i];
    if (
      item.categoria !== 'material' ||
      item.itemId === 'minerio-forja' ||
      item.itemId === 'minerio-brilhante'
    ) {
      continue;
    }
    const def = buscarDefinicaoItem(item.itemId);
    const ganho = (def?.valorVenda ?? 5) * item.quantidade;
    quantidade += item.quantidade;
    coroas += ganho;
    personagem.mochila.splice(i, 1);
  }

  personagem.coroas += coroas;
  return { quantidade, coroas };
}

export interface RequisitosRefino {
  minerioId: 'minerio-forja' | 'minerio-brilhante';
  nomeMinerio: string;
  custoCoroas: number;
  chancePercent: number;
}

export function obterRequisitosRefino(nivelAtual: number): RequisitosRefino {
  if (nivelAtual < 4) {
    return {
      minerioId: 'minerio-forja',
      nomeMinerio: 'Minério de Forja',
      custoCoroas: (nivelAtual + 1) * 40,
      chancePercent: 100,
    };
  }

  const chances = [80, 70, 60, 50, 40, 30];
  const chance = chances[Math.min(chances.length - 1, nivelAtual - 4)];
  return {
    minerioId: 'minerio-brilhante',
    nomeMinerio: 'Minério Brilhante',
    custoCoroas: 180 * Math.pow(2, nivelAtual - 4),
    chancePercent: chance,
  };
}

export function refinarItem(
  personagem: Personagem,
  uid: number,
  seed: number
): { sucesso: boolean; mensagem: string; proximaSeed: number } {
  const item =
    personagem.mochila.find((i) => i.uid === uid) ??
    Object.values(personagem.equipamentos).find((e) => e?.uid === uid);

  if (!item || item.categoria !== 'equipamento') {
    return {
      sucesso: false,
      mensagem: 'Selecione um equipamento válido para refinar.',
      proximaSeed: seed,
    };
  }

  if (item.nivelRefino >= NIVEL_REFINO_MAXIMO) {
    return {
      sucesso: false,
      mensagem: `${item.nome} já está no refino máximo (+10).`,
      proximaSeed: seed,
    };
  }

  const req = obterRequisitosRefino(item.nivelRefino);
  if (personagem.coroas < req.custoCoroas) {
    return {
      sucesso: false,
      mensagem: `Precisa de ${req.custoCoroas} Coroas para refinar.`,
      proximaSeed: seed,
    };
  }

  if (contarItemPorId(personagem, req.minerioId) < 1) {
    return {
      sucesso: false,
      mensagem: `Falta 1x ${req.nomeMinerio}.`,
      proximaSeed: seed,
    };
  }

  personagem.coroas -= req.custoCoroas;
  consumirItemPorId(personagem, req.minerioId, 1);

  if (req.chancePercent >= 100) {
    item.nivelRefino += 1;
    return {
      sucesso: true,
      mensagem: `Sucesso! ${item.nome} refinado para +${item.nivelRefino}.`,
      proximaSeed: seed,
    };
  }

  const r = proximoRng(seed);
  if (r.valor * 100 < req.chancePercent) {
    item.nivelRefino += 1;
    return {
      sucesso: true,
      mensagem: `Sucesso! ${item.nome} subiu para +${item.nivelRefino}!`,
      proximaSeed: r.proximaSeed,
    };
  }

  item.nivelRefino = Math.max(0, item.nivelRefino - 1);
  return {
    sucesso: false,
    mensagem: `Falhou! ${item.nome} não quebrou e recuou para +${item.nivelRefino}.`,
    proximaSeed: r.proximaSeed,
  };
}

const ATRIBUTOS_ENCANTO: AtributoId[] = [
  'forca',
  'agilidade',
  'vitalidade',
  'inteligencia',
  'destreza',
  'sorte',
];

const ROTULOS_ATRIBUTO_ENCANTO: Record<AtributoId, string> = {
  forca: 'FOR',
  agilidade: 'AGI',
  vitalidade: 'VIT',
  inteligencia: 'INT',
  destreza: 'DES',
  sorte: 'SOR',
};

export function encantarEquipamento(
  personagem: Personagem,
  uid: number,
  seed: number
): { sucesso: boolean; mensagem: string; proximaSeed: number } {
  const item =
    personagem.mochila.find((i) => i.uid === uid) ??
    Object.values(personagem.equipamentos).find((e) => e?.uid === uid);

  if (!item || item.categoria !== 'equipamento') {
    return {
      sucesso: false,
      mensagem: 'Selecione um equipamento válido para encantar.',
      proximaSeed: seed,
    };
  }
  if (item.nivelRefino < 7) {
    return {
      sucesso: false,
      mensagem: `${item.nome} precisa estar pelo menos +7 para receber encantamento.`,
      proximaSeed: seed,
    };
  }
  if (contarItemPorId(personagem, 'pedra-encanto') < 1) {
    return {
      sucesso: false,
      mensagem: 'Falta 1x Pedra de Encanto.',
      proximaSeed: seed,
    };
  }

  consumirItemPorId(personagem, 'pedra-encanto', 1);
  const rAtr = rngInteiro(seed, 0, ATRIBUTOS_ENCANTO.length - 1);
  const minVal = item.nivelRefino >= 9 ? 3 : 2;
  const maxVal = item.nivelRefino >= 9 ? 6 : 5;
  const rVal = rngInteiro(rAtr.proximaSeed, minVal, maxVal);
  const atributo = ATRIBUTOS_ENCANTO[rAtr.valor];
  item.encanto = { atributo, valor: rVal.valor };

  return {
    sucesso: true,
    mensagem: `${item.nome} encantado com +${rVal.valor} ${ROTULOS_ATRIBUTO_ENCANTO[atributo]}!`,
    proximaSeed: rVal.proximaSeed,
  };
}

export function alternarTravaItem(
  personagem: Personagem,
  uid: number
): { sucesso: boolean; mensagem: string } {
  const item = personagem.mochila.find((i) => i.uid === uid);
  if (!item) {
    return { sucesso: false, mensagem: 'Item não encontrado na mochila.' };
  }
  item.travado = !item.travado;
  return {
    sucesso: true,
    mensagem: item.travado
      ? `${item.nome} travado.`
      : `${item.nome} destravado.`,
  };
}

export function filtrarEOrdenarItens(
  itens: ItemNaMochila[],
  categoria: 'todos' | CategoriaItem,
  busca: string,
  ordenarPor: OrdenacaoMochila
): ItemNaMochila[] {
  const termo = busca.trim().toLowerCase();

  const filtrados = itens.filter((item) => {
    if (categoria !== 'todos' && item.categoria !== categoria) return false;
    if (termo && !item.nome.toLowerCase().includes(termo)) return false;
    return true;
  });

  return [...filtrados].sort((a, b) => {
    if (ordenarPor === 'nome') return a.nome.localeCompare(b.nome, 'pt-BR');
    if (ordenarPor === 'raridade') {
      return ORDEM_RARIDADE[b.raridade] - ORDEM_RARIDADE[a.raridade];
    }
    if (ordenarPor === 'peso') {
      return b.pesoUnitario * b.quantidade - a.pesoUnitario * a.quantidade;
    }
    const va = (buscarDefinicaoItem(a.itemId)?.valorVenda ?? 0) + a.nivelRefino * 15;
    const vb = (buscarDefinicaoItem(b.itemId)?.valorVenda ?? 0) + b.nivelRefino * 15;
    return vb - va;
  });
}

export function depositarNoArmazem(
  personagem: Personagem,
  armazem: ItemNaMochila[],
  uid: number,
  isVip: boolean
): { sucesso: boolean; mensagem: string } {
  if (!isVip) {
    return {
      sucesso: false,
      mensagem: 'Armazém remoto disponível apenas para VIP.',
    };
  }
  const idx = personagem.mochila.findIndex((i) => i.uid === uid);
  if (idx === -1) {
    return { sucesso: false, mensagem: 'Item não encontrado na mochila.' };
  }
  const item = personagem.mochila[idx];
  personagem.mochila.splice(idx, 1);

  if (item.categoria !== 'equipamento') {
    const existente = armazem.find((a) => a.itemId === item.itemId);
    if (existente) {
      existente.quantidade += item.quantidade;
      return {
        sucesso: true,
        mensagem: `${item.nome} guardado no armazém remoto.`,
      };
    }
  }
  armazem.push(item);
  return {
    sucesso: true,
    mensagem: `${item.nome} guardado no armazém remoto.`,
  };
}

export function retirarDoArmazem(
  personagem: Personagem,
  armazem: ItemNaMochila[],
  uid: number,
  isVip: boolean
): { sucesso: boolean; mensagem: string } {
  if (!isVip) {
    return {
      sucesso: false,
      mensagem: 'Armazém remoto disponível apenas para VIP.',
    };
  }
  const idx = armazem.findIndex((i) => i.uid === uid);
  if (idx === -1) {
    return { sucesso: false, mensagem: 'Item não encontrado no armazém.' };
  }
  const item = armazem[idx];
  const pesoAdicional = item.pesoUnitario * item.quantidade;
  if (
    calcularPesoAtual(personagem) + pesoAdicional >
    calcularPesoMaximo(personagem)
  ) {
    return { sucesso: false, mensagem: 'Mochila sem capacidade de peso.' };
  }

  armazem.splice(idx, 1);
  if (item.categoria !== 'equipamento') {
    const existente = personagem.mochila.find((m) => m.itemId === item.itemId);
    if (existente) {
      existente.quantidade += item.quantidade;
      return {
        sucesso: true,
        mensagem: `${item.nome} retirado do armazém.`,
      };
    }
  }
  personagem.mochila.push(item);
  return {
    sucesso: true,
    mensagem: `${item.nome} retirado do armazém.`,
  };
}

export function criarItemReceita(
  personagem: Personagem,
  receitaId: string
): { sucesso: boolean; mensagem: string } {
  const receita = RECEITAS_FERREIRO.find((r) => r.id === receitaId);
  if (!receita) {
    return { sucesso: false, mensagem: 'Receita inválida.' };
  }
  const def = buscarDefinicaoItem(receita.resultadoItemId);
  if (!def) {
    return { sucesso: false, mensagem: 'Item da receita não encontrado.' };
  }
  if (personagem.coroas < receita.custoCoroas) {
    return {
      sucesso: false,
      mensagem: `Precisa de ${receita.custoCoroas} Coroas.`,
    };
  }
  for (const mat of receita.materiais) {
    if (contarItemPorId(personagem, mat.itemId) < mat.quantidade) {
      const defMat = buscarDefinicaoItem(mat.itemId);
      return {
        sucesso: false,
        mensagem: `Falta ${defMat?.nome ?? mat.itemId} (${contarItemPorId(
          personagem,
          mat.itemId
        )}/${mat.quantidade}).`,
      };
    }
  }

  const add = adicionarItemMochila(personagem, def.id, 1);
  if (!add.sucesso) return add;

  personagem.coroas -= receita.custoCoroas;
  for (const mat of receita.materiais) {
    consumirItemPorId(personagem, mat.itemId, mat.quantidade);
  }

  return {
    sucesso: true,
    mensagem: `${def.nome} criado com sucesso!`,
  };
}

export function repararEquipamento(
  personagem: Personagem,
  uid: number
): { sucesso: boolean; mensagem: string } {
  const item =
    Object.values(personagem.equipamentos).find((e) => e?.uid === uid) ??
    personagem.mochila.find((i) => i.uid === uid);
  if (!item || item.categoria !== 'equipamento') {
    return { sucesso: false, mensagem: 'Equipamento não encontrado.' };
  }
  const dur = item.durabilidade ?? 100;
  if (dur >= 100) {
    return { sucesso: false, mensagem: `${item.nome} já está com 100% de durabilidade.` };
  }
  const custo = custoReparoItem(item.raridade, item.nivelRefino, dur);
  if (personagem.coroas < custo) {
    return {
      sucesso: false,
      mensagem: `Reparar ${item.nome} custa ${custo} Coroas.`,
    };
  }
  personagem.coroas -= custo;
  item.durabilidade = 100;
  return {
    sucesso: true,
    mensagem: `${item.nome} reparado por ${custo} Coroas.`,
  };
}

export function expandirPesoMochila(
  personagem: Personagem
): { sucesso: boolean; mensagem: string } {
  const atual = personagem.expansaoPeso ?? 0;
  if (atual >= LIMITE_EXPANSAO_PESO) {
    return { sucesso: false, mensagem: 'Capacidade extra máxima (+100) atingida.' };
  }
  const custo = custoProximaExpansaoPeso(atual);
  if (custo === null || personagem.coroas < custo) {
    return {
      sucesso: false,
      mensagem: `Expandir mochila custa ${custo ?? 0} Coroas.`,
    };
  }
  personagem.coroas -= custo;
  personagem.expansaoPeso = atual + PASSO_EXPANSAO_PESO;
  return {
    sucesso: true,
    mensagem: `Mochila expandida (+${PASSO_EXPANSAO_PESO} peso)!`,
  };
}

export function comprarCosmeticoCoroas(
  personagem: Personagem,
  cosmeticoId: string
): { sucesso: boolean; mensagem: string } {
  const def = COSMETICOS_COROAS.find((c) => c.id === cosmeticoId);
  if (!def) return { sucesso: false, mensagem: 'Cosmético inválido.' };
  const comprados = personagem.cosmeticosComprados ?? [];
  if (comprados.includes(def.id)) {
    if (def.tipo === 'titulo') {
      personagem.titulo = def.nome;
      return { sucesso: true, mensagem: `Título "${def.nome}" equipado!` };
    }
    return { sucesso: false, mensagem: 'Você já possui este cosmético.' };
  }
  if (personagem.coroas < def.custoCoroas) {
    return {
      sucesso: false,
      mensagem: `Precisa de ${def.custoCoroas} Coroas para ${def.nome}.`,
    };
  }
  personagem.coroas -= def.custoCoroas;
  personagem.cosmeticosComprados = [...comprados, def.id];
  if (def.tipo === 'titulo') {
    personagem.titulo = def.nome;
  }
  return {
    sucesso: true,
    mensagem: `${def.nome} adquirido por ${def.custoCoroas} Coroas!`,
  };
}
