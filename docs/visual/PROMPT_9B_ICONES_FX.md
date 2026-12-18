# Prompt 9B: ícones, skills, mascotes, montarias e efeitos novos (colar no Antigravity)

Pastas (os PNGs do ChatGPT, nome = id):
- public/assets/icones/itens/<id>.png (64x64)
- public/assets/icones/skills/<id>.png (64x64)
- public/assets/pets/<id>.png (48x48) e public/assets/pets/icone-<id>.png (64x64)
- public/assets/montarias/<id>.png (96x96, pixel #FF00FF = quadril do herói) e icone-<id>.png
- public/assets/fx/fx-<nome>.png (tiras de 6 quadros de 64x64; fx-explosao e fx-levelup com quadros de 128x128)

Hoje: ICONE_ITEM (src/game/data/itemIcones.ts) e ICONE_SKILL (src/game/data/skillIcones.ts) apontam para /assets/ninja/; ARTE_FX e ICONES_HUD_NINJA em src/game/data/arte.ts; mascotes/montarias em src/game/pets.ts; efeitos desenhados em desenharFxNinja (src/ui/art/ninjaArt.ts).

Faça:
1. ICONE_ITEM e ICONE_SKILL passam a apontar para as pastas novas. Crie obterIconeItem(id) / obterIconeSkill(id) que usam o PNG novo e caem no Ninja antigo se o arquivo não existir (verifique uma vez no carregamento com Image.onerror e guarde em cache).
2. Ícones aparecem em 32x32 (e 48x48 na hotbar) com image-rendering: pixelated; borda de raridade continua vindo do overlay ui_borda_*.png.
3. Mascotes: sprite novo seguindo o herói, com a mesma animação procedural dos monstros (respiração, pulinhos, flutuar se voador). Ícone novo na janela de mascotes.
4. Montarias: desenhar a montaria e o herói por cima, alinhando o quadril do herói ao pixel magenta (remova o pixel ao carregar). Balanço leve ao andar.
5. Efeitos: novo src/ui/art/fx.ts que toca as tiras (6 quadros, ~60 ms por quadro, loop nos fx-loot-* e fx-portal), com blend 'lighter' nos brilhos. Mapeie: ataque básico → fx-corte (crítico → fx-corte-critico), skill por elemento → fx-<elemento>, área → fx-explosao, cura/buff/debuff, level up → fx-levelup, drop no chão → fx-loot-<raridade>, morte de monstro → fx-fumaca. Fallback para desenharFxNinja.
6. Remova referências restantes a /assets/ninja/ que já tenham substituto (deixe uma lista em docs/visual/ninja-restante.md do que ainda usa o pack antigo).
7. Teste: todo id de ICONE_ITEM e ICONE_SKILL tem PNG novo (teste lista os que faltam sem quebrar o build).
Commits: "arte: ícones de itens e skills", "arte: mascotes e montarias", "arte: efeitos visuais".
