import { SEGUNDAS_CLASSES, TRANSCENDIDAS_POR_SEGUNDA } from './data/classes';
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
    diarioAbates: Record<string, number>,
    chefesDerrotados?: Record<string, number>
  ) => boolean;
  recompensaCoroas: number;
  recompensaItemId?: string;
  recompensaItemQtd?: number;
  recompensaTitulo?: string;
}

const CLASSES_2A_OU_ACIMA = new Set<string>([
  ...SEGUNDAS_CLASSES,
  ...Object.values(TRANSCENDIDAS_POR_SEGUNDA),
]);

function ehSegundaClasseOuAcima(p: Personagem): boolean {
  return CLASSES_2A_OU_ACIMA.has(p.classe);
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
  {
    id: 'hist-5',
    trilha: 'com-historia',
    titulo: 'Capítulo 5: O Ancião da Névoa',
    narrativa:
      'A névoa espessa do bosque guarda seu guardião antigo. Derrote-o para abrir caminho ao desfiladeiro.',
    objetivoTexto: 'Derrote o chefe do Bosque Nebuloso.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['bosque-nebuloso'] ?? 0) >= 1,
    recompensaCoroas: 1500,
  },
  {
    id: 'hist-6',
    trilha: 'com-historia',
    titulo: 'Capítulo 6: Ecos do Desfiladeiro',
    narrativa:
      'Os ventos cortantes exigem equipamento temperado. Fortaleça suas armas antes de descer aos vales.',
    objetivoTexto: 'Alcance o Nível Base 30.',
    verificarConcluida: (p) => p.nivelBase >= 30,
    recompensaCoroas: 2500,
    recompensaItemId: 'minerio-forja',
    recompensaItemQtd: 5,
  },
  {
    id: 'hist-7',
    trilha: 'com-historia',
    titulo: 'Capítulo 7: Maestria da Ordem',
    narrativa:
      'Sua classe inicial já não comporta tudo o que aprendeu. Assuma sua especialização de 2ª classe.',
    objetivoTexto: 'Conclua a evolução para qualquer 2ª classe.',
    verificarConcluida: (p) => ehSegundaClasseOuAcima(p),
    recompensaCoroas: 5000,
  },
  {
    id: 'hist-8',
    trilha: 'com-historia',
    titulo: 'Capítulo 8: Soberano do Brejo',
    narrativa:
      'Nas águas turvas do Pântano de Cinza, uma criatura colossal comanda as brumas.',
    objetivoTexto: 'Derrote o chefe do Pântano de Cinza.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['pantano-de-cinza'] ?? 0) >= 1,
    recompensaCoroas: 8000,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 3,
  },
  {
    id: 'hist-9',
    trilha: 'com-historia',
    titulo: 'Capítulo 9: Marcha de Ferro',
    narrativa:
      'Apenas veteranos sobrevivem às fortalezas de vidro e às forjas profundas.',
    objetivoTexto: 'Alcance o Nível Base 60.',
    verificarConcluida: (p) => p.nivelBase >= 60,
    recompensaCoroas: 12000,
  },
  {
    id: 'hist-10',
    trilha: 'com-historia',
    titulo: 'Capítulo 10: Coração da Forja',
    narrativa:
      'O Senhor da Forja alimenta as brasas eternas do vulcão. Silencie o martelo dele.',
    objetivoTexto: 'Derrote o chefe da Forja Vulcânica.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['forja-vulcanica'] ?? 0) >= 1,
    recompensaCoroas: 20000,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 5,
  },
  {
    id: 'hist-11',
    trilha: 'com-historia',
    titulo: 'Capítulo 11: À Beira do Pico',
    narrativa:
      'Falta pouco para tocar as estrelas. Prepare sua alma para o último degrau.',
    objetivoTexto: 'Alcance o Nível Base 90.',
    verificarConcluida: (p) => p.nivelBase >= 90,
    recompensaCoroas: 30000,
  },
  {
    id: 'hist-12',
    trilha: 'com-historia',
    titulo: 'Capítulo 12: Despertar Estelar',
    narrativa:
      'Ao atingir o ápice, a roda dos Reinos gira novamente — desta vez com luz própria.',
    objetivoTexto: 'Renasça pela primeira vez.',
    verificarConcluida: (p) => p.renascimentos >= 1,
    recompensaCoroas: 50000,
    recompensaTitulo: 'Estelar',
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
  {
    id: 'dir-5',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 5: Chefe do Bosque',
    objetivoTexto: 'Derrote o chefe do Bosque Nebuloso.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['bosque-nebuloso'] ?? 0) >= 1,
    recompensaCoroas: 1500,
  },
  {
    id: 'dir-6',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 6: Nível Base 30',
    objetivoTexto: 'Alcance o Nível Base 30.',
    verificarConcluida: (p) => p.nivelBase >= 30,
    recompensaCoroas: 2500,
    recompensaItemId: 'minerio-forja',
    recompensaItemQtd: 5,
  },
  {
    id: 'dir-7',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 7: 2ª Classe',
    objetivoTexto: 'Evolua para qualquer 2ª classe.',
    verificarConcluida: (p) => ehSegundaClasseOuAcima(p),
    recompensaCoroas: 5000,
  },
  {
    id: 'dir-8',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 8: Chefe do Pântano',
    objetivoTexto: 'Derrote o chefe do Pântano de Cinza.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['pantano-de-cinza'] ?? 0) >= 1,
    recompensaCoroas: 8000,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 3,
  },
  {
    id: 'dir-9',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 9: Nível Base 60',
    objetivoTexto: 'Alcance o Nível Base 60.',
    verificarConcluida: (p) => p.nivelBase >= 60,
    recompensaCoroas: 12000,
  },
  {
    id: 'dir-10',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 10: Chefe da Forja',
    objetivoTexto: 'Derrote o chefe da Forja Vulcânica.',
    verificarConcluida: (_p, _d, chefes = {}) =>
      (chefes['forja-vulcanica'] ?? 0) >= 1,
    recompensaCoroas: 20000,
    recompensaItemId: 'minerio-brilhante',
    recompensaItemQtd: 5,
  },
  {
    id: 'dir-11',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 11: Nível Base 90',
    objetivoTexto: 'Alcance o Nível Base 90.',
    verificarConcluida: (p) => p.nivelBase >= 90,
    recompensaCoroas: 30000,
  },
  {
    id: 'dir-12',
    trilha: 'direto-ao-ponto',
    titulo: 'Marco 12: Renascer',
    objetivoTexto: 'Renasça pela primeira vez.',
    verificarConcluida: (p) => p.renascimentos >= 1,
    recompensaCoroas: 50000,
    recompensaTitulo: 'Estelar',
  },
];

export function resgatarRecompensaMissao(
  personagem: Personagem,
  diarioAbates: Record<string, number>,
  missoesConcluidas: string[],
  missaoId: string,
  chefesDerrotados: Record<string, number> = {}
): { sucesso: boolean; mensagem: string } {
  if (missoesConcluidas.includes(missaoId)) {
    return { sucesso: false, mensagem: 'Missão já resgatada.' };
  }

  const missao = CATALOGO_MISSOES.find((m) => m.id === missaoId);
  if (!missao) {
    return { sucesso: false, mensagem: 'Missão inválida.' };
  }

  if (!missao.verificarConcluida(personagem, diarioAbates, chefesDerrotados)) {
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
  if (missao.recompensaTitulo) {
    personagem.titulo = missao.recompensaTitulo;
  }
  missoesConcluidas.push(missao.id);
  return {
    sucesso: true,
    mensagem: `Recompensa de "${missao.titulo}" resgatada (+${missao.recompensaCoroas} Coroas${
      missao.recompensaTitulo ? `, título "${missao.recompensaTitulo}"` : ''
    })!`,
  };
}
