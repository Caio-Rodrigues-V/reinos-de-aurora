// Reinos de Aurora — habilidades por classe (dados originais).
// Fonte de verdade para src/game/data/skills.ts. Números são ponto de partida para balancear na Etapa 13.

export type TipoSkill = 'ativa' | 'area' | 'buff' | 'cura' | 'passiva' | 'invocacao';
export type Elemento = 'neutro' | 'fogo' | 'agua' | 'terra' | 'vento' | 'sagrado' | 'sombra' | 'veneno';

export interface SkillDef {
  id: string;
  nome: string;
  classe: string;
  tipo: TipoSkill;
  elemento: Elemento;
  nivelMax: number;
  sp: number;              // custo no nível 1 (sobe +10% por nível)
  recargaSeg: number;      // 0 = sem recarga
  efeito: string;          // texto do tooltip, com valores por nível
  requisitos?: { id: string; nivel: number }[];
}

const s = (
  classe: string, id: string, nome: string, tipo: TipoSkill, elemento: Elemento,
  nivelMax: number, sp: number, recargaSeg: number, efeito: string,
  requisitos?: { id: string; nivel: number }[],
): SkillDef => ({ id, nome, classe, tipo, elemento, nivelMax, sp, recargaSeg, efeito, requisitos });

export const SKILLS: SkillDef[] = [
  // ---------- Aprendiz ----------
  s('aprendiz', 'golpe-decidido', 'Golpe Decidido', 'ativa', 'neutro', 5, 3, 0, 'Dano de 120% +10% por nível.'),
  s('aprendiz', 'curativo-improvisado', 'Curativo Improvisado', 'cura', 'neutro', 5, 3, 4, 'Cura 8 +4 HP por nível.'),
  s('aprendiz', 'folego-de-viajante', 'Fôlego de Viajante', 'passiva', 'neutro', 5, 0, 0, '+2% HP máx. e +1 regeneração de HP por nível.'),

  // ---------- Espadachim (corpo a corpo, tanque) ----------
  s('espadachim', 'lamina-treinada', 'Lâmina Treinada', 'passiva', 'neutro', 10, 0, 0, '+4 ATQ com espadas por nível.'),
  s('espadachim', 'golpe-pesado', 'Golpe Pesado', 'ativa', 'neutro', 10, 8, 0, 'Dano de 150% +20% por nível.'),
  s('espadachim', 'pele-de-ferro', 'Pele de Ferro', 'passiva', 'neutro', 10, 0, 0, '+2% HP máx. e +1 DEF por nível.'),
  s('espadachim', 'grito-de-desafio', 'Grito de Desafio', 'buff', 'neutro', 5, 10, 8, 'Atrai até 1 +1 por nível monstros próximos e reduz a DEF deles em 5% por nível por 10s.'),
  s('espadachim', 'explosao-de-aco', 'Explosão de Aço', 'area', 'fogo', 10, 15, 3, 'Dano de fogo em área 3x3 de 200% +25% por nível.', [{ id: 'golpe-pesado', nivel: 5 }]),
  s('espadachim', 'folego-de-batalha', 'Fôlego de Batalha', 'passiva', 'neutro', 5, 0, 0, 'Regenera HP também em combate: 1% do HP máx. a cada 10s por nível.', [{ id: 'pele-de-ferro', nivel: 3 }]),

  // ---------- Arcanista (magia elemental) ----------
  s('arcanista', 'seta-de-brasa', 'Seta de Brasa', 'ativa', 'fogo', 10, 6, 0, '1 projétil por nível, cada um com 100% de ATQ mágico.'),
  s('arcanista', 'lanca-de-gelo', 'Lança de Gelo', 'ativa', 'agua', 10, 8, 0, '160% +10% de ATQ mágico por nível. 3% por nível de congelar por 3s.'),
  s('arcanista', 'estaca-de-terra', 'Estaca de Terra', 'ativa', 'terra', 10, 8, 0, '3 golpes de 60% +8% de ATQ mágico por nível. Chance de atordoar.'),
  s('arcanista', 'raio-curto', 'Raio Curto', 'ativa', 'vento', 10, 9, 0, '1 golpe por 2 níveis, cada um com 90% de ATQ mágico.'),
  s('arcanista', 'mente-serena', 'Mente Serena', 'passiva', 'neutro', 10, 0, 0, '+3 regeneração de SP a cada 10s por nível.'),
  s('arcanista', 'escudo-arcano', 'Escudo Arcano', 'buff', 'neutro', 5, 20, 30, 'Absorve dano igual a 40% +10% do ATQ mágico por nível. Dura 30s.', [{ id: 'mente-serena', nivel: 3 }]),
  s('arcanista', 'chuva-de-brasas', 'Chuva de Brasas', 'area', 'fogo', 10, 25, 5, 'Área 5x5: 3 ondas de 80% +10% de ATQ mágico por nível.', [{ id: 'seta-de-brasa', nivel: 5 }]),

  // ---------- Batedor (arco, DES) ----------
  s('batedor', 'olho-de-lince', 'Olho de Lince', 'passiva', 'neutro', 10, 0, 0, '+1 precisão e +1 DES por nível. Nível 10: +1 de alcance.'),
  s('batedor', 'disparo-duplo', 'Disparo Duplo', 'ativa', 'neutro', 10, 10, 0, '2 flechas, cada uma com 100% +10% de ATQ por nível.'),
  s('batedor', 'foco-do-batedor', 'Foco do Batedor', 'buff', 'neutro', 10, 15, 60, '+1 AGI e +1 DES por nível por 60s.'),
  s('batedor', 'passo-leve', 'Passo Leve', 'passiva', 'neutro', 10, 0, 0, '+2 esquiva por nível.'),
  s('batedor', 'armadilha-de-espinhos', 'Armadilha de Espinhos', 'ativa', 'terra', 5, 10, 4, 'Prende o alvo por 1s +0,5s por nível e causa 100% de dano de terra.'),
  s('batedor', 'chuva-de-flechas', 'Chuva de Flechas', 'area', 'neutro', 10, 15, 2, 'Área 3x3: 80% +20% de ATQ por nível.', [{ id: 'disparo-duplo', nivel: 5 }]),

  // ---------- Trapaceiro (adaga, crítico, roubo) ----------
  s('trapaceiro', 'maos-leves', 'Mãos Leves', 'passiva', 'neutro', 10, 0, 0, '1% por nível de roubar um drop extra ao golpear.'),
  s('trapaceiro', 'esquiva-agil', 'Esquiva Ágil', 'passiva', 'neutro', 10, 0, 0, '+3 esquiva por nível.'),
  s('trapaceiro', 'golpe-duplo', 'Golpe Duplo', 'passiva', 'neutro', 10, 0, 0, '5% por nível de atacar 2 vezes com adaga.'),
  s('trapaceiro', 'golpe-furtivo', 'Golpe Furtivo', 'ativa', 'neutro', 10, 8, 2, 'Dano de 130% +15% por nível, sempre acerta.'),
  s('trapaceiro', 'lamina-envenenada', 'Lâmina Envenenada', 'buff', 'veneno', 5, 12, 60, 'Ataques viram veneno e causam 2% +1% do HP do alvo por nível em 5s.', [{ id: 'golpe-furtivo', nivel: 3 }]),
  s('trapaceiro', 'sumir-nas-sombras', 'Sumir nas Sombras', 'buff', 'sombra', 5, 15, 20, 'Fica oculto por 2s +1s por nível. Monstros perdem o alvo.', [{ id: 'esquiva-agil', nivel: 5 }]),

  // ---------- Clérigo (suporte, sagrado) ----------
  s('clerigo', 'cura', 'Cura', 'cura', 'sagrado', 10, 10, 0, 'Cura (nível base + INT) x (4 + 4 x nível) / 8.'),
  s('clerigo', 'bencao', 'Bênção', 'buff', 'sagrado', 10, 20, 0, '+1 FOR, INT e DES por nível por 240s.'),
  s('clerigo', 'passo-celeste', 'Passo Celeste', 'buff', 'sagrado', 10, 18, 0, '+1 AGI por nível e +10% de velocidade por 240s.'),
  s('clerigo', 'luz-sagrada', 'Luz Sagrada', 'ativa', 'sagrado', 10, 12, 0, '125% +15% de ATQ mágico por nível. Dano dobrado em monstros de sombra.'),
  s('clerigo', 'barreira-de-luz', 'Barreira de Luz', 'buff', 'sagrado', 5, 25, 20, 'Bloqueia os próximos 1 +1 por nível golpes.', [{ id: 'bencao', nivel: 5 }]),
  s('clerigo', 'fe-inabalavel', 'Fé Inabalável', 'passiva', 'neutro', 10, 0, 0, '+2% SP máx. e +2 regeneração de SP por nível.'),

  // ---------- Mercador (economia) ----------
  s('mercador', 'pechincha', 'Pechincha', 'passiva', 'neutro', 10, 0, 0, 'Compra na loja 2% mais barato por nível.'),
  s('mercador', 'labia', 'Lábia', 'passiva', 'neutro', 10, 0, 0, 'Vende na loja 2% mais caro por nível.'),
  s('mercador', 'mochila-reforcada', 'Mochila Reforçada', 'passiva', 'neutro', 10, 0, 0, '+200 de peso máximo por nível.'),
  s('mercador', 'faro-de-lucro', 'Faro de Lucro', 'passiva', 'neutro', 10, 0, 0, '+3% Coroas dos monstros por nível.'),
  s('mercador', 'arremesso-de-moedas', 'Arremesso de Moedas', 'ativa', 'neutro', 10, 5, 0, 'Gasta 10 x nível Coroas e causa dano igual ao dobro disso, ignora DEF.', [{ id: 'faro-de-lucro', nivel: 3 }]),
  s('mercador', 'carrinho-de-guerra', 'Carrinho de Guerra', 'area', 'neutro', 10, 12, 2, 'Área 3x3: 100% +10% de ATQ por nível +1% por 100 de peso carregado.', [{ id: 'mochila-reforcada', nivel: 5 }]),

  // ========== 2ª classe (mantém as da 1ª) ==========
  s('paladino', 'escudo-devoto', 'Escudo Devoto', 'buff', 'sagrado', 10, 20, 60, 'Reflete 3% +2% por nível do dano corpo a corpo recebido.'),
  s('paladino', 'martelo-da-aurora', 'Martelo da Aurora', 'area', 'sagrado', 10, 25, 4, 'Área 3x3: 250% +30% de dano sagrado por nível.'),
  s('paladino', 'guarda-sagrada', 'Guarda Sagrada', 'buff', 'sagrado', 5, 30, 90, 'Grupo recebe 5% +3% por nível menos dano por 60s.'),

  s('berserker', 'furia-rubra', 'Fúria Rubra', 'buff', 'fogo', 10, 25, 60, '+5% ATQ por nível e -2% DEF por nível por 30s.'),
  s('berserker', 'ciclone-de-aco', 'Ciclone de Aço', 'area', 'neutro', 10, 20, 2, 'Gira atingindo tudo em 3x3: 4 golpes de 70% +10% por nível.'),
  s('berserker', 'sede-de-sangue', 'Sede de Sangue', 'passiva', 'neutro', 10, 0, 0, 'Recupera 0,5% por nível do dano causado como HP.'),

  s('elementalista', 'tempestade-ignea', 'Tempestade Ígnea', 'area', 'fogo', 10, 40, 6, 'Área 5x5: 5 ondas de 90% +12% de ATQ mágico por nível.'),
  s('elementalista', 'nevasca', 'Nevasca', 'area', 'agua', 10, 45, 8, 'Área 7x7: 4 ondas de 100% por nível de ATQ mágico. Congela.'),
  s('elementalista', 'afinidade-elemental', 'Afinidade Elemental', 'passiva', 'neutro', 10, 0, 0, '+3% por nível de dano com fogo, água, terra e vento.'),

  s('sabio', 'conjuracao-rapida', 'Conjuração Rápida', 'buff', 'neutro', 10, 30, 60, 'Magias saem 4% por nível mais rápido por 60s.'),
  s('sabio', 'campo-elemental', 'Campo Elemental', 'area', 'neutro', 5, 40, 30, 'Marca o chão 5x5 com um elemento: +10% por nível de dano desse elemento ali.'),
  s('sabio', 'dissipar', 'Dissipar', 'ativa', 'neutro', 5, 20, 5, 'Remove 1 buff por nível do alvo e causa 150% de ATQ mágico.'),

  s('cacador', 'falcao-companheiro', 'Falcão Companheiro', 'invocacao', 'vento', 10, 0, 0, 'Falcão ataca sozinho: 3% por nível de chance de dano extra (DES x 2).'),
  s('cacador', 'tiro-perfurante', 'Tiro Perfurante', 'ativa', 'neutro', 10, 18, 1, 'Atravessa a linha: 200% +25% por nível.'),
  s('cacador', 'armadilha-explosiva', 'Armadilha Explosiva', 'area', 'fogo', 5, 15, 3, 'Área 3x3: 100% +100% de dano de fogo por nível.'),

  s('menestrel', 'cancao-de-vigor', 'Canção de Vigor', 'buff', 'neutro', 10, 30, 0, 'Aura: grupo regenera 1% do HP máx. por nível a cada 5s.'),
  s('menestrel', 'balada-veloz', 'Balada Veloz', 'buff', 'vento', 10, 30, 0, 'Aura: +2% de velocidade de ataque do grupo por nível.'),
  s('menestrel', 'nota-dissonante', 'Nota Dissonante', 'area', 'neutro', 10, 20, 2, 'Área 5x5: 120% +15% por nível, ignora esquiva.'),

  s('sombra', 'execucao', 'Execução', 'ativa', 'sombra', 10, 30, 6, '300% +40% por nível. Dobra contra alvos com menos de 30% de HP.'),
  s('sombra', 'laminas-gemeas', 'Lâminas Gêmeas', 'passiva', 'neutro', 5, 0, 0, 'Permite adaga na mão esquerda com 50% +10% por nível de dano.'),
  s('sombra', 'manto-da-noite', 'Manto da Noite', 'passiva', 'sombra', 10, 0, 0, '+1 crítico por nível. Críticos ignoram 2% de DEF por nível.'),

  s('saqueador', 'roubo-de-coroas', 'Roubo de Coroas', 'ativa', 'neutro', 10, 10, 0, 'Ataque que rouba Coroas: 1 x nível do monstro x nível da skill.'),
  s('saqueador', 'despojar', 'Despojar', 'ativa', 'neutro', 5, 15, 5, 'Remove a armadura do alvo: -10% DEF por nível por 15s.'),
  s('saqueador', 'bolsos-fundos', 'Bolsos Fundos', 'passiva', 'neutro', 10, 0, 0, '+2% chance de drop por nível.'),

  s('sacerdote', 'santuario', 'Santuário', 'area', 'sagrado', 10, 40, 10, 'Área 5x5: cura 50 +30 HP por nível a cada segundo por 10s.'),
  s('sacerdote', 'ressurgir', 'Ressurgir', 'cura', 'sagrado', 4, 60, 30, 'Revive um aliado com 10% +20% de HP por nível.'),
  s('sacerdote', 'exorcismo', 'Exorcismo', 'area', 'sagrado', 10, 40, 6, 'Área 5x5: 400% +40% sagrado por nível contra sombra; metade nos outros.'),

  s('monge', 'esferas-de-chi', 'Esferas de Chi', 'buff', 'neutro', 5, 8, 0, 'Cria 1 esfera (máx. 1 por nível). Cada esfera dá +3 ATQ.'),
  s('monge', 'punhos-em-sequencia', 'Punhos em Sequência', 'passiva', 'neutro', 10, 0, 0, '3% por nível de dar um combo de 3 golpes.'),
  s('monge', 'golpe-do-dragao-interior', 'Golpe do Dragão Interior', 'ativa', 'neutro', 5, 50, 10, 'Gasta todas as esferas: 400% +200% por esfera, ignora DEF.', [{ id: 'esferas-de-chi', nivel: 5 }]),

  s('ferreiro', 'forja', 'Forja', 'passiva', 'neutro', 10, 0, 0, 'Cria armas de minérios. +5% de sucesso no refino por nível.'),
  s('ferreiro', 'tempera', 'Têmpera', 'buff', 'fogo', 5, 30, 60, 'Grupo ganha +5% ATQ por nível por 60s.'),
  s('ferreiro', 'martelada-atordoante', 'Martelada Atordoante', 'area', 'terra', 5, 15, 4, 'Área 5x5: atordoa 2s com 20% +10% por nível de chance.'),

  s('alquimista', 'preparar-pocoes', 'Preparar Poções', 'passiva', 'neutro', 10, 0, 0, 'Cria poções com ervas dos monstros. +4% de sucesso por nível.'),
  s('alquimista', 'bomba-acida', 'Bomba Ácida', 'ativa', 'veneno', 10, 18, 2, '150% +20% por nível. Reduz a DEF do alvo.'),
  s('alquimista', 'golem-de-bolso', 'Golem de Bolso', 'invocacao', 'terra', 5, 50, 0, 'Invoca um ajudante que luta junto e segura 1 monstro.'),

  // ========== Transcendidas (1 skill marcante cada) ==========
  s('guardiao-celeste', 'juizo-estelar', 'Juízo Estelar', 'area', 'sagrado', 5, 80, 20, 'Estrelas caem em 7x7: 800% +200% por nível. Converte 10% do HP perdido em dano.'),
  s('lorde-carmesim', 'ira-sem-fim', 'Ira Sem Fim', 'buff', 'fogo', 5, 60, 120, '+100% velocidade de ataque e HP não cai abaixo de 1 por 5s +1s por nível.'),
  s('arquimago-prismatico', 'cometa-prismatico', 'Cometa Prismático', 'area', 'neutro', 5, 120, 30, 'Área 9x9 que usa o elemento mais forte contra o alvo: 1000% +300% por nível.'),
  s('oraculo-arcano', 'reescrever-o-campo', 'Reescrever o Campo', 'area', 'neutro', 5, 90, 60, 'Por 20s, toda magia do grupo no campo sai sem custo de SP.'),
  s('patrulheiro-estelar', 'flecha-cadente', 'Flecha Cadente', 'area', 'vento', 5, 70, 10, 'Chuva de 10 flechas em 7x7, 200% +50% por nível cada.'),
  s('bardo-da-aurora', 'sinfonia-do-amanhecer', 'Sinfonia do Amanhecer', 'buff', 'sagrado', 5, 100, 180, 'Grupo: +20% de todos os atributos e cura total.'),
  s('lamina-do-eclipse', 'eclipse-total', 'Eclipse Total', 'ativa', 'sombra', 5, 80, 15, '12 cortes de 150% +30% por nível, todos críticos.'),
  s('barao-das-sombras', 'golpe-do-seculo', 'Golpe do Século', 'ativa', 'sombra', 5, 50, 60, 'Garante um drop raro do alvo com 10% +5% por nível de chance.'),
  s('arauto-da-luz', 'milagre', 'Milagre', 'cura', 'sagrado', 5, 150, 300, 'Revive e cura todo o grupo. Imunidade a dano por 2s +1s por nível.'),
  s('asceta-celeste', 'mil-punhos', 'Mil Punhos', 'ativa', 'neutro', 5, 70, 12, '20 golpes rápidos de 60% +15% por nível, ignora DEF.'),
  s('mestre-forjador', 'forja-estelar', 'Forja Estelar', 'passiva', 'fogo', 5, 0, 0, 'Pode refinar até +12 e forjar armas com 1 slot extra.'),
  s('grande-transmutador', 'grande-transmutacao', 'Grande Transmutação', 'ativa', 'neutro', 5, 60, 60, 'Transforma 10 materiais comuns em 1 raro (20% +15% por nível).'),
];

