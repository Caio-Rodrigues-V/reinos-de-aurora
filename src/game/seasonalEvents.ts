import type { Personagem } from './types';

export type TipoEventoSazonal = 'natal' | 'carnaval' | 'junina' | 'halloween';

export interface RecompensaSazonal {
  id: string;
  nomeBase: string;
  tipo: 'cosmetico' | 'titulo' | 'montaria';
  custoMoeda: number;
  cosmeticoId?: string;
}

export interface DefinicaoEventoSazonal {
  id: TipoEventoSazonal;
  nome: string;
  meses: number[]; // 1..12
  moedaNome: string;
  filtroCidade: string;
  chefeNome: string;
  recompensas: RecompensaSazonal[];
}

export const EVENTOS_SAZONAIS: DefinicaoEventoSazonal[] = [
  {
    id: 'natal',
    nome: 'Natal de Aurora',
    meses: [12],
    moedaNome: 'Floco Dourado',
    filtroCidade: 'rgba(180, 220, 255, 0.14)',
    chefeNome: 'Guardião Invernal',
    recompensas: [
      { id: 'saz-gorro-natal', nomeBase: 'Gorro de Natal', tipo: 'cosmetico', custoMoeda: 50, cosmeticoId: 'cos-chapeu-explorador' },
      { id: 'saz-titulo-natal', nomeBase: 'Estrela de Natal', tipo: 'titulo', custoMoeda: 30 },
    ],
  },
  {
    id: 'carnaval',
    nome: 'Carnaval de Aurora',
    meses: [2, 3],
    moedaNome: 'Confete Real',
    filtroCidade: 'rgba(255, 210, 90, 0.14)',
    chefeNome: 'Rei Momo Sombrio',
    recompensas: [
      { id: 'saz-mascara-carnaval', nomeBase: 'Máscara de Carnaval', tipo: 'cosmetico', custoMoeda: 50, cosmeticoId: 'cos-roupa-carmesim' },
      { id: 'saz-titulo-carnaval', nomeBase: 'Folião de Aurora', tipo: 'titulo', custoMoeda: 30 },
    ],
  },
  {
    id: 'junina',
    nome: 'Festa Junina de Aurora',
    meses: [6, 7],
    moedaNome: 'Bandeirinha',
    filtroCidade: 'rgba(255, 140, 60, 0.14)',
    chefeNome: 'Espantalho da Colheita',
    recompensas: [
      { id: 'saz-chapeu-palha', nomeBase: 'Chapéu de Palha', tipo: 'cosmetico', custoMoeda: 50, cosmeticoId: 'cos-chapeu-explorador' },
      { id: 'saz-titulo-junina', nomeBase: 'Mestre da Quadrilha', tipo: 'titulo', custoMoeda: 30 },
    ],
  },
  {
    id: 'halloween',
    nome: 'Halloween das Sombras',
    meses: [10],
    moedaNome: 'Abóbora Sombria',
    filtroCidade: 'rgba(123, 92, 255, 0.18)',
    chefeNome: 'Cavaleiro sem Cabeça',
    recompensas: [
      { id: 'saz-capuz-sombrio', nomeBase: 'Capuz Sombrio', tipo: 'cosmetico', custoMoeda: 50, cosmeticoId: 'cos-aura-estelar' },
      { id: 'saz-titulo-halloween', nomeBase: 'Senhor das Sombras', tipo: 'titulo', custoMoeda: 30 },
    ],
  },
];

export interface EstadoSazonalJogador {
  moedas: Record<TipoEventoSazonal, number>;
  itensColecao: string[]; // ex: "Gorro de Natal 2026"
}

export function criarEstadoSazonalPadrao(): EstadoSazonalJogador {
  return {
    moedas: { natal: 0, carnaval: 0, junina: 0, halloween: 0 },
    itensColecao: [],
  };
}

export function obterEventoSazonalAtivo(
  agoraMs = Date.now(),
  forcarId?: TipoEventoSazonal | null
): DefinicaoEventoSazonal | null {
  if (forcarId) {
    return EVENTOS_SAZONAIS.find((e) => e.id === forcarId) ?? null;
  }
  const mesBr = new Date(agoraMs - 3 * 3600_000).getUTCMonth() + 1;
  return EVENTOS_SAZONAIS.find((e) => e.meses.includes(mesBr)) ?? null;
}

export function comprarRecompensaSazonal(
  personagem: Personagem,
  estadoSazonal: EstadoSazonalJogador,
  eventoId: TipoEventoSazonal,
  recompensaId: string,
  ano = new Date().getUTCFullYear()
): { sucesso: boolean; mensagem: string; nomeMarcado?: string } {
  const ev = EVENTOS_SAZONAIS.find((e) => e.id === eventoId);
  const rec = ev?.recompensas.find((r) => r.id === recompensaId);
  if (!ev || !rec) return { sucesso: false, mensagem: 'Recompensa sazonal inválida.' };

  const saldo = estadoSazonal.moedas[eventoId] ?? 0;
  if (saldo < rec.custoMoeda) {
    return {
      sucesso: false,
      mensagem: `Precisa de ${rec.custoMoeda}x ${ev.moedaNome}.`,
    };
  }
  const nomeMarcado = `${rec.nomeBase} ${ano}`;
  if (estadoSazonal.itensColecao.includes(nomeMarcado)) {
    return { sucesso: false, mensagem: `${nomeMarcado} já foi coletado.` };
  }

  estadoSazonal.moedas[eventoId] = saldo - rec.custoMoeda;
  estadoSazonal.itensColecao.push(nomeMarcado);
  if (rec.tipo === 'titulo') {
    personagem.titulo = nomeMarcado;
  } else if (rec.cosmeticoId) {
    personagem.cosmeticosComprados = [
      ...(personagem.cosmeticosComprados ?? []),
      rec.cosmeticoId,
    ];
  }
  return {
    sucesso: true,
    mensagem: `Adquiriu "${nomeMarcado}" (coleção exclusiva de ${ano})!`,
    nomeMarcado,
  };
}
