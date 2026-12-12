import type { ConfiguracaoBot } from './bot';
import { xpNecessariaClasse } from './data/attributes';
import {
  CATALOGO_CLASSES,
  PRIMEIRAS_CLASSES,
  SEGUNDAS_CLASSES_POR_PRIMEIRA,
  TRANSCENDIDAS_POR_SEGUNDA,
  buscarHabilidadeClasse,
} from './data/classes';
import { buscarDefinicaoItem } from './data/items';
import { calcularHpMaximo, calcularSpMaximo } from './formulas';
import {
  consumirItemPorId,
  contarItemPorId,
  desequiparSlot,
} from './inventory';
import type { ClasseId, Personagem } from './types';

export interface RascunhoHabilidades {
  niveis: Record<string, number>;
  pontosRestantes: number;
}

export function criarRascunhoHabilidades(
  personagem: Personagem
): RascunhoHabilidades {
  return {
    niveis: { ...personagem.habilidadesAprendidas },
    pontosRestantes: personagem.pontosHabilidadeLivres,
  };
}

export function requisitosHabilidadeAtendidos(
  classe: ClasseId,
  niveis: Record<string, number>,
  habilidadeId: string
): { atendidos: boolean; faltando: string[] } {
  const def = buscarHabilidadeClasse(classe, habilidadeId);
  if (!def?.requisitos || def.requisitos.length === 0) {
    return { atendidos: true, faltando: [] };
  }
  const faltando: string[] = [];
  for (const req of def.requisitos) {
    if ((niveis[req.id] ?? 0) < req.nivel) {
      const reqDef = buscarHabilidadeClasse(classe, req.id);
      faltando.push(`${reqDef?.nome ?? req.id} Nv. ${req.nivel}`);
    }
  }
  return { atendidos: faltando.length === 0, faltando };
}

export function incrementarRascunhoHabilidade(
  personagem: Personagem,
  rascunho: RascunhoHabilidades,
  habilidadeId: string
): boolean {
  const def = buscarHabilidadeClasse(personagem.classe, habilidadeId);
  if (!def || rascunho.pontosRestantes <= 0) return false;
  if (!requisitosHabilidadeAtendidos(personagem.classe, rascunho.niveis, habilidadeId).atendidos) {
    return false;
  }
  const atual = rascunho.niveis[habilidadeId] ?? 0;
  if (atual >= def.nivelMaximo) return false;
  rascunho.niveis[habilidadeId] = atual + 1;
  rascunho.pontosRestantes -= 1;
  return true;
}

export function decrementarRascunhoHabilidade(
  personagem: Personagem,
  rascunho: RascunhoHabilidades,
  habilidadeId: string
): boolean {
  const minPermitido = personagem.habilidadesAprendidas[habilidadeId] ?? 0;
  const atual = rascunho.niveis[habilidadeId] ?? 0;
  if (atual <= minPermitido) return false;
  rascunho.niveis[habilidadeId] = atual - 1;
  rascunho.pontosRestantes += 1;
  return true;
}

export function aplicarRascunhoHabilidades(
  personagem: Personagem,
  rascunho: RascunhoHabilidades
): { sucesso: boolean; mensagem: string } {
  personagem.habilidadesAprendidas = { ...rascunho.niveis };
  personagem.pontosHabilidadeLivres = rascunho.pontosRestantes;
  personagem.hp = Math.min(personagem.hp, calcularHpMaximo(personagem));
  personagem.sp = Math.min(personagem.sp, calcularSpMaximo(personagem));
  return { sucesso: true, mensagem: 'Habilidades aplicadas com sucesso.' };
}

export function obterOpcoesEvolucaoClasse(personagem: Personagem): ClasseId[] {
  if (
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste'
  ) {
    return PRIMEIRAS_CLASSES;
  }

  const segundas = SEGUNDAS_CLASSES_POR_PRIMEIRA[personagem.classe] ?? [];
  if (!personagem.transcendido) {
    return segundas;
  }

  return segundas
    .map((s) => TRANSCENDIDAS_POR_SEGUNDA[s])
    .filter((id): id is ClasseId => Boolean(id));
}

export function podeIniciarProvaClasse(personagem: Personagem): {
  pode: boolean;
  motivo: string;
} {
  if (
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste'
  ) {
    if (personagem.nivelClasse < 10) {
      return {
        pode: false,
        motivo: `Precisa alcançar Nível de Classe 10 (atual: ${personagem.nivelClasse}).`,
      };
    }
    if (personagem.pontosHabilidadeLivres > 0) {
      return {
        pode: false,
        motivo: `Gaste todos os pontos de habilidade antes da prova (${personagem.pontosHabilidadeLivres} sobrando).`,
      };
    }
    return { pode: true, motivo: 'Pronto para iniciar a prova de 1ª classe!' };
  }

  if (PRIMEIRAS_CLASSES.includes(personagem.classe)) {
    if (personagem.nivelClasse < 40) {
      return {
        pode: false,
        motivo: `Precisa alcançar Nível de Classe 40 na 1ª classe (atual: ${personagem.nivelClasse}).`,
      };
    }
    if (personagem.pontosHabilidadeLivres > 0) {
      return {
        pode: false,
        motivo: `Gaste todos os pontos de habilidade antes da prova (${personagem.pontosHabilidadeLivres} sobrando).`,
      };
    }
    return {
      pode: true,
      motivo: personagem.transcendido
        ? 'Pronto para iniciar a prova da classe Transcendida!'
        : 'Pronto para iniciar a prova de 2ª classe!',
    };
  }

  return { pode: false, motivo: 'Você já alcançou a evolução máxima da classe.' };
}

