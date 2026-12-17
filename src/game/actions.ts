import { clonarDadosBot, type ConfiguracaoBotDados } from './bot';
import { aumentarAtributo, resetarAtributos } from './character';
import {
  DURACAO_TICK_MS,
  definirBotLigado,
  processarTickCombate,
  selecionarMapa,
} from './combat';
import { CATALOGO_CLASSES } from './data/classes';
import { buscarDefinicaoItem, type SlotEquipamento } from './data/items';
import { buscarMapaPorId } from './data/maps';
import { buscarReceitaCraft } from './data/receitas';
import { receitaDesbloqueada } from './crafting';
import { calcularEstatisticas } from './formulas';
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
import { validarDanoChefeMundo } from './worldBoss';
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

export interface ResumoSincronizacao {
  mapaId: string;
  duracaoSeg: number;
  abatesPorMonstro: Record<string, number>;
  itensColetados: Array<{ itemId: string; quantidade: number }>;
  coroasGanhas: number;
  coroasGastas: number;
  nivelBase: number;
  nivelClasse: number;
  craftsConcluidos?: Array<{
    receitaId: string;
    quantidade: number;
    materiaisGastos: Array<{ itemId: string; quantidade: number }>;
  }>;
}

export type AcaoJogo =
  | { tipo: 'sincronizar'; resumo?: ResumoSincronizacao }
  | { tipo: 'trocar_mapa'; mapaId: string }
  | { tipo: 'alternar_caca'; ligar?: boolean }
  | { tipo: 'distribuir_atributo'; atributo: AtributoId }
  | { tipo: 'distribuir_sugerido_atributos' }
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
  | { tipo: 'atualizar_bot'; dados: ConfiguracaoBotDados }
  | { tipo: 'dano_chefe_mundo'; bossId: string; dano: number }
  | { tipo: 'dano_cristal_guerra'; cristalId: string; guildaId: string; dano: number };

export interface RespostaAcaoServidor {
  sucesso: boolean;
  mensagem: string;
  save: SaveJogo;
  resumoDormir?: ResumoModoDormir | null;
}

const MAX_TICKS_CATCHUP = 14400; // até 1 hora por sincronização

