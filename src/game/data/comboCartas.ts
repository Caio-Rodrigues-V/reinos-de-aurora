import type { Personagem } from '../types';

export interface ComboCartaDef {
  id: string;
  nome: string;
  cartasIds: string[];
  efeitoDescricao: string;
  bonus: {
    ataquePercent?: number;
    ataqueMagicoPercent?: number;
    defesaPercent?: number;
    velocidadeAtaquePercent?: number;
    criticoBonus?: number;
  };
}

export const COMBOS_DE_CARTAS: ComboCartaDef[] = [
  {
    id: 'combo-cacador-veloz',
    nome: 'Fúria dos Ventos',
    cartasIds: ['carta-lobo-cinza', 'carta-grifo-aurora'],
    efeitoDescricao: '+15% Vel. Ataque e +10% Crítico.',
    bonus: { velocidadeAtaquePercent: 15, criticoBonus: 10 },
  },
  {
    id: 'combo-chama-viva',
    nome: 'Inferno Primordial',
    cartasIds: ['carta-vespa-fagulha', 'carta-cao-magma', 'carta-chefe-senhor-forja'],
    efeitoDescricao: '+18% Ataque Mágico e golpes de fogo intensos.',
    bonus: { ataqueMagicoPercent: 18 },
  },
  {
    id: 'combo-muralha-pedra',
    nome: 'Muralha Inabalável',
    cartasIds: ['carta-golem-de-barro', 'carta-colosso-ferro'],
    efeitoDescricao: '+18% Defesa Física.',
    bonus: { defesaPercent: 18 },
  },
  {
    id: 'combo-aurora-inicial',
    nome: 'Despertar de Aurora',
    cartasIds: ['carta-gelinho', 'carta-cogumini', 'carta-besouro-lixa'],
    efeitoDescricao: '+8% Ataque Físico e +8% Defesa Física.',
    bonus: { ataquePercent: 8, defesaPercent: 8 },
  },
  {
    id: 'combo-sombras-noturnas',
    nome: 'Pacto das Sombras',
    cartasIds: ['carta-morcego-rubi', 'carta-espectro-lama'],
    efeitoDescricao: '+10% Crítico e +10% Vel. Ataque.',
    bonus: { criticoBonus: 10, velocidadeAtaquePercent: 10 },
  },
  {
    id: 'combo-guardioes-solis',
    nome: 'Selo de Solis',
    cartasIds: ['carta-sentinela-quebrada', 'carta-chefe-guardiao-solis'],
    efeitoDescricao: '+12% Ataque Físico e +10% Defesa Física.',
    bonus: { ataquePercent: 12, defesaPercent: 10 },
  },
  {
    id: 'combo-mares-profundos',
    nome: 'Maré Crescente',
    cartasIds: ['carta-polvo-mares', 'carta-peixe-espada', 'carta-chefe-lula-rubra'],
    efeitoDescricao: '+14% Vel. Ataque e +10% Ataque Físico.',
    bonus: { velocidadeAtaquePercent: 14, ataquePercent: 10 },
  },
  {
    id: 'combo-bambu-sereno',
    nome: 'Equilíbrio do Bambu',
    cartasIds: ['carta-bambu-vivo', 'carta-panda-bambu', 'carta-chefe-bambu-gigante'],
    efeitoDescricao: '+14% Defesa Física e +8% Crítico.',
    bonus: { defesaPercent: 14, criticoBonus: 8 },
  },
  {
    id: 'combo-nevasca',
    nome: 'Tempestade Glacial',
    cartasIds: ['carta-cranio-gelido', 'carta-espirito-glacial', 'carta-chefe-samurai-gelido'],
    efeitoDescricao: '+16% Ataque Mágico e +10% Ataque Físico.',
    bonus: { ataqueMagicoPercent: 16, ataquePercent: 10 },
  },
  {
    id: 'combo-cristal-vidro',
    nome: 'Reflexo Arcano',
    cartasIds: ['carta-cristalino', 'carta-coruja-cristal'],
    efeitoDescricao: '+12% Ataque Mágico e +6% Crítico.',
    bonus: { ataqueMagicoPercent: 12, criticoBonus: 6 },
  },
  {
    id: 'combo-brejo-toxico',
    nome: 'Veneno do Pântano',
    cartasIds: ['carta-sapo-nevoa', 'carta-chefe-sapo-abissal'],
    efeitoDescricao: '+10% Ataque Físico e +10% Ataque Mágico.',
    bonus: { ataquePercent: 10, ataqueMagicoPercent: 10 },
  },
  {
    id: 'combo-dunas-ardentes',
    nome: 'Siroco das Dunas',
    cartasIds: ['carta-lagarto-ambar', 'carta-chefe-ciclope-dunas'],
    efeitoDescricao: '+12% Vel. Ataque e +10% Defesa Física.',
    bonus: { velocidadeAtaquePercent: 12, defesaPercent: 10 },
  },
  {
    id: 'combo-catacumba',
    nome: 'Eco dos Mortos',
    cartasIds: ['carta-cranio-errante', 'carta-alma-catacumba', 'carta-chefe-espirito-catacumbas'],
    efeitoDescricao: '+15% Ataque Mágico e +10% Crítico.',
    bonus: { ataqueMagicoPercent: 15, criticoBonus: 10 },
  },
  {
    id: 'combo-dragoes',
    nome: 'Soberania Dracônica',
    cartasIds: ['carta-dragao-fogo', 'carta-dragao-dourado', 'carta-chefe-dragao-verde'],
    efeitoDescricao: '+20% Ataque Físico, +20% Ataque Mágico e +12% Crítico.',
    bonus: { ataquePercent: 20, ataqueMagicoPercent: 20, criticoBonus: 12 },
  },
  {
    id: 'combo-astral',
    nome: 'Convergência Estelar',
    cartasIds: ['carta-guardiao-astral', 'carta-draco-aurora', 'carta-chefe-dragao-estelar'],
    efeitoDescricao: '+18% Ataque Físico e +18% Vel. Ataque.',
    bonus: { ataquePercent: 18, velocidadeAtaquePercent: 18 },
  },
];

export function obterCartasEncaixadasSet(personagem: Personagem): Set<string> {
  const set = new Set<string>();
  for (const eq of Object.values(personagem.equipamentos ?? {})) {
    if (!eq) continue;
    for (const cId of eq.cartasEncaixadas ?? []) {
      set.add(cId);
    }
  }
  return set;
}

export function combosAtivosNoEquipamento(personagem: Personagem): ComboCartaDef[] {
  const encaixadas = obterCartasEncaixadasSet(personagem);
  return COMBOS_DE_CARTAS.filter((combo) =>
    combo.cartasIds.every((id) => encaixadas.has(id))
  );
}

export function fundirCartaBrilhante(
  personagem: Personagem,
  cartaId: string
): { sucesso: boolean; mensagem: string } {
  const qtd = personagem.cartasLivres?.[cartaId] ?? 0;
  if (qtd < 3) {
    return { sucesso: false, mensagem: 'Precisa de 3 cópias livres da mesma carta para fundir.' };
  }
  personagem.cartasLivres[cartaId] = qtd - 3;
  if (personagem.cartasLivres[cartaId] <= 0) {
    delete personagem.cartasLivres[cartaId];
  }
  personagem.cartasBrilhantes = {
    ...(personagem.cartasBrilhantes ?? {}),
    [cartaId]: (personagem.cartasBrilhantes?.[cartaId] ?? 0) + 1,
  };
  return {
    sucesso: true,
    mensagem: 'Carta fundida em versão Brilhante (+50% efeito)!',
  };
}
