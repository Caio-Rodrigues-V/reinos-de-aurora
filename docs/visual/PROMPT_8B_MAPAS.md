# Prompt 8B: mapas, cidade e NPCs (colar no Antigravity)

> Os arquivos já estão no repo: 15 fundos em public/assets/mapas/ (WebP, convertidos do PNG original para pesar ~0,6 MB cada em vez de ~3 MB), 7 prédios em public/assets/cidade/ e 13 NPCs em public/assets/npcs/. Prévias em docs/visual/previas/.

Pastas: public/assets/mapas/<id>.webp (14 mapas + cidade-aurora.webp, 1536x960), public/assets/cidade/ (prédios e fonte), public/assets/npcs/ (13 NPCs).

Hoje: o fundo dos mapas é montado com tiles 16x16 do Ninja Adventure em obterFundoMapaNinja / obterFundoCidadeNinja (src/ui/art/ninjaArt.ts), configurados em ARTE_MAPAS (src/game/data/arte.ts). O mundo tem 1024x640 (MAPA_LARGURA/MAPA_ALTURA em src/game/combat.ts, grade de 16 px). Prédios da cidade e NPCs ficam em src/game/data/cidade.ts.

Referência visual final: docs/visual/referencia-alvo.png (o mapa bosque-nebuloso deve ficar como ela).

Faça:
0. Câmera: hoje o herói tem 16 px no mundo e o cenário é 1024x640. Para chegar na escala da referência, aumente o zoom da câmera para o herói ocupar ~70 px de altura na tela em 1366x768 (monstros comuns ~1x o herói, chefes ~2x). Ajuste o recorte do fundo conforme o zoom.
1. src/ui/art/cenarios.ts: carregar public/assets/mapas/<id>.webp e desenhar como fundo do mapa escalado para 1024x640 (a imagem é 1536x960). Se não existir, usa o fundo Ninja atual (fallback por mapa).
2. Colisão: crie src/game/data/colisoes/<id>.json com as células bloqueadas da grade (64x40). Comece bloqueando só 2 células de borda. Crie no painel de debug (src/ui/renderDebug.ts) um modo "Editar colisão": clicar/arrastar no mapa marca/desmarca células, mostra a grade por cima e tem botão "Exportar JSON". Os monstros e o herói respeitam as células bloqueadas (pathfinding já existe em src/game/pathfinding.ts).
3. Cidade: fundo cidade-aurora.webp + prédios e fonte desenhados como sprites nas posições de PREDIOS_CIDADE em cidade.ts (ancorados pela base, com ordenação por y para o herói passar atrás/na frente). Ajuste w/h das colisões dos prédios ao novo tamanho.
4. NPCs: trocar o sprite Ninja de cada NPC por public/assets/npcs/npc-<id>.png (64x64) com respiração leve por código (como os monstros). Fallback para o Ninja se faltar.
5. Minimapa e miniatura dos mapas (desenharMiniaturaMapaNinja e janela Mapas) usam a imagem nova reduzida.
6. Remova escurecimento/overlay permanente do mapa se houver; o cenário é o protagonista (guia, seção 1).
7. Teste: todo mapa de maps.ts tem imagem ou cai no fallback; colisão bloqueia movimento numa célula marcada.
Commits: "arte: cenários novos dos mapas", "arte: cidade e prédios novos", "arte: NPCs novos", "debug: editor de colisão".
