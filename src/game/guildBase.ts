import type { Personagem } from './types';

export type CargoGuilda = 'lider' | 'oficial' | 'membro' | 'recruta';

export type ConstrucaoGuildaId = 'altar' | 'forja' | 'estabulo' | 'trofeus';

export interface EmblemaGuilda {
  forma: 'escudo' | 'estrela' | 'coroa' | 'espada';
  cor: string;
  icone: string;
}

export interface EstadoBaseGuilda {
  nivel: number; // 1..10
  xp: number;
  xpProximo: number;
  coroasCofre: number;
  construcoes: Record<ConstrucaoGuildaId, number>; // 0..5
  logCofre: string[];
  emblema: EmblemaGuilda;
  meuCargo: CargoGuilda;
}

export const PERMISSOES_CARGO: Record<
  CargoGuilda,
  { convidar: boolean; expulsar: boolean; cofreSacar: boolean; construir: boolean }
> = {
  lider: { convidar: true, expulsar: true, cofreSacar: true, construir: true },
  oficial: { convidar: true, expulsar: true, cofreSacar: true, construir: true },
  membro: { convidar: false, expulsar: false, cofreSacar: false, construir: false },
  recruta: { convidar: false, expulsar: false, cofreSacar: false, construir: false },
};

export const CONSTRUCOES_GUILDA: Record<
  ConstrucaoGuildaId,
  { nome: string; efeito: string; custoBaseCoroas: number }
> = {
  altar: { nome: 'Altar da Guilda', efeito: '+2% XP por nível', custoBaseCoroas: 2000 },
  forja: { nome: 'Forja da Guilda', efeito: '-4% custo de refino por nível', custoBaseCoroas: 2500 },
  estabulo: { nome: 'Estábulo', efeito: '+5% bônus de mascote por nível', custoBaseCoroas: 2000 },
  trofeus: { nome: 'Sala de Troféus', efeito: 'Exibe conquistas da guilda', custoBaseCoroas: 1500 },
};

export function criarEstadoBaseGuildaPadrao(): EstadoBaseGuilda {
  return {
    nivel: 1,
    xp: 0,
    xpProximo: 1000,
    coroasCofre: 0,
    construcoes: { altar: 0, forja: 0, estabulo: 0, trofeus: 0 },
    logCofre: [],
    emblema: { forma: 'escudo', cor: '#ffd75e', icone: '★' },
    meuCargo: 'lider',
  };
}

export function contribuirXpGuilda(
  base: EstadoBaseGuilda,
  xpGanhoJogador: number
): void {
  const ganho = Math.max(0, Math.floor(xpGanhoJogador * 0.01));
  if (ganho <= 0 || base.nivel >= 10) return;
  base.xp += ganho;
  while (base.nivel < 10 && base.xp >= base.xpProximo) {
    base.xp -= base.xpProximo;
    base.nivel += 1;
    base.xpProximo = Math.floor(base.xpProximo * 1.6);
  }
}

export function doarCoroasCofreGuilda(
  personagem: Personagem,
  base: EstadoBaseGuilda,
  quantia: number
): { sucesso: boolean; mensagem: string } {
  const val = Math.floor(quantia);
  if (val <= 0 || personagem.coroas < val) {
    return { sucesso: false, mensagem: 'Coroas insuficientes para doar.' };
  }
  personagem.coroas -= val;
  base.coroasCofre += val;
  base.logCofre = [
    `${personagem.nome} doou ${val.toLocaleString('pt-BR')} Coroas.`,
    ...base.logCofre.slice(0, 19),
  ];
  contribuirXpGuilda(base, val * 100);
  return {
    sucesso: true,
    mensagem: `Doou ${val.toLocaleString('pt-BR')} Coroas para o Cofre!`,
  };
}

export function construirOuMelhorarBase(
  base: EstadoBaseGuilda,
  id: ConstrucaoGuildaId
): { sucesso: boolean; mensagem: string } {
  if (!PERMISSOES_CARGO[base.meuCargo].construir) {
    return { sucesso: false, mensagem: 'Apenas Líder e Oficiais podem construir.' };
  }
  const nivelAtual = base.construcoes[id] ?? 0;
  if (nivelAtual >= 5) {
    return { sucesso: false, mensagem: 'Construção já está no nível máximo (5).' };
  }
  const def = CONSTRUCOES_GUILDA[id];
  const custo = def.custoBaseCoroas * (nivelAtual + 1);
  if (base.coroasCofre < custo) {
    return {
      sucesso: false,
      mensagem: `Cofre precisa de ${custo.toLocaleString('pt-BR')} Coroas.`,
    };
  }
  base.coroasCofre -= custo;
  base.construcoes[id] = nivelAtual + 1;
  base.logCofre = [
    `${def.nome} evoluído para Nv. ${nivelAtual + 1} (-${custo.toLocaleString('pt-BR')} Coroas).`,
    ...base.logCofre.slice(0, 19),
  ];
  return {
    sucesso: true,
    mensagem: `${def.nome} evoluído para Nv. ${nivelAtual + 1}!`,
  };
}

export function bonusConstrucoesGuilda(base?: EstadoBaseGuilda): {
  xpPercent: number;
  descontoRefinoPercent: number;
  bonusMascotePercent: number;
} {
  if (!base) return { xpPercent: 0, descontoRefinoPercent: 0, bonusMascotePercent: 0 };
  return {
    xpPercent: (base.construcoes.altar ?? 0) * 2,
    descontoRefinoPercent: (base.construcoes.forja ?? 0) * 4,
    bonusMascotePercent: (base.construcoes.estabulo ?? 0) * 5,
  };
}
