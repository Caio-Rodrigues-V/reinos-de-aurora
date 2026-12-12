import { clonarDadosBot, type ConfiguracaoBotDados } from './bot';
import { aumentarAtributo, resetarAtributos } from './character';
import {
  DURACAO_TICK_MS,
  definirBotLigado,
  processarTickCombate,
  selecionarMapa,
} from './combat';
import type { SlotEquipamento } from './data/items';
import {
  comprarItemLoja,
  desequiparSlot,
  equiparItem,
  refinarItem,
  usarConsumivel,
  venderItemMochila,
  venderTodosMateriais,
} from './inventory';
import { executarRenascer } from './rebirth';
import {
  acionarModoDormir,
  finalizarModoDormirSeAtivo,
  type ResumoModoDormir,
  type SaveJogo,
} from './save';
import {
  aplicarRascunhoHabilidades,
  concluirProvaClasse,
  iniciarProvaClasse,
} from './skills';
import type { AtributoId, ClasseId } from './types';

export type AcaoJogo =
  | { tipo: 'sincronizar' }
  | { tipo: 'trocar_mapa'; mapaId: string }
  | { tipo: 'alternar_caca'; ligar?: boolean }
  | { tipo: 'distribuir_atributo'; atributo: AtributoId }
  | { tipo: 'resetar_atributos' }
  | { tipo: 'equipar'; uid: number }
  | { tipo: 'desequipar'; slot: SlotEquipamento }
  | { tipo: 'usar_consumivel'; uid: number }
  | { tipo: 'comprar'; itemId: string; quantidade: number }
  | { tipo: 'vender'; uid: number; quantidade: number }
  | { tipo: 'vender_materiais' }
  | { tipo: 'refinar'; uid: number }
  | {
      tipo: 'aplicar_habilidades';
      niveis: Record<string, number>;
      pontosRestantes: number;
    }
  | { tipo: 'iniciar_prova'; classeAlvoId: ClasseId }
  | { tipo: 'concluir_prova' }
  | { tipo: 'renascer' }
  | { tipo: 'dormir' }
  | { tipo: 'acordar' }
  | { tipo: 'atualizar_bot'; dados: ConfiguracaoBotDados };

export interface RespostaAcaoServidor {
  sucesso: boolean;
  mensagem: string;
  save: SaveJogo;
  resumoDormir?: ResumoModoDormir | null;
}

const MAX_TICKS_CATCHUP = 14400; // até 1 hora por sincronização

export function simularProgressoAte(save: SaveJogo, agoraMs: number): void {
  const decorridoMs = Math.max(0, agoraMs - save.salvoEmMs);
  if (decorridoMs < DURACAO_TICK_MS) {
    save.salvoEmMs = agoraMs;
    return;
  }

  if (save.modoDormir?.ativo) {
    save.salvoEmMs = agoraMs;
    return;
  }

  const ticks = Math.min(
    MAX_TICKS_CATCHUP,
    Math.floor(decorridoMs / DURACAO_TICK_MS)
  );
  const inicio = save.salvoEmMs;

  for (let i = 1; i <= ticks; i += 1) {
    processarTickCombate(
      save.personagem,
      save.estadoCaca,
      save.configBot,
      save.analise,
      inicio + i * DURACAO_TICK_MS,
      save.diarioAbates,
      save.isVip
    );
  }

  save.salvoEmMs = agoraMs;
}

export function executarAcaoServidor(
  save: SaveJogo,
  acao: AcaoJogo,
  agoraMs = Date.now()
): RespostaAcaoServidor {
  simularProgressoAte(save, agoraMs);

  switch (acao.tipo) {
    case 'sincronizar':
      return { sucesso: true, mensagem: 'Estado sincronizado.', save };

    case 'trocar_mapa': {
      const res = selecionarMapa(save.personagem, save.estadoCaca, acao.mapaId);
      return { ...res, save };
    }

    case 'alternar_caca': {
      const ligar =
        acao.ligar !== undefined ? acao.ligar : !save.estadoCaca.cacando;
      const res = definirBotLigado(
        save.personagem,
        save.estadoCaca,
        save.configBot,
        ligar,
        save.analise,
        agoraMs
      );
      return { ...res, save };
    }

    case 'distribuir_atributo': {
      const res = aumentarAtributo(save.personagem, acao.atributo);
      return { ...res, save };
    }

    case 'resetar_atributos': {
      const res = resetarAtributos(save.personagem);
      return { ...res, save };
    }

    case 'equipar': {
      const res = equiparItem(save.personagem, acao.uid);
      return { ...res, save };
    }

    case 'desequipar': {
      const res = desequiparSlot(save.personagem, acao.slot);
      return { ...res, save };
    }

    case 'usar_consumivel': {
      const res = usarConsumivel(save.personagem, acao.uid);
      return { ...res, save };
    }

    case 'comprar': {
      const res = comprarItemLoja(
        save.personagem,
        acao.itemId,
        acao.quantidade
      );
      return { ...res, save };
    }

    case 'vender': {
      const res = venderItemMochila(
        save.personagem,
        acao.uid,
        acao.quantidade
      );
      return { ...res, save };
    }

    case 'vender_materiais': {
      const res = venderTodosMateriais(save.personagem);
      return {
        sucesso: true,
        mensagem: `Vendeu ${res.quantidade} materiais (+${res.coroas} Coroas).`,
        save,
      };
    }

    case 'refinar': {
      const res = refinarItem(save.personagem, acao.uid, save.estadoCaca.seed);
      save.estadoCaca.seed = res.proximaSeed;
      return { sucesso: res.sucesso, mensagem: res.mensagem, save };
    }

    case 'aplicar_habilidades': {
      const res = aplicarRascunhoHabilidades(save.personagem, {
        niveis: acao.niveis,
        pontosRestantes: acao.pontosRestantes,
      });
      return { ...res, save };
    }

    case 'iniciar_prova': {
      const res = iniciarProvaClasse(save.personagem, acao.classeAlvoId);
      return { ...res, save };
    }

    case 'concluir_prova': {
      const res = concluirProvaClasse(save.personagem);
      return { ...res, save };
    }

    case 'renascer': {
      const res = executarRenascer(save.personagem);
      return { ...res, save };
    }

    case 'dormir': {
      const res = acionarModoDormir(save, agoraMs);
      return { ...res, save };
    }

    case 'acordar': {
      const resumo = finalizarModoDormirSeAtivo(save, agoraMs);
      return {
        sucesso: Boolean(resumo),
        mensagem: resumo ? 'Acordou do Modo Dormir.' : 'Não estava dormindo.',
        save,
        resumoDormir: resumo,
      };
    }

    case 'atualizar_bot': {
      const copia = clonarDadosBot(acao.dados);
      save.configBot.alvosPorMapa = copia.alvosPorMapa;
      save.configBot.ataque = copia.ataque;
      save.configBot.suporte = copia.suporte;
      save.configBot.sobrevivencia = copia.sobrevivencia;
      save.configBot.coleta = copia.coleta;
      save.configBot.cidade = copia.cidade;
      return { sucesso: true, mensagem: 'Configuração do bot salva.', save };
    }
  }
}
