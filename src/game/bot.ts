import { MAPAS } from './data/maps';

export type ModoAtaqueBot =
  | 'so_basico'
  | 'habilidades_e_basico'
  | 'so_habilidades';

export type PosturaGrupoBot = 'tanque' | 'dano' | 'suporte';

export interface RegraSuporteBot {
  id: string;
  nome: string;
  tipo: 'buff' | 'cura';
  hpAbaixoPercent: number;
  ativo: boolean;
}

export interface ConfiguracaoBotDados {
  alvosPorMapa: Record<string, string[]>;
  cacarChefe?: boolean;
  modoRaide?: boolean;
  cacarNaZona?: boolean;
  coletarNosMapa?: boolean;
  farmarItem?: {
    ativo: boolean;
    itemId: string;
    quantidadeAlvo: number;
  };
  ataque: {
    modo: ModoAtaqueBot;
    rotacaoHabilidades: string[];
    reservaSpBuffs: number;
  };
  suporte: {
    fila: RegraSuporteBot[];
  };
  sobrevivencia: {
    pocaoHpPercent: number;
    pocaoSpPercent: number;
    sentarAbaixoHpPercent: number;
    sentarAbaixoSpPercent: number;
  };
  coleta: {
    coletarDoChao: boolean;
    raioColeta: number;
    itensIgnorados: string[];
    ignorarMateriaisComuns?: boolean;
  };
  cidade: {
    voltarPorPeso: boolean;
    pesoMaximoPercent: number;
    voltarSemPocoes: boolean;
    reabastecerPocoesHp: number;
    reabastecerPocoesSp: number;
  };
  grupo?: {
    postura: PosturaGrupoBot;
    seguirLider: boolean;
  };
}

export interface PerfilBot {
  id: string;
  nome: string;
  salvoEm: string;
  dados: ConfiguracaoBotDados;
}

export interface ConfiguracaoBot extends ConfiguracaoBotDados {
  ligado: boolean;
  perfis: PerfilBot[];
}

export function clonarDadosBot(
  dados: ConfiguracaoBotDados
): ConfiguracaoBotDados {
  return {
    alvosPorMapa: Object.fromEntries(
      Object.entries(dados.alvosPorMapa).map(([k, v]) => [k, [...v]])
    ),
    cacarChefe: dados.cacarChefe ?? true,
    modoRaide: dados.modoRaide ?? true,
    cacarNaZona: dados.cacarNaZona ?? false,
    farmarItem: dados.farmarItem
      ? { ...dados.farmarItem }
      : { ativo: false, itemId: '', quantidadeAlvo: 10 },
    ataque: {
      ...dados.ataque,
      rotacaoHabilidades: [...dados.ataque.rotacaoHabilidades],
    },
    suporte: {
      fila: dados.suporte.fila.map((item) => ({ ...item })),
    },
    sobrevivencia: { ...dados.sobrevivencia },
    coleta: {
      ...dados.coleta,
      itensIgnorados: [...dados.coleta.itensIgnorados],
      ignorarMateriaisComuns: dados.coleta.ignorarMateriaisComuns ?? false,
    },
    cidade: { ...dados.cidade },
    grupo: {
      postura: dados.grupo?.postura ?? 'dano',
      seguirLider: dados.grupo?.seguirLider ?? true,
    },
  };
}

export function criarConfiguracaoBotPadrao(): ConfiguracaoBot {
  const alvosPorMapa: Record<string, string[]> = {};
  for (const mapa of MAPAS) {
    alvosPorMapa[mapa.id] = mapa.monstros.map((m) => m.id);
  }

  return {
    ligado: false,
    alvosPorMapa,
    cacarChefe: true,
    modoRaide: true,
    cacarNaZona: false,
    farmarItem: { ativo: false, itemId: '', quantidadeAlvo: 10 },
    ataque: {
      modo: 'habilidades_e_basico',
      rotacaoHabilidades: [],
      reservaSpBuffs: 30,
    },
    suporte: {
      fila: [
        {
          id: 'primeiros-socorros',
          nome: 'Primeiros Socorros (Descanso rápido)',
          tipo: 'cura',
          hpAbaixoPercent: 40,
          ativo: false,
        },
      ],
    },
    sobrevivencia: {
      pocaoHpPercent: 50,
      pocaoSpPercent: 50,
      sentarAbaixoHpPercent: 30,
      sentarAbaixoSpPercent: 25,
    },
    coleta: {
      coletarDoChao: true,
      raioColeta: 260,
      itensIgnorados: [],
    },
    cidade: {
      voltarPorPeso: true,
      pesoMaximoPercent: 85,
      voltarSemPocoes: true,
      reabastecerPocoesHp: 20,
      reabastecerPocoesSp: 10,
    },
    grupo: {
      postura: 'dano',
      seguirLider: true,
    },
    perfis: [],
  };
}

export function salvarPerfilBot(
  config: ConfiguracaoBot,
  nome: string
): { sucesso: boolean; mensagem: string } {
  const nomeLimpo = nome.trim();
  if (!nomeLimpo) {
    return { sucesso: false, mensagem: 'Informe um nome para o perfil.' };
  }

  const existente = config.perfis.find(
    (p) => p.nome.toLowerCase() === nomeLimpo.toLowerCase()
  );
  const salvoEm = new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (existente) {
    existente.dados = clonarDadosBot(config);
    existente.salvoEm = salvoEm;
    return { sucesso: true, mensagem: `Perfil "${nomeLimpo}" atualizado.` };
  }

  config.perfis.push({
    id: `perfil-${Date.now()}`,
    nome: nomeLimpo,
    salvoEm,
    dados: clonarDadosBot(config),
  });
  return { sucesso: true, mensagem: `Perfil "${nomeLimpo}" salvo.` };
}

export function carregarPerfilBot(
  config: ConfiguracaoBot,
  perfilId: string
): { sucesso: boolean; mensagem: string } {
  const perfil = config.perfis.find((p) => p.id === perfilId);
  if (!perfil) {
    return { sucesso: false, mensagem: 'Perfil não encontrado.' };
  }

  const copia = clonarDadosBot(perfil.dados);
  config.alvosPorMapa = copia.alvosPorMapa;
  config.ataque = copia.ataque;
  config.suporte = copia.suporte;
  config.sobrevivencia = copia.sobrevivencia;
  config.coleta = copia.coleta;
  config.cidade = copia.cidade;
  // Regra: carregar um perfil nunca liga o bot automaticamente.
  return {
    sucesso: true,
    mensagem: `Perfil "${perfil.nome}" carregado (bot mantido como estava).`,
  };
}
