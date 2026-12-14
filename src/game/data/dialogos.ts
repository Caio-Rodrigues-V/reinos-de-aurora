import { CATALOGO_MISSOES } from '../missions';
import type { Personagem } from '../types';
import type { NpcCidadeId } from './cidade';

export interface DialogoCapitulo {
  missaoId: string;
  npcInicioId: NpcCidadeId;
  npcEntregaId: NpcCidadeId;
  falas: string[];
  mapaAlvoId: string;
}

export interface EtapaMissaoMentor {
  id: string;
  titulo: string;
  objetivoTexto: string;
  mapaAlvoId: string;
  falas: string[];
  verificar: (p: Personagem, diario: Record<string, number>) => boolean;
}

export interface MissaoMentorFamilia {
  familia: 'espadachim' | 'arcanista' | 'batedor' | 'trapaceiro' | 'clerigo' | 'mercador';
  npcId: NpcCidadeId;
  armaVisualRecompensaId: string;
  etapas: EtapaMissaoMentor[];
}

export const DIALOGOS_HISTORIA: DialogoCapitulo[] = [
  {
    missaoId: 'hist-1',
    npcInicioId: 'classes',
    npcEntregaId: 'classes',
    falas: [
      'Saudações, viajante! Os campos ao redor de Aurora despertaram com criaturas inquietas.',
      'Derrote 5 monstros para provar que está pronto para explorar o reino.',
    ],
    mapaAlvoId: 'campos-de-aurora',
  },
  {
    missaoId: 'hist-2',
    npcInicioId: 'loja',
    npcEntregaId: 'loja',
    falas: [
      'Atingir o nível 5 abre novas oportunidades na cidade e nos campos.',
      'Treine um pouco mais e volte quando alcançar o Nível Base 5!',
    ],
    mapaAlvoId: 'campos-de-aurora',
  },
  {
    missaoId: 'hist-3',
    npcInicioId: 'classes',
    npcEntregaId: 'classes',
    falas: [
      'Seu caminho como Aprendiz está quase completo.',
      'Chegue ao Nível de Classe 10 e realize a Prova de 1ª Classe com um dos mentores!',
    ],
    mapaAlvoId: 'campos-de-aurora',
  },
  {
    missaoId: 'hist-4',
    npcInicioId: 'ferreiro',
    npcEntregaId: 'ferreiro',
    falas: [
      'Equipamento bom precisa de refino constante!',
      'Refine qualquer item para +1 ou superior e explore o Bosque Nebuloso.',
    ],
    mapaAlvoId: 'bosque-nebuloso',
  },
  {
    missaoId: 'hist-5',
    npcInicioId: 'selos',
    npcEntregaId: 'selos',
    falas: [
      'O chefe do Bosque Nebuloso está assustando os caçadores locais.',
      'Derrote o Rei Lobo no Bosque Nebuloso e volte para receber sua recompensa.',
    ],
    mapaAlvoId: 'bosque-nebuloso',
  },
  {
    missaoId: 'hist-6',
    npcInicioId: 'selos',
    npcEntregaId: 'selos',
    falas: [
      'O Desfiladeiro da Bruma guarda monstros mais resistentes e minérios valiosos.',
      'Alcance o Nível Base 30 para liberar a passagem.',
    ],
    mapaAlvoId: 'desfiladeiro-da-bruma',
  },
  {
    missaoId: 'hist-7',
    npcInicioId: 'classes',
    npcEntregaId: 'classes',
    falas: [
      'Chegou a hora de escolher sua especialização definitiva.',
      'Alcance Classe 40 e conclua a Prova de 2ª Classe!',
    ],
    mapaAlvoId: 'desfiladeiro-da-bruma',
  },
  {
    missaoId: 'hist-8',
    npcInicioId: 'masmorras',
    npcEntregaId: 'masmorras',
    falas: [
      'As águas do Pântano de Cinza escondem uma criatura colossal.',
      'Derrote o chefe do Pântano de Cinza e retorne em segurança.',
    ],
    mapaAlvoId: 'pantano-de-cinza',
  },
  {
    missaoId: 'hist-9',
    npcInicioId: 'torre',
    npcEntregaId: 'torre',
    falas: [
      'Seu nome já ecoa pela praça de Aurora.',
      'Alcance o Nível Base 60 para enfrentar os perigos profundos.',
    ],
    mapaAlvoId: 'cidadela-de-vidro',
  },
  {
    missaoId: 'hist-10',
    npcInicioId: 'ferreiro',
    npcEntregaId: 'ferreiro',
    falas: [
      'A Forja Vulcânica guarda o calor ancestral das grandes lâminas.',
      'Derrote o Senhor da Forja e traga sua fama até mim!',
    ],
    mapaAlvoId: 'forja-vulcanica',
  },
  {
    missaoId: 'hist-11',
    npcInicioId: 'torre',
    npcEntregaId: 'torre',
    falas: [
      'O Pico Estelar é o último degrau antes da transcendência.',
      'Alcance o Nível Base 90.',
    ],
    mapaAlvoId: 'pico-estelar',
  },
  {
    missaoId: 'hist-12',
    npcInicioId: 'classes',
    npcEntregaId: 'classes',
    falas: [
      'Derrote o Dragão Estelar no Pico Estelar e renasça como Aprendiz Celeste!',
      'Todo o reino celebrará sua lenda.',
    ],
    mapaAlvoId: 'pico-estelar',
  },
];

