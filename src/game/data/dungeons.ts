export interface DefinicaoMasmorra {
  id: string;
  nome: string;
  nivelMinimo: number;
  tileset: 'TilesetDungeon' | 'TilesetVolcano' | 'TilesetTemple';
  mapaReferenciaId: string;
  chaveItemId: string;
  materialExclusivoId: string;
  custoSelosChave: number;
  monstroIds: string[];
  chefeId: string;
  tempoLimiteSeg: number;
  recompensaCoroasBase: number;
}

export type NotaMasmorra = 'S' | 'A' | 'B' | 'C';

export interface RecordeMasmorra {
  melhorNota: NotaMasmorra;
  melhorTempoSeg: number;
}

export interface EstadoMasmorras {
  diaIso: string;
  entradasGratisUsadas: number;
  recordes: Record<string, RecordeMasmorra>;
  recordesPorDificuldade?: Partial<
    Record<'normal' | 'dificil' | 'pesadelo', Record<string, RecordeMasmorra>>
  >;
}

export const MASMORRAS: DefinicaoMasmorra[] = [
  {
    id: 'toca-dos-gelinhos',
    nome: 'Toca dos Gelinhos',
    nivelMinimo: 10,
    tileset: 'TilesetDungeon',
    mapaReferenciaId: 'bosque-nebuloso',
    chaveItemId: 'chave-masmorra-gelinho',
    materialExclusivoId: 'essencia-gelinho-puro',
    custoSelosChave: 3,
    monstroIds: ['gelinho', 'cogumini', 'besouro-lixa'],
    chefeId: 'chefe-campos',
    tempoLimiteSeg: 900,
    recompensaCoroasBase: 600,
  },
  {
    id: 'mina-abandonada',
    nome: 'Mina Abandonada',
    nivelMinimo: 30,
    tileset: 'TilesetDungeon',
    mapaReferenciaId: 'desfiladeiro-da-bruma',
    chaveItemId: 'chave-masmorra-mina',
    materialExclusivoId: 'minerio-profundo',
    custoSelosChave: 3,
    monstroIds: ['cavaleiro-oco', 'serpe-de-cinzas', 'morcego-rubi'],
    chefeId: 'chefe-desfiladeiro',
    tempoLimiteSeg: 900,
    recompensaCoroasBase: 2200,
  },
  {
    id: 'cripta-carmesim',
    nome: 'Cripta Carmesim',
    nivelMinimo: 50,
    tileset: 'TilesetDungeon',
    mapaReferenciaId: 'dunas-de-ambar',
    chaveItemId: 'chave-masmorra-cripta',
    materialExclusivoId: 'sangue-cristalizado',
    custoSelosChave: 3,
    monstroIds: ['espectro-lama', 'cranio-errante', 'espirito-cripta'],
    chefeId: 'chefe-catacumbas',
    tempoLimiteSeg: 900,
    recompensaCoroasBase: 5500,
  },
  {
    id: 'fornalha-profunda',
    nome: 'Fornalha Profunda',
    nivelMinimo: 70,
    tileset: 'TilesetVolcano',
    mapaReferenciaId: 'forja-vulcanica',
    chaveItemId: 'chave-masmorra-fornalha',
    materialExclusivoId: 'nucleo-brasa-viva',
    custoSelosChave: 3,
    monstroIds: ['cao-magma', 'colosso-ferro', 'aranha-lava'],
    chefeId: 'chefe-forja',
    tempoLimiteSeg: 900,
    recompensaCoroasBase: 12000,
  },
  {
    id: 'santuario-estelar',
    nome: 'Santuário Estelar',
    nivelMinimo: 90,
    tileset: 'TilesetTemple',
    mapaReferenciaId: 'pico-estelar',
    chaveItemId: 'chave-masmorra-estelar',
    materialExclusivoId: 'fragmento-stelar-puro',
    custoSelosChave: 3,
    monstroIds: ['grifo-aurora', 'guardiao-astral', 'dragao-aurora'],
    chefeId: 'chefe-pico',
    tempoLimiteSeg: 900,
    recompensaCoroasBase: 25000,
  },
];

export function buscarMasmorraPorId(id: string): DefinicaoMasmorra | undefined {
  return MASMORRAS.find((m) => m.id === id);
}

export function calcularNotaMasmorra(
  tempoSeg: number,
  morreu: boolean
): NotaMasmorra {
  if (morreu) return 'C';
  if (tempoSeg <= 180) return 'S';
  if (tempoSeg <= 360) return 'A';
  if (tempoSeg <= 600) return 'B';
  return 'C';
}

export function multiplicadorNotaMasmorra(nota: NotaMasmorra): number {
  if (nota === 'S') return 2;
  if (nota === 'A') return 1.5;
  if (nota === 'B') return 1.2;
  return 1;
}
