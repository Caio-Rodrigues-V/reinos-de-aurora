import { adicionarItemMochila } from './inventory';
import type { Personagem } from './types';

export type TrilhaMissao = 'com-historia' | 'direto-ao-ponto';

export interface DefinicaoMissao {
  id: string;
  trilha: TrilhaMissao;
  titulo: string;
  narrativa?: string;
  objetivoTexto: string;
  verificarConcluida: (
    personagem: Personagem,
    diarioAbates: Record<string, number>
  ) => boolean;
  recompensaCoroas: number;
  recompensaItemId?: string;
  recompensaItemQtd?: number;
}

function somaTotalAbates(diarioAbates: Record<string, number>): number {
  return Object.values(diarioAbates).reduce((acc, v) => acc + v, 0);
}

export const CATALOGO_MISSOES: DefinicaoMissao[] = [
  // Trilha: Com história
  {
    id: 'hist-1',
    trilha: 'com-historia',
    titulo: 'Capítulo 1: Os Primeiros Passos',
    narrativa:
      'Os portões de Aurora se abrem ao amanhecer. Os anciãos pedem que você prove sua coragem nos campos próximos.',
    objetivoTexto: 'Derrote 5 monstros no total.',
    verificarConcluida: (_p, diario) => somaTotalAbates(diario) >= 5,
    recompensaCoroas: 80,
    recompensaItemId: 'pocao-hp-menor',
    recompensaItemQtd: 5,
  },
  {
    id: 'hist-2',
    trilha: 'com-historia',
    titulo: 'Capítulo 2: A Primeira Lâmina',
    narrativa:
      'Com os primeiros troféus na mochila, o ferreiro da cidade oferece ajuda para equipar sua jornada.',
    objetivoTexto: 'Alcance o Nível Base 5.',
    verificarConcluida: (p) => p.nivelBase >= 5,
    recompensaCoroas: 150,
    recompensaItemId: 'espada-viajante',
    recompensaItemQtd: 1,
  },
  {
    id: 'hist-3',
    trilha: 'com-historia',
    titulo: 'Capítulo 3: O Chamado da Vocação',
    narrativa:
      'Sua técnica já chama atenção. Hora de escolher uma das seis ordens clássicas de Aurora.',
    objetivoTexto: 'Conclua a evolução para a 1ª classe.',
    verificarConcluida: (p) =>
      p.classe !== 'aprendiz' && p.classe !== 'aprendiz-celeste',
    recompensaCoroas: 400,
    recompensaItemId: 'minerio-forja',
    recompensaItemQtd: 3,
  },
  {
    id: 'hist-4',
    trilha: 'com-historia',
    titulo: 'Capítulo 4: Rumores da Névoa',
    narrativa:
      'Batedores relatam criaturas mais fortes além do bosque. Prepare seu equipamento para o desafio.',
    objetivoTexto: 'Alcance o Nível Base 20.',
    verificarConcluida: (p) => p.nivelBase >= 20,
    recompensaCoroas: 900,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 2,
  },

  // Trilha: Direto ao ponto
  {
    id: 'dir-1',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 1: Aquecimento',
    objetivoTexto: 'Alcance Nível Base 5.',
    verificarConcluida: (p) => p.nivelBase >= 5,
    recompensaCoroas: 120,
    recompensaItemId: 'pocao-hp-menor',
    recompensaItemQtd: 8,
  },
  {
    id: 'dir-2',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 2: Equipamento Inicial (Nv. 12)',
    objetivoTexto: 'Alcance Nível Base 12.',
    verificarConcluida: (p) => p.nivelBase >= 12,
    recompensaCoroas: 300,
    recompensaItemId: 'tunica-simples',
    recompensaItemQtd: 1,
  },
  {
    id: 'dir-3',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 3: Troca de Classe',
    objetivoTexto: 'Evolua para qualquer 1ª classe.',
    verificarConcluida: (p) =>
      p.classe !== 'aprendiz' && p.classe !== 'aprendiz-celeste',
    recompensaCoroas: 500,
    recompensaItemId: 'minerio-forja',
    recompensaItemQtd: 4,
  },
  {
    id: 'dir-4',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 4: Veterano',
    objetivoTexto: 'Alcance Nível Base 30.',
    verificarConcluida: (p) => p.nivelBase >= 30,
    recompensaCoroas: 1200,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 3,
  },
];

export function resgatarRecompensaMissao(
  personagem: Personagem,
  diarioAbates: Record<string, number>,
  missoesConcluidas: string[],
  missaoId: string
): { sucesso: boolean; mensagem: string } {
  if (missoesConcluidas.includes(missaoId)) {
    return { sucesso: false, mensagem: 'Missão já resgatada.' };
  }

  const missao = CATALOGO_MISSOES.find((m) => m.id === missaoId);
  if (!missao) {
    return { sucesso: false, mensagem: 'Missão inválida.' };
  }

  if (!missao.verificarConcluida(personagem, diarioAbates)) {
    return { sucesso: false, mensagem: 'Objetivo ainda não concluído.' };
  }

  if (missao.recompensaItemId && missao.recompensaItemQtd) {
    const add = adicionarItemMochila(
      personagem,
      missao.recompensaItemId,
      missao.recompensaItemQtd
    );
    if (!add.sucesso) {
      return add;
    }
  }

  personagem.coroas += missao.recompensaCoroas;
  missoesConcluidas.push(missao.id);
  return {
    sucesso: true,
    mensagem: `Recompensa de "${missao.titulo}" resgatada (+${missao.recompensaCoroas} Coroas)!`,
  };
}