export const MISSOES_MENTOR_CLASSE: MissaoMentorFamilia[] = [
  {
    familia: 'espadachim',
    npcId: 'mentor-espadachim',
    armaVisualRecompensaId: 'espada-guardiao',
    etapas: [
      {
        id: 'mentor-esp-1',
        titulo: 'Treino de Vanguarda I',
        objetivoTexto: 'Derrote 10 Gelinhos nos Campos de Aurora.',
        mapaAlvoId: 'campos-de-aurora',
        falas: [
          'Um verdadeiro Espadachim testa sua postura contra inimigos básicos primeiro.',
          'Volte após derrotar 10 Gelinhos.',
        ],
        verificar: (_p, d) => (d.gelinho ?? 0) >= 10,
      },
      {
        id: 'mentor-esp-2',
        titulo: 'Treino de Vanguarda II',
        objetivoTexto: 'Derrote 10 Besouro-Lixa.',
        mapaAlvoId: 'campos-de-aurora',
        falas: [
          'Agora enfrente a carapaça dura dos Besouro-Lixa.',
          'Mostre que sua lâmina não hesita!',
        ],
        verificar: (_p, d) => (d['besouro-lixa'] ?? 0) >= 10,
      },
      {
        id: 'mentor-esp-3',
        titulo: 'Juramento do Aço',
        objetivoTexto: 'Alcance Nível Base 10 para receber a bênção.',
        mapaAlvoId: 'campos-de-aurora',
        falas: [
          'Excelente! Alcance o Nível Base 10 e estará pronto para a 2ª classe.',
        ],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
  {
    familia: 'arcanista',
    npcId: 'mentor-arcanista',
    armaVisualRecompensaId: 'cajado-aurora',
    etapas: [
      {
        id: 'mentor-arc-1',
        titulo: 'Sintonia Arcana I',
        objetivoTexto: 'Derrote 10 Cogumíni.',
        mapaAlvoId: 'campos-de-aurora',
        falas: [
          'Os Cogumíni carregam esporos ricos em mana.',
          'Derrote 10 Cogumíni para sentir o fluxo arcano.',
        ],
        verificar: (_p, d) => (d.cogumini ?? 0) >= 10,
      },
      {
        id: 'mentor-arc-2',
        titulo: 'Sintonia Arcana II',
        objetivoTexto: 'Colete 3 Esporos Doces na mochila.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Traga 3 Esporos Doces para prepararmos seu foco mágico.'],
        verificar: (p) =>
          p.mochila.some((i) => i.itemId === 'esporo-doce' && i.quantidade >= 3),
      },
      {
        id: 'mentor-arc-3',
        titulo: 'Círculo de Aurora',
        objetivoTexto: 'Alcance Nível Base 10.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Seu domínio está crescendo. Alcance o Nível Base 10!'],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
  {
    familia: 'batedor',
    npcId: 'mentor-batedor',
    armaVisualRecompensaId: 'arco-caca',
    etapas: [
      {
        id: 'mentor-bat-1',
        titulo: 'Olho de Falcão I',
        objetivoTexto: 'Derrote 8 Lobos Cinza no Bosque Nebuloso.',
        mapaAlvoId: 'bosque-nebuloso',
        falas: ['No Bosque Nebuloso, só sobrevive quem atira primeiro.'],
        verificar: (_p, d) => (d['lobo-cinza'] ?? 0) >= 8,
      },
      {
        id: 'mentor-bat-2',
        titulo: 'Olho de Falcão II',
        objetivoTexto: 'Derrote 10 Gelinhos.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Treine sua cadência de disparo em alvos móveis.'],
        verificar: (_p, d) => (d.gelinho ?? 0) >= 10,
      },
      {
        id: 'mentor-bat-3',
        titulo: 'Passo Silencioso',
        objetivoTexto: 'Alcance Nível Base 10.',
        mapaAlvoId: 'bosque-nebuloso',
        falas: ['Quando atingir o Nível Base 10, a aljava da 2ª classe será sua.'],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
  {
    familia: 'trapaceiro',
    npcId: 'mentor-trapaceiro',
    armaVisualRecompensaId: 'adaga-sombra',
    etapas: [
      {
        id: 'mentor-tra-1',
        titulo: 'Lâmina Oculta I',
        objetivoTexto: 'Derrote 8 Vespas-Fagulha.',
        mapaAlvoId: 'bosque-nebuloso',
        falas: ['Ataque rápido e saia antes da ferroada.'],
        verificar: (_p, d) => (d['vespa-fagulha'] ?? 0) >= 8,
      },
      {
        id: 'mentor-tra-2',
        titulo: 'Lâmina Oculta II',
        objetivoTexto: 'Derrote 10 Cogumíni.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Treine golpes críticos nos Cogumíni.'],
        verificar: (_p, d) => (d.cogumini ?? 0) >= 10,
      },
      {
        id: 'mentor-tra-3',
        titulo: 'Manto da Noite',
        objetivoTexto: 'Alcance Nível Base 10.',
        mapaAlvoId: 'bosque-nebuloso',
        falas: ['Alcance o Nível Base 10 e prove seu valor nas sombras.'],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
  {
    familia: 'clerigo',
    npcId: 'mentor-clerigo',
    armaVisualRecompensaId: 'maca-sagrada',
    etapas: [
      {
        id: 'mentor-cle-1',
        titulo: 'Voto da Aurora I',
        objetivoTexto: 'Derrote 12 Gelinhos.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Purifique os campos derrotando 12 Gelinhos.'],
        verificar: (_p, d) => (d.gelinho ?? 0) >= 12,
      },
      {
        id: 'mentor-cle-2',
        titulo: 'Voto da Aurora II',
        objetivoTexto: 'Tenha pelo menos 200 Coroas.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Um clérigo precisa manter reservas para ajudar o templo.'],
        verificar: (p) => p.coroas >= 200,
      },
      {
        id: 'mentor-cle-3',
        titulo: 'Luz Inabalável',
        objetivoTexto: 'Alcance Nível Base 10.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Alcance o Nível Base 10 para receber a maça abençoada.'],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
  {
    familia: 'mercador',
    npcId: 'mentor-mercador',
    armaVisualRecompensaId: 'machado-forja',
    etapas: [
      {
        id: 'mentor-mer-1',
        titulo: 'Rota Comercial I',
        objetivoTexto: 'Derrote 10 Cogumíni.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Todo grande mercador conhece o valor dos drops do campo.'],
        verificar: (_p, d) => (d.cogumini ?? 0) >= 10,
      },
      {
        id: 'mentor-mer-2',
        titulo: 'Rota Comercial II',
        objetivoTexto: 'Acumule 500 Coroas.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Mostre visão de negócios acumulando 500 Coroas!'],
        verificar: (p) => p.coroas >= 500,
      },
      {
        id: 'mentor-mer-3',
        titulo: 'Selo da Guilda Mercante',
        objetivoTexto: 'Alcance Nível Base 10.',
        mapaAlvoId: 'campos-de-aurora',
        falas: ['Alcance o Nível Base 10 para fechar nosso contrato.'],
        verificar: (p) => p.nivelBase >= 10,
      },
    ],
  },
];

export function marcadorNpcCidade(
  npcId: NpcCidadeId,
  personagem: Personagem,
  missoesConcluidas: string[],
  diarioAbates: Record<string, number>,
  chefesDerrotados?: Record<string, number>
): '!' | '?' | null {
  for (let i = 0; i < DIALOGOS_HISTORIA.length; i += 1) {
    const dlg = DIALOGOS_HISTORIA[i];
    if (missoesConcluidas.includes(dlg.missaoId)) continue;
    const prevConcluida =
      i === 0 || missoesConcluidas.includes(DIALOGOS_HISTORIA[i - 1].missaoId);
    if (!prevConcluida) continue;
    const def = CATALOGO_MISSOES.find((m) => m.id === dlg.missaoId);
    if (!def) continue;
    const pronta = def.verificarConcluida(personagem, diarioAbates, chefesDerrotados);
    if (pronta && dlg.npcEntregaId === npcId) return '?';
    if (!pronta && dlg.npcInicioId === npcId) return '!';
    break;
  }

  const mentor = MISSOES_MENTOR_CLASSE.find((m) => m.npcId === npcId);
  if (mentor) {
    const prox = mentor.etapas.find((e) => !missoesConcluidas.includes(e.id));
    if (prox) {
      return prox.verificar(personagem, diarioAbates) ? '?' : '!';
    }
  }

  return null;
}
