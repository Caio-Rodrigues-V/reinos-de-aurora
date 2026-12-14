export type ProfissaoCraftId = 'forja' | 'costura' | 'joalheria';

export interface ReceitaCraft {
  id: string;
  profissao: ProfissaoCraftId;
  nivelMinimo: number;
  resultadoItemId: string;
  materiais: Array<{ itemId: string; quantidade: number }>;
  custoCoroas: number;
  tempoSegundos: number;
  xp: number;
  requerProjeto?: string;
}

export const RECEITAS_CRAFT: ReceitaCraft[] = [
  // === Faixa 1–10 (Campos de Aurora) ===
  {
    id: 'craft-espada-viajante',
    profissao: 'forja',
    nivelMinimo: 1,
    resultadoItemId: 'espada-viajante',
    materiais: [
      { itemId: 'casca-aspera', quantidade: 4 },
      { itemId: 'gota-gelada', quantidade: 4 },
    ],
    custoCoroas: 80,
    tempoSegundos: 6,
    xp: 25,
  },
  {
    id: 'craft-adaga-lixa',
    profissao: 'forja',
    nivelMinimo: 2,
    resultadoItemId: 'adaga-lixa',
    materiais: [
      { itemId: 'casca-aspera', quantidade: 6 },
      { itemId: 'esporo-doce', quantidade: 4 },
    ],
    custoCoroas: 140,
    tempoSegundos: 8,
    xp: 35,
  },
  {
    id: 'craft-tunica-simples',
    profissao: 'costura',
    nivelMinimo: 1,
    resultadoItemId: 'tunica-simples',
    materiais: [
      { itemId: 'esporo-doce', quantidade: 5 },
      { itemId: 'gota-gelada', quantidade: 3 },
    ],
    custoCoroas: 75,
    tempoSegundos: 6,
    xp: 25,
  },
  {
    id: 'craft-capa-viagem',
    profissao: 'costura',
    nivelMinimo: 2,
    resultadoItemId: 'capa-viagem',
    materiais: [
      { itemId: 'gota-gelada', quantidade: 6 },
      { itemId: 'esporo-doce', quantidade: 4 },
    ],
    custoCoroas: 95,
    tempoSegundos: 7,
    xp: 30,
  },
  {
    id: 'craft-botas-couro',
    profissao: 'costura',
    nivelMinimo: 3,
    resultadoItemId: 'botas-couro',
    materiais: [
      { itemId: 'casca-aspera', quantidade: 5 },
      { itemId: 'esporo-doce', quantidade: 5 },
    ],
    custoCoroas: 110,
    tempoSegundos: 8,
    xp: 35,
  },
  {
    id: 'craft-anel-cobre',
    profissao: 'joalheria',
    nivelMinimo: 1,
    resultadoItemId: 'anel-cobre',
    materiais: [
      { itemId: 'gota-gelada', quantidade: 6 },
      { itemId: 'casca-aspera', quantidade: 3 },
    ],
    custoCoroas: 120,
    tempoSegundos: 8,
    xp: 35,
  },

  // === Faixa 10–25 (Bosque Nebuloso & Ruínas de Solis) ===
  {
    id: 'craft-escudo-pedra',
    profissao: 'forja',
    nivelMinimo: 6,
    resultadoItemId: 'escudo-pedra',
    materiais: [
      { itemId: 'nucleo-argila', quantidade: 5 },
      { itemId: 'minerio-forja', quantidade: 2 },
    ],
    custoCoroas: 450,
    tempoSegundos: 12,
    xp: 60,
  },
  {
    id: 'craft-lamina-solis',
    profissao: 'forja',
    nivelMinimo: 8,
    resultadoItemId: 'lamina-solis',
    materiais: [
      { itemId: 'engrenagem-antiga', quantidade: 6 },
      { itemId: 'minerio-forja', quantidade: 3 },
    ],
    custoCoroas: 750,
    tempoSegundos: 15,
    xp: 85,
  },
  {
    id: 'craft-couro-leve',
    profissao: 'costura',
    nivelMinimo: 5,
    resultadoItemId: 'couro-leve',
    materiais: [
      { itemId: 'presa-cinza', quantidade: 6 },
      { itemId: 'ferrao-quente', quantidade: 4 },
    ],
    custoCoroas: 320,
    tempoSegundos: 10,
    xp: 50,
  },
  {
    id: 'craft-bota-lobo',
    profissao: 'costura',
    nivelMinimo: 7,
    resultadoItemId: 'bota-lobo',
    materiais: [
      { itemId: 'presa-cinza', quantidade: 8 },
      { itemId: 'po-luminoso', quantidade: 5 },
    ],
    custoCoroas: 480,
    tempoSegundos: 12,
    xp: 65,
  },
  {
    id: 'craft-anel-musgo',
    profissao: 'joalheria',
    nivelMinimo: 5,
    resultadoItemId: 'anel-musgo',
    materiais: [
      { itemId: 'po-luminoso', quantidade: 6 },
      { itemId: 'asa-rubi', quantidade: 4 },
    ],
    custoCoroas: 380,
    tempoSegundos: 12,
    xp: 55,
  },
  {
    id: 'craft-amuleto-prisma',
    profissao: 'joalheria',
    nivelMinimo: 9,
    resultadoItemId: 'amuleto-prisma',
    materiais: [
      { itemId: 'cristal-menor', quantidade: 6 },
      { itemId: 'asa-rubi', quantidade: 5 },
    ],
    custoCoroas: 680,
    tempoSegundos: 14,
    xp: 80,
  },

  // === Faixa 25–45 (Ruínas / Desfiladeiro da Bruma) ===
  {
    id: 'craft-espada-vazia',
    profissao: 'forja',
    nivelMinimo: 12,
    resultadoItemId: 'espada-vazia',
    materiais: [
      { itemId: 'elmo-partido', quantidade: 8 },
      { itemId: 'minerio-forja', quantidade: 4 },
    ],
    custoCoroas: 1400,
    tempoSegundos: 18,
    xp: 120,
  },
  {
    id: 'craft-elmo-carapaca',
    profissao: 'forja',
    nivelMinimo: 14,
    resultadoItemId: 'elmo-carapaca',
    materiais: [
      { itemId: 'nucleo-carapaca', quantidade: 5 },
      { itemId: 'escama-cinza', quantidade: 8 },
    ],
    custoCoroas: 1650,
    tempoSegundos: 20,
    xp: 140,
  },
  {
    id: 'craft-armadura-solis-set',
    profissao: 'forja',
    nivelMinimo: 15,
    resultadoItemId: 'armadura-solis-set',
    materiais: [
      { itemId: 'nucleo-argila', quantidade: 8 },
      { itemId: 'engrenagem-antiga', quantidade: 8 },
      { itemId: 'minerio-forja', quantidade: 4 },
    ],
    custoCoroas: 1900,
    tempoSegundos: 22,
    xp: 160,
  },
  {
    id: 'craft-manto-bruma',
    profissao: 'costura',
    nivelMinimo: 12,
    resultadoItemId: 'manto-bruma',
    materiais: [
      { itemId: 'escama-cinza', quantidade: 8 },
      { itemId: 'nucleo-nevoa', quantidade: 5 },
    ],
    custoCoroas: 1250,
    tempoSegundos: 18,
    xp: 115,
  },
  {
    id: 'craft-elmo-bruma-set',
    profissao: 'costura',
    nivelMinimo: 15,
    resultadoItemId: 'elmo-bruma-set',
    materiais: [
      { itemId: 'escama-cinza', quantidade: 10 },
      { itemId: 'prisma-aurora', quantidade: 5 },
    ],
    custoCoroas: 1700,
    tempoSegundos: 20,
    xp: 145,
  },
  {
    id: 'craft-espada-solis-epica',
    profissao: 'forja',
    nivelMinimo: 16,
    resultadoItemId: 'espada-solis-epica',
    materiais: [
      { itemId: 'coracao-solis', quantidade: 2 },
      { itemId: 'engrenagem-antiga', quantidade: 10 },
      { itemId: 'minerio-brilhante', quantidade: 2 },
    ],
    custoCoroas: 3200,
    tempoSegundos: 30,
    xp: 220,
    requerProjeto: 'projeto-espada-solis',
  },

  // === Faixa 45–70 (Pântano, Dunas de Âmbar, Cidadela de Vidro) ===
  {
    id: 'craft-escudo-brejo-set',
    profissao: 'forja',
    nivelMinimo: 20,
    resultadoItemId: 'escudo-brejo-set',
    materiais: [
      { itemId: 'pele-brejo', quantidade: 8 },
      { itemId: 'muco-prata', quantidade: 8 },
    ],
    custoCoroas: 2800,
    tempoSegundos: 24,
    xp: 190,
  },
  {
    id: 'craft-escudo-dunas-epico',
    profissao: 'forja',
    nivelMinimo: 24,
    resultadoItemId: 'escudo-dunas-epico',
    materiais: [
      { itemId: 'escama-ambar', quantidade: 10 },
      { itemId: 'coracao-dunas', quantidade: 2 },
      { itemId: 'minerio-brilhante', quantidade: 3 },
    ],
    custoCoroas: 4500,
    tempoSegundos: 28,
    xp: 260,
  },
  {
    id: 'craft-capa-brejo-set',
    profissao: 'costura',
    nivelMinimo: 19,
    resultadoItemId: 'capa-brejo-set',
    materiais: [
      { itemId: 'veu-cinza', quantidade: 8 },
      { itemId: 'pele-brejo', quantidade: 6 },
    ],
    custoCoroas: 2400,
    tempoSegundos: 22,
    xp: 175,
  },
  {
    id: 'craft-botas-bruma-epica',
    profissao: 'costura',
    nivelMinimo: 20,
    resultadoItemId: 'botas-bruma-epica',
    materiais: [
      { itemId: 'cristal-bruma', quantidade: 2 },
      { itemId: 'escama-cinza', quantidade: 12 },
      { itemId: 'minerio-brilhante', quantidade: 2 },
    ],
    custoCoroas: 3600,
    tempoSegundos: 30,
    xp: 240,
    requerProjeto: 'projeto-botas-bruma',
  },
  {
    id: 'craft-anel-brejo-epico',
    profissao: 'joalheria',
    nivelMinimo: 22,
    resultadoItemId: 'anel-brejo-epico',
    materiais: [
      { itemId: 'coroa-brejo', quantidade: 2 },
      { itemId: 'veneno-duna', quantidade: 8 },
      { itemId: 'minerio-brilhante', quantidade: 2 },
    ],
    custoCoroas: 4200,
    tempoSegundos: 32,
    xp: 270,
    requerProjeto: 'projeto-anel-brejo',
  },
  {
    id: 'craft-lamina-cristal-set',
    profissao: 'joalheria',
    nivelMinimo: 26,
    resultadoItemId: 'lamina-cristal-set',
    materiais: [
      { itemId: 'lasca-vidro', quantidade: 10 },
      { itemId: 'pluma-cristal', quantidade: 8 },
      { itemId: 'fragmento-espelho', quantidade: 6 },
    ],
    custoCoroas: 5200,
    tempoSegundos: 30,
    xp: 290,
  },

  // === Faixa 70–99 (Catacumbas, Forja Vulcânica, Pico Estelar) ===
  {
    id: 'craft-armadura-vidro-epica',
    profissao: 'forja',
    nivelMinimo: 28,
    resultadoItemId: 'armadura-vidro-epica',
    materiais: [
      { itemId: 'lamina-espelho-boss', quantidade: 2 },
      { itemId: 'lasca-vidro', quantidade: 12 },
      { itemId: 'minerio-brilhante', quantidade: 4 },
    ],
    custoCoroas: 6800,
    tempoSegundos: 36,
    xp: 340,
    requerProjeto: 'projeto-armadura-vidro',
  },
  {
    id: 'craft-cajado-catacumba-epico',
    profissao: 'joalheria',
    nivelMinimo: 30,
    resultadoItemId: 'cajado-catacumba-epico',
    materiais: [
      { itemId: 'alma-catacumba-boss', quantidade: 2 },
      { itemId: 'ectoplasma-azul', quantidade: 10 },
      { itemId: 'osso-antigo', quantidade: 10 },
    ],
    custoCoroas: 7500,
    tempoSegundos: 36,
    xp: 360,
  },
  {
    id: 'craft-armadura-vulcao-set',
    profissao: 'forja',
    nivelMinimo: 34,
    resultadoItemId: 'armadura-vulcao-set',
    materiais: [
      { itemId: 'brasa-eterna', quantidade: 12 },
      { itemId: 'nucleo-magma', quantidade: 10 },
      { itemId: 'teia-brasa', quantidade: 8 },
    ],
    custoCoroas: 8800,
    tempoSegundos: 40,
    xp: 410,
  },
  {
    id: 'craft-manto-vulcao-set',
    profissao: 'costura',
    nivelMinimo: 34,
    resultadoItemId: 'manto-vulcao-set',
    materiais: [
      { itemId: 'teia-brasa', quantidade: 12 },
      { itemId: 'brasa-eterna', quantidade: 8 },
    ],
    custoCoroas: 8200,
    tempoSegundos: 38,
    xp: 390,
  },
  {
    id: 'craft-machado-vulcao-epico',
    profissao: 'forja',
    nivelMinimo: 38,
    resultadoItemId: 'machado-vulcao-epico',
    materiais: [
      { itemId: 'alma-forja', quantidade: 2 },
      { itemId: 'nucleo-magma', quantidade: 12 },
      { itemId: 'minerio-brilhante', quantidade: 5 },
    ],
    custoCoroas: 11000,
    tempoSegundos: 45,
    xp: 480,
    requerProjeto: 'projeto-machado-vulcao',
  },
  {
    id: 'craft-manto-estelar-set',
    profissao: 'costura',
    nivelMinimo: 40,
    resultadoItemId: 'manto-estelar-set',
    materiais: [
      { itemId: 'pena-estelar', quantidade: 12 },
      { itemId: 'escama-aurora', quantidade: 10 },
    ],
    custoCoroas: 12500,
    tempoSegundos: 45,
    xp: 520,
  },
  {
    id: 'craft-coroa-estelar-epica',
    profissao: 'joalheria',
    nivelMinimo: 42,
    resultadoItemId: 'coroa-estelar-epica',
    materiais: [
      { itemId: 'essencia-estelar-boss', quantidade: 2 },
      { itemId: 'coracao-astral', quantidade: 12 },
      { itemId: 'minerio-brilhante', quantidade: 6 },
    ],
    custoCoroas: 16000,
    tempoSegundos: 60,
    xp: 650,
    requerProjeto: 'projeto-coroa-estelar',
  },
];

export function buscarReceitaCraft(id: string): ReceitaCraft | undefined {
  return RECEITAS_CRAFT.find((r) => r.id === id);
}