export function validarResumoSincronizacao(
  save: SaveJogo,
  resumo: ResumoSincronizacao
): { valido: boolean; motivo?: string } {
  const mapa = buscarMapaPorId(resumo.mapaId);
  if (!mapa || mapa.id !== resumo.mapaId) {
    return { valido: false, motivo: 'Mapa inválido na sincronização.' };
  }
  if (resumo.duracaoSeg < 1 || resumo.duracaoSeg > 3600) {
    return { valido: false, motivo: 'Janela de tempo inválida.' };
  }

  const monstrosMapa = [...mapa.monstros, mapa.chefe];
  const idsMonstros = new Set(monstrosMapa.map((m) => m.id));
  const idsDrops = new Set(
    monstrosMapa.flatMap((m) => m.tabelaDrops.map((d) => d.itemId))
  );

  const stats = calcularEstatisticas(save.personagem, save.diarioAbates);
  const dps =
    Math.max(stats.ataqueFisico, stats.ataqueMagico) *
    Math.max(1, stats.velocidadeAtaque);
  const minHpMonstro = Math.max(
    10,
    Math.min(...mapa.monstros.map((m) => m.hpMaximo))
  );
  const abatesMaxPorSeg = Math.min(2, Math.max(0.25, dps / minHpMonstro));
  const maxAbatesPermitidos = Math.ceil(
    abatesMaxPorSeg * resumo.duracaoSeg * 1.2 * 2 + 5
  );

  let totalAbates = 0;
  for (const [mId, qtd] of Object.entries(resumo.abatesPorMonstro)) {
    if (!idsMonstros.has(mId) || qtd < 0) {
      return {
        valido: false,
        motivo: `Monstro ${mId} incompatível com ${mapa.nome}.`,
      };
    }
    totalAbates += qtd;
  }
  if (totalAbates > maxAbatesPermitidos) {
    return {
      valido: false,
      motivo: `Taxa de abates suspeita (${totalAbates} > ${maxAbatesPermitidos}).`,
    };
  }

  for (const it of resumo.itensColetados) {
    if (!buscarDefinicaoItem(it.itemId) || it.quantidade < 0) {
      return { valido: false, motivo: `Item inválido: ${it.itemId}.` };
    }
    if (!idsDrops.has(it.itemId) && it.quantidade > 0) {
      return {
        valido: false,
        motivo: `Item ${it.itemId} não dropa em ${mapa.nome}.`,
      };
    }
  }

  const maxCoroasPorAbate =
    Math.max(...monstrosMapa.map((m) => m.coroas)) * 2 * 1.2;
  const maxCoroasPermitidas = Math.ceil(
    totalAbates * maxCoroasPorAbate + 100
  );
  if (resumo.coroasGanhas > maxCoroasPermitidas) {
    return {
      valido: false,
      motivo: `Ganho de Coroas suspeito (${resumo.coroasGanhas} > ${maxCoroasPermitidas}).`,
    };
  }

  for (const cr of resumo.craftsConcluidos ?? []) {
    const rec = buscarReceitaCraft(cr.receitaId);
    if (!rec || cr.quantidade <= 0) {
      return {
        valido: false,
        motivo: `Receita de craft inválida: ${cr.receitaId}.`,
      };
    }
    if (!receitaDesbloqueada(rec, save.receitasConhecidas)) {
      return {
        valido: false,
        motivo: `Receita ${cr.receitaId} não desbloqueada (projeto ausente).`,
      };
    }
    const nvProf = save.profissoes?.niveis[rec.profissao]?.nivel ?? 1;
    if (nvProf < rec.nivelMinimo) {
      return {
        valido: false,
        motivo: `Nível de ${rec.profissao} insuficiente para ${cr.receitaId}.`,
      };
    }
  }

  return { valido: true };
}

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
    case 'sincronizar': {
      if (acao.resumo) {
        const check = validarResumoSincronizacao(save, acao.resumo);
        if (!check.valido) {
          return {
            sucesso: false,
            mensagem: check.motivo ?? 'Resumo inválido.',
            save,
          };
        }
      }
      return { sucesso: true, mensagem: 'Estado sincronizado.', save };
    }

    case 'trocar_mapa': {
      const res = selecionarMapa(save.personagem, save.estadoCaca, acao.mapaId, true);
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

    case 'distribuir_sugerido_atributos': {
      const p = save.personagem;
      const classeRef =
        (p.classe === 'aprendiz' || p.classe === 'aprendiz-celeste') &&
        p.caminhoClassePretendido
          ? p.caminhoClassePretendido
          : p.classe;
      const attrs = CATALOGO_CLASSES[classeRef]?.atributosClasse ?? [
        'forca',
        'vitalidade',
      ];
      let idx = 0;
      let gastos = 0;
      while (idx < 200) {
        const a = attrs[idx % attrs.length];
        const res = aumentarAtributo(p, a);
        if (!res.sucesso) {
          const outro = attrs[(idx + 1) % attrs.length];
          if (!aumentarAtributo(p, outro).sucesso) break;
        }
        gastos += 1;
        idx += 1;
      }
      return {
        sucesso: gastos > 0,
        mensagem:
          gastos > 0
            ? `Distribuição sugerida aplicada (${gastos} incremento(s)).`
            : 'Pontos insuficientes para o próximo incremento sugerido.',
        save,
      };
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

    case 'dano_chefe_mundo': {
      const danoValido = validarDanoChefeMundo(save.personagem, acao.dano);
      return {
        sucesso: danoValido > 0,
        mensagem: `Dano validado no Chefe de Mundo: ${danoValido}.`,
        save,
      };
    }

    case 'dano_cristal_guerra': {
      const danoValido = validarDanoChefeMundo(save.personagem, acao.dano);
      return {
        sucesso: danoValido > 0,
        mensagem: `Dano validado no Cristal (${acao.cristalId}): ${danoValido}.`,
        save,
      };
    }
  }
}