export function iniciarProvaClasse(
  personagem: Personagem,
  classeAlvoId: ClasseId
): { sucesso: boolean; mensagem: string } {
  const checagem = podeIniciarProvaClasse(personagem);
  if (!checagem.pode) {
    return { sucesso: false, mensagem: checagem.motivo };
  }

  const permitidas = obterOpcoesEvolucaoClasse(personagem);

  if (!permitidas.includes(classeAlvoId)) {
    return { sucesso: false, mensagem: 'Classe inválida para evolução atual.' };
  }

  const def = CATALOGO_CLASSES[classeAlvoId];
  if (!def || !def.prova) {
    return { sucesso: false, mensagem: 'Classe sem prova configurada.' };
  }

  personagem.provaClasseAtiva = {
    classeAlvoId,
    abatesAtual: 0,
  };
  return {
    sucesso: true,
    mensagem: `Prova iniciada para ${def.nome}: derrote ${def.prova.quantidadeAbates}x ${def.prova.monstroNome} e entregue ${def.prova.quantidadeItem}x ${def.prova.itemNome}.`,
  };
}

export function registrarAbateProvaClasse(
  personagem: Personagem,
  monstroId: string
): void {
  const prova = personagem.provaClasseAtiva;
  if (!prova) return;
  const def = CATALOGO_CLASSES[prova.classeAlvoId]?.prova;
  if (!def || def.monstroId !== monstroId) return;
  if (prova.abatesAtual < def.quantidadeAbates) {
    prova.abatesAtual += 1;
  }
}

export function concluirProvaClasse(
  personagem: Personagem
): { sucesso: boolean; mensagem: string } {
  const prova = personagem.provaClasseAtiva;
  if (!prova) {
    return { sucesso: false, mensagem: 'Nenhuma prova ativa.' };
  }

  const classeDef = CATALOGO_CLASSES[prova.classeAlvoId];
  if (!classeDef?.prova) {
    return { sucesso: false, mensagem: 'Prova inválida.' };
  }

  if (prova.abatesAtual < classeDef.prova.quantidadeAbates) {
    return {
      sucesso: false,
      mensagem: `Faltam abates: ${prova.abatesAtual}/${classeDef.prova.quantidadeAbates} ${classeDef.prova.monstroNome}.`,
    };
  }

  const qtdItem = contarItemPorId(personagem, classeDef.prova.itemId);
  if (qtdItem < classeDef.prova.quantidadeItem) {
    return {
      sucesso: false,
      mensagem: `Faltam itens: ${qtdItem}/${classeDef.prova.quantidadeItem} ${classeDef.prova.itemNome}.`,
    };
  }

  const custoCoroas = classeDef.prova.custoCoroas ?? 0;
  if (personagem.coroas < custoCoroas) {
    return {
      sucesso: false,
      mensagem: `Faltam Coroas: ${personagem.coroas}/${custoCoroas}.`,
    };
  }

  consumirItemPorId(
    personagem,
    classeDef.prova.itemId,
    classeDef.prova.quantidadeItem
  );
  if (custoCoroas > 0) {
    personagem.coroas -= custoCoroas;
  }

  const vindoDeAprendiz =
    personagem.classe === 'aprendiz' ||
    personagem.classe === 'aprendiz-celeste';

  personagem.classe = classeDef.id;
  personagem.nivelClasse = 1;
  personagem.xpClasse = 0;
  personagem.xpClasseProximo = xpNecessariaClasse(1, personagem.classe);
  personagem.pontosHabilidadeLivres = 0;
  if (vindoDeAprendiz) {
    personagem.habilidadesAprendidas = {};
  }
  personagem.provaClasseAtiva = null;

  // Desequipa arma se não for permitida na nova classe
  const arma = personagem.equipamentos.arma;
  if (arma) {
    const defArma = buscarDefinicaoItem(arma.itemId);
    const tipo = defArma?.tipoArma;
    if (tipo && !classeDef.armasPermitidas.includes(tipo)) {
      desequiparSlot(personagem, 'arma');
    }
  }

  personagem.hp = calcularHpMaximo(personagem);
  personagem.sp = calcularSpMaximo(personagem);

  return {
    sucesso: true,
    mensagem: `Parabéns! Você se tornou ${classeDef.nome} (Classe Nv. 1)!`,
  };
}

export function aplicarPerfilSugeridoClasse(
  personagem: Personagem,
  configBot: ConfiguracaoBot
): { sucesso: boolean; mensagem: string } {
  const sugestao = CATALOGO_CLASSES[personagem.classe].perfilBotSugerido;
  if (!sugestao) {
    return {
      sucesso: false,
      mensagem: 'Aprendiz não possui perfil avançado sugerido.',
    };
  }

  configBot.ataque.modo = sugestao.modo;
  configBot.ataque.rotacaoHabilidades = [...sugestao.rotacaoHabilidades];
  configBot.ataque.reservaSpBuffs = sugestao.reservaSpBuffs;
  configBot.sobrevivencia.pocaoHpPercent = sugestao.pocaoHpPercent;
  configBot.sobrevivencia.pocaoSpPercent = sugestao.pocaoSpPercent;

  return {
    sucesso: true,
    mensagem: `Perfil sugerido de ${CATALOGO_CLASSES[personagem.classe].nome} aplicado ao bot.`,
  };
}
