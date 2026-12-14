export type NivelPrivacidade = 'todos' | 'amigos' | 'ninguem';

export type AcaoAtalhoId =
  | 'mochila'
  | 'habilidades'
  | 'ficha'
  | 'codice'
  | 'mapas'
  | 'bot'
  | 'amigos';

export interface ConfiguracoesJogador {
  audio: {
    geral: number;
    musica: number;
    efeitos: number;
    ui: number;
    mudoSemFoco: boolean;
  };
  graficos: {
    qualidade: 'alta' | 'baixa';
    fpsLimite: 30 | 60;
    mostrarNomes: boolean;
    mostrarHp: boolean;
    mostrarDano: boolean;
    mostrarOutrosJogadores: boolean;
    esconderChapeu?: boolean;
  };
  interface: {
    escalaUi: number;
    tamanhoTexto: number;
    posicaoLog: 'inferior-esquerdo' | 'superior-esquerdo';
    tooltipsRapidos: boolean;
  };
  controles: Record<AcaoAtalhoId, string>;
  privacidade: {
    convitesGrupo: NivelPrivacidade;
    convitesGuilda: NivelPrivacidade;
    convitesTroca: NivelPrivacidade;
    sussurros: 'todos' | 'amigos';
    aparecerOnline: boolean;
    esconderCartasPerfil: boolean;
  };
}

export const ATALHOS_PADRAO: Record<AcaoAtalhoId, string> = {
  mochila: 'i',
  habilidades: 'k',
  ficha: 'p',
  codice: 'c',
  mapas: 'm',
  bot: 'b',
  amigos: 'o',
};

export const ROTULOS_ATALHOS: Record<AcaoAtalhoId, string> = {
  mochila: 'Mochila & Equipamentos',
  habilidades: 'Habilidades',
  ficha: 'Ficha do Personagem',
  codice: 'Códice de Classes',
  mapas: 'Mapas de Caça',
  bot: 'Configuração do Bot',
  amigos: 'Amigos & Social',
};

export function criarConfiguracoesPadrao(): ConfiguracoesJogador {
  return {
    audio: {
      geral: 100,
      musica: 60,
      efeitos: 80,
      ui: 70,
      mudoSemFoco: true,
    },
    graficos: {
      qualidade: 'alta',
      fpsLimite: 60,
      mostrarNomes: true,
      mostrarHp: true,
      mostrarDano: true,
      mostrarOutrosJogadores: true,
      esconderChapeu: false,
    },
    interface: {
      escalaUi: 100,
      tamanhoTexto: 13,
      posicaoLog: 'inferior-esquerdo',
      tooltipsRapidos: false,
    },
    controles: { ...ATALHOS_PADRAO },
    privacidade: {
      convitesGrupo: 'todos',
      convitesGuilda: 'todos',
      convitesTroca: 'todos',
      sussurros: 'todos',
      aparecerOnline: true,
      esconderCartasPerfil: false,
    },
  };
}

const CHAVE_CONFIG_LOCAL = 'reinos_aurora_settings_v1';

export function mesclarConfiguracoes(
  parcial?: Partial<ConfiguracoesJogador> | null
): ConfiguracoesJogador {
  const base = criarConfiguracoesPadrao();
  if (!parcial || typeof parcial !== 'object') return base;
  return {
    audio: { ...base.audio, ...(parcial.audio ?? {}) },
    graficos: { ...base.graficos, ...(parcial.graficos ?? {}) },
    interface: { ...base.interface, ...(parcial.interface ?? {}) },
    controles: { ...base.controles, ...(parcial.controles ?? {}) },
    privacidade: { ...base.privacidade, ...(parcial.privacidade ?? {}) },
  };
}

export function carregarConfiguracoesLocais(): ConfiguracoesJogador {
  try {
    const raw = localStorage.getItem(CHAVE_CONFIG_LOCAL);
    if (!raw) return criarConfiguracoesPadrao();
    return mesclarConfiguracoes(JSON.parse(raw) as Partial<ConfiguracoesJogador>);
  } catch {
    return criarConfiguracoesPadrao();
  }
}

export function salvarConfiguracoesLocais(cfg: ConfiguracoesJogador): void {
  try {
    localStorage.setItem(CHAVE_CONFIG_LOCAL, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}