// Caminho de classes (para a árvore e as provas de troca de classe)
export const CAMINHO: Record<string, { segunda: [string, string]; transcendida: Record<string, string> }> = {
  espadachim: { segunda: ['paladino', 'berserker'], transcendida: { paladino: 'guardiao-celeste', berserker: 'lorde-carmesim' } },
  arcanista: { segunda: ['elementalista', 'sabio'], transcendida: { elementalista: 'arquimago-prismatico', sabio: 'oraculo-arcano' } },
  batedor: { segunda: ['cacador', 'menestrel'], transcendida: { cacador: 'patrulheiro-estelar', menestrel: 'bardo-da-aurora' } },
  trapaceiro: { segunda: ['sombra', 'saqueador'], transcendida: { sombra: 'lamina-do-eclipse', saqueador: 'barao-das-sombras' } },
  clerigo: { segunda: ['sacerdote', 'monge'], transcendida: { sacerdote: 'arauto-da-luz', monge: 'asceta-celeste' } },
  mercador: { segunda: ['ferreiro', 'alquimista'], transcendida: { ferreiro: 'mestre-forjador', alquimista: 'grande-transmutador' } },
};

// Cor de cada elemento (ícones das skills e números de dano)
export const COR_ELEMENTO: Record<Elemento, string> = {
  neutro: '#d3d8e2', fogo: '#f59e3d', agua: '#6fd8f7', terra: '#b07a4c',
  vento: '#8fdc5a', sagrado: '#ffd75e', sombra: '#b57cf0', veneno: '#ff94bd',
};
