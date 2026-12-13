import type { ClasseId } from './types';

export interface MembroGrupo {
  id: string;
  nick: string;
  classe: ClasseId;
  nivel: number;
  hp: number;
  hpMax: number;
  sp: number;
  spMax: number;
  mapaId: string;
  x: number;
  y: number;
  ehLider: boolean;
}

export interface GrupoAtivo {
  id: string;
  liderNick: string;
  dividirCoroas: boolean;
  membros: MembroGrupo[];
}

export const MAX_MEMBROS_GRUPO_ATIVO = 6;

export function criarGrupoLocal(
  liderNick: string,
  classe: ClasseId,
  nivel: number,
  hp: number,
  hpMax: number,
  sp: number,
  spMax: number,
  mapaId: string,
  x: number,
  y: number
): GrupoAtivo {
  return {
    id: `grp-${Date.now()}`,
    liderNick,
    dividirCoroas: true,
    membros: [
      {
        id: 'self',
        nick: liderNick,
        classe,
        nivel,
        hp,
        hpMax,
        sp,
        spMax,
        mapaId,
        x,
        y,
        ehLider: true,
      },
    ],
  };
}

export function adicionarMembroGrupo(
  grupo: GrupoAtivo,
  membro: Omit<MembroGrupo, 'ehLider'>
): { sucesso: boolean; mensagem: string } {
  if (grupo.membros.length >= MAX_MEMBROS_GRUPO_ATIVO) {
    return { sucesso: false, mensagem: 'Grupo cheio (máx. 6 membros).' };
  }
  if (
    grupo.membros.some(
      (m) => m.nick.toLowerCase() === membro.nick.toLowerCase()
    )
  ) {
    return { sucesso: false, mensagem: `${membro.nick} já está no grupo.` };
  }
  grupo.membros.push({ ...membro, ehLider: false });
  return { sucesso: true, mensagem: `${membro.nick} entrou no grupo.` };
}

export function expulsarMembroGrupo(
  grupo: GrupoAtivo,
  liderNick: string,
  alvoNick: string
): { sucesso: boolean; mensagem: string } {
  if (grupo.liderNick !== liderNick) {
    return { sucesso: false, mensagem: 'Apenas o líder pode expulsar.' };
  }
  if (alvoNick === liderNick) {
    return { sucesso: false, mensagem: 'Você não pode expulsar a si mesmo.' };
  }
  const idx = grupo.membros.findIndex((m) => m.nick === alvoNick);
  if (idx < 0) {
    return { sucesso: false, mensagem: 'Membro não encontrado.' };
  }
  grupo.membros.splice(idx, 1);
  return { sucesso: true, mensagem: `${alvoNick} foi removido do grupo.` };
}

export function passarLiderancaGrupo(
  grupo: GrupoAtivo,
  liderAtual: string,
  novoLiderNick: string
): { sucesso: boolean; mensagem: string } {
  if (grupo.liderNick !== liderAtual) {
    return { sucesso: false, mensagem: 'Apenas o líder pode passar a liderança.' };
  }
  const alvo = grupo.membros.find((m) => m.nick === novoLiderNick);
  if (!alvo) {
    return { sucesso: false, mensagem: 'Membro não encontrado.' };
  }
  grupo.liderNick = novoLiderNick;
  for (const m of grupo.membros) {
    m.ehLider = m.nick === novoLiderNick;
  }
  return { sucesso: true, mensagem: `${novoLiderNick} agora é o líder.` };
}

export function bonusXpGrupoPercent(membrosMesmoMapa: number): number {
  return Math.min(50, Math.max(0, membrosMesmoMapa - 1) * 10);
}

export function podeCurarAliado(classe: ClasseId): boolean {
  return (
    classe === 'clerigo' ||
    classe === 'sacerdote' ||
    classe === 'monge' ||
    String(classe).includes('sacerdote') ||
    String(classe).includes('serafim') ||
    String(classe).includes('punho')
  );
}
