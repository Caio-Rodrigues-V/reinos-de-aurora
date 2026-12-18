# Prompt 6B: herói montado por peças (colar no Antigravity)

Objetivo: trocar o herói 16x16 do Ninja Adventure por um personagem montado por peças, com arma, armadura, capacete e capa aparecendo de verdade e animação fluida. Monstros não mudam.

Hoje: desenharAtorNinja (src/ui/art/ninjaArt.ts) desenha o herói e simula equipamento com retângulos (capa por raridade). VisualEquipamentoResumo / obterVisualEquipamentoPersonagem (src/game/data/items.ts) só têm arma, cabecaItemId e capaRaridade. Chamado em src/ui/art/mapRenderer.ts (~769, 889, 1024, 1108).

Peças em public/assets/heroi/. Tabela de pivôs do ChatGPT:
<<<COLE AQUI A TABELA>>>

Referência visual final: docs/visual/referencia-alvo.png (herói Aldren, escala ~70 px de altura na tela em 1366x768, capa e cabelo com movimento).

Faça:
1. src/ui/art/rig/esqueleto.ts: ossos (raiz, tronco, cabeça, braçoFrente, braçoTrás, mãoFrente, pernaFrente, pernaTrás) com pivô, pai e ordem de desenho por vista (frente, lado, costas; esquerda = lado espelhado). Direcao4 de calcularDirecao4 escolhe a vista.
2. src/ui/art/rig/animacoes.ts: animações por keyframes (rotação, deslocamento e escala por osso, com easing): parado (respiração), andar, correr, atacar_corte, atacar_estocada, atacar_arco, conjurar, defender, receber_dano, morrer, comemorar (level up). O ataque é escolhido pelo tipo da arma.
3. src/ui/art/rig/montarHeroi.ts: recebe aparência (pele, cabelo) + equipamento e devolve a lista de camadas por osso. Ordem: braço de trás, perna de trás, capa, tronco+peitoral, perna da frente+botas, cabeça+cabelo+capacete, braço da frente+ombreira, arma na mão da frente (o pixel #FF00FF é o ponto de empunhadura; remova esse pixel ao carregar).
4. Em src/game/data/items.ts, adicione em cada definição de equipamento o campo opcional visual: { sprite: string; camada: 'cabeca'|'tronco'|'pernas'|'pes'|'capa'|'arma'|'escudo'; tipoAtaque?: ... }. Amplie VisualEquipamentoResumo para todos os slots visíveis. Item sem visual usa a peça padrão da classe.
5. desenharHeroiRig(ctx, op) com a mesma assinatura de OpcoesDesenhoNinja (x, y, direcao, anim, tempoSeg, escala, alpha). Troque no mapRenderer só para o herói e outros jogadores. Mantenha desenharAtorNinja como fallback se alguma peça não carregar.
6. Desempenho: cache por (aparência + equipamento + vista + quadro) num OffscreenCanvas, com 12 quadros por animação. Alvo: 60 jogadores na tela a 60 fps. Meça com o painel de debug (src/ui/renderDebug.ts).
7. Pixel art nítida: imageSmoothingEnabled = false e posições arredondadas para pixel inteiro depois da rotação.
8. Ficha e Mochila: mostrar o herói montado (animação parado, girando de vista com setas) com o equipamento atual. Prévia ao passar o mouse num item da mochila.
9. Criação de personagem: escolher pele e cabelo (salvar em personagem.aparencia, com migração em src/game/save.ts para saves antigos).
10. Testes: montarHeroi devolve as camadas na ordem certa para cada vista; item sem visual cai na peça padrão; save antigo migra com aparência padrão.

Commits: "rig: esqueleto e animações", "rig: equipamento visível", "rig: aparência na criação".
