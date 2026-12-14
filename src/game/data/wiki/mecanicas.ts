import {
  NIVEL_BASE_MAXIMO,
  xpNecessariaBase,
  xpNecessariaClasse,
} from '../attributes';
import { RATES_BASE } from '../rates';
import { INFO_QUALIDADE } from '../../crafting';
import {
  ROTULO_ELEMENTO,
  fraquezaElemental,
  multiplicadorDiferencaNivel,
} from '../../formulas';
import { LIMITE_RENASCIMENTOS } from '../../rebirth';
import { CUSTO_REMOCAO_RUNA, PO_RUNICO_POR_RARIDADE } from '../../runes';

export interface SecaoWiki {
  titulo: string;
  texto: string;
}

export interface PaginaMecanicaWiki {
  id: string;
  titulo: string;
  secoes: SecaoWiki[];
}

export const PAGINAS_MECANICAS_WIKI: PaginaMecanicaWiki[] = [
  {
    id: 'mec-dano-elementos',
    titulo: 'Fórmulas de Dano e Elementos',
    secoes: [
      {
        titulo: 'Dano Físico e Mágico',
        texto:
          'O dano base usa o Ataque Físico ou Ataque Mágico do personagem multiplicado pelo fator da habilidade (ou 100% no ataque básico), subtraindo a defesa do alvo e aplicando acerto crítico (1,5x de dano) e cartas raciais/elementais.',
      },
      {
        titulo: 'Vantagem Elemental (8×8)',
        texto: `Habilidades e armas elementais multiplicam o dano conforme o elemento do monstro (${Object.values(ROTULO_ELEMENTO).join(', ')}). Ex.: Fogo é fraco contra ${ROTULO_ELEMENTO[fraquezaElemental('fogo') ?? 'agua']} (150%) e Água é fraca contra ${ROTULO_ELEMENTO[fraquezaElemental('agua') ?? 'vento']}.`,
      },
      {
        titulo: 'Status Negativos',
        texto:
          'Veneno causa dano contínuo por segundo; Atordoar impede agir por 1s; Congelar imobiliza e aumenta o dano de Vento recebido; Sangramento reduz a recuperação do alvo.',
      },
    ],
  },
  {
    id: 'mec-xp-nivel',
    titulo: 'Curva de XP e Penalidade de Nível',
    secoes: [
      {
        titulo: 'Progressão até o Nível Máximo',
        texto: `O nível base vai de 1 até ${NIVEL_BASE_MAXIMO}. No nível 1 são necessários ${xpNecessariaBase(1).toLocaleString('pt-BR')} XP base; no nível 50 são ${xpNecessariaBase(50).toLocaleString('pt-BR')} XP; e no nível 90 são ${xpNecessariaBase(90).toLocaleString('pt-BR')} XP. A XP de classe acompanha o mesmo ritmo (ex.: Aprendiz Nv.1 = ${xpNecessariaClasse(1, 'aprendiz')} XP).`,
      },
      {
        titulo: 'Penalidade por Diferença de Nível',
        texto: `Monstros muito acima (+11 níveis: ${Math.round(multiplicadorDiferencaNivel(20, 5) * 100)}%) ou muito abaixo (-6 a -10: ${Math.round(multiplicadorDiferencaNivel(10, 18) * 100)}%; -11 a -20: ${Math.round(multiplicadorDiferencaNivel(10, 25) * 100)}%; -21+: ${Math.round(multiplicadorDiferencaNivel(1, 30) * 100)}%) reduzem a XP e o drop. A faixa ideal é de -5 a +10 níveis (${Math.round(multiplicadorDiferencaNivel(10, 10) * 100)}%).`,
      },
    ],
  },
  {
    id: 'mec-drop-cartas',
    titulo: 'Drop, Sorte e Pity de Cartas',
    secoes: [
      {
        titulo: 'Chance de Drop e Sorte',
        texto: `A taxa base global é ${RATES_BASE.dropMult}x. Cada ponto de Sorte (SOR) efetiva aumenta ligeiramente as chances de drop, respeitando o teto de 90% para drops comuns (drops garantidos de chefe de 100% ignoram o teto).`,
      },
      {
        titulo: 'Sistema de Pity para Cartas',
        texto:
          'Cartas comuns têm chance base entre 0,01% e 0,05% (chefes 1%). A cada abate sem carta daquele monstro, o contador de pity acumula e garante proteção contra azar prolongado.',
      },
    ],
  },
  {
    id: 'mec-refino-runas',
    titulo: 'Refino, Qualidade e Runas',
    secoes: [
      {
        titulo: 'Refino (+1 a +10)',
        texto:
          'De +1 a +4 o refino nunca falha. De +5 a +10, uma falha reduz apenas 1 nível de refino — o equipamento nunca quebra. Armas +4 ou mais ganham aura visual crescente.',
      },
      {
        titulo: 'Qualidade de Craft',
        texto: `Equipamentos forjados na Oficina recebem qualidade: ${Object.values(INFO_QUALIDADE)
          .map((q) => `${q.nome} (+${Math.round((q.mult - 1) * 100)}%)`)
          .join(', ')}. Obra-prima ainda garante +1 slot de carta e 2 slots de runa.`,
      },
      {
        titulo: 'Runas e Desmontagem',
        texto: `Desmontar equipamentos gera Pó Rúnico (Comum ${PO_RUNICO_POR_RARIDADE.comum}, Incomum ${PO_RUNICO_POR_RARIDADE.incomum}, Raro ${PO_RUNICO_POR_RARIDADE.raro}, Épico ${PO_RUNICO_POR_RARIDADE.epico}, Lendário ${PO_RUNICO_POR_RARIDADE.lendario}). Engastar é sempre seguro; remover custa ${CUSTO_REMOCAO_RUNA.menor}/${CUSTO_REMOCAO_RUNA.maior}/${CUSTO_REMOCAO_RUNA.ancestral} Coroas com 50% de risco de quebra (0% com Martelo do Artesão).`,
      },
    ],
  },
  {
    id: 'mec-dormir-renascer-vip',
    titulo: 'Modo Dormir, Renascer e VIP',
    secoes: [
      {
        titulo: 'Modo Dormir (Offline)',
        texto:
          'Ativar o Modo Dormir em um mapa de caça concede 70% da XP/h medida nos últimos 10 minutos naquele mapa (somente XP, sem Coroas ou drops), por até 4 horas (8 horas para VIP). A fila de craft continua avançando enquanto dorme.',
      },
      {
        titulo: 'Renascer e Almas Estelares',
        texto: `Ao atingir Base 99 e Classe 50 na 2ª classe, você pode Renascer (até ${LIMITE_RENASCIMENTOS} vezes): volta ao Nível 1 como Aprendiz Celeste, mantém itens e cartas, ganha Almas Estelares (+1,5% XP permanente por Alma) e marcos exclusivos por renascimento.`,
      },
      {
        titulo: 'Benefícios VIP',
        texto:
          'VIP concede +30% XP base e de classe, +20% drop, Modo Dormir de até 8 horas, armazém remoto, fila de craft ampliada (5 slots), taxa reduzida no mercado (3%) e slot extra de atributos.',
      },
    ],
  },
];
