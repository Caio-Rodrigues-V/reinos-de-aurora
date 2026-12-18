# Prompt 5B: aplicar o visual Véu Arcano (colar no Antigravity)

Objetivo: trocar a interface inteira do jogo pelo visual "Véu Arcano". Os sprites e tiles do mapa (public/assets/ninja/) não mudam. O mapa continua sendo o protagonista; os cenários dos mockups são só ilustração.

Fontes da verdade (já estão no repo, abra e siga):
- Guia: docs/visual/GUIA_DE_ESTILO_VEU_ARCANO.md (paleta, fontes Lora / Nunito Sans / Roboto Mono, tokens CSS, componentes, layout desktop e mobile, animações, checklist na seção 12).
- Mockups: docs/visual/mockups/01_hud_ficha.jpg (referência principal), 02_mochila, 03_arvore_skills, 04_mercado, 05_login, 06_selecao_personagem, 07_hud_mobile.
- Assets prontos: public/assets/ui/ (moldura 9-slice 128px com corte 32, botões normal/hover/pressionado, slot + 5 bordas de raridade, moldura do retrato, molduras das barras HP/SP/XP, 9 ícones de menu 32x32). Prévia: docs/visual/PREVIA_ASSETS.png.

Faça:
1. Crie src/ui/theme.css com TODOS os tokens da seção 4 do guia. Importe antes de src/ui/styles.css. Carregue as fontes do Google Fonts com font-display: swap.
2. Reescreva src/ui/styles.css usando só essas variáveis. Nenhuma cor ou tamanho solto. Remova regras mortas e a fonte Pixelify Sans dos menus (o guia proíbe fonte pixelizada em texto).
3. Componentes base únicos, usando os PNGs de public/assets/ui: .btn (normal/hover/pressionado/disabled, primário, perigo), .game-window com border-image 9-slice 32, cabeçalho como área de arraste, botão fechar, abas, input, slot de item com overlay de raridade, barras HP/SP/XP com moldura por cima (pointer-events: none), tooltip, toast.
4. Ícones do menu: use mask-image com os icone_menu_*.png para o ícone assumir a cor ativa (accent) e inativa (text-muted).
5. HUD (montarAplicacao em src/ui/renderApp.ts) igual ao 01_hud_ficha: retrato com moldura no canto superior esquerdo, barras, nome do mapa no topo, coroas e minimapa à direita, atalhos de skill embaixo à esquerda, menu de ícones na base. Mantenha ids, data-attributes e handlers; mude só marcação visual e classes.
6. Refaça janela por janela conforme os mockups, um commit por janela: Ficha (renderCharacterSheet.ts), Mochila (renderInventory.ts), Skills (renderSkills.ts), Mercado (renderMarketRanking.ts), Login (renderLogin.ts), Seleção de personagem (renderCharacterSelect.ts), depois Cartas, Mapas, Social, Masmorras, Missões, Configurações e Título no mesmo padrão.
7. Animações da seção 9 do guia (abrir/fechar janela, level up, drop raro, números de dano). Tudo desligado com prefers-reduced-motion.
8. Mobile (07_hud_mobile.jpg, 390px): janelas em tela cheia, menu na base, alvos de toque de 44px.
9. Ícones que ainda não existem (lista da seção 11 do guia): deixe placeholder com data-icone="nome" e registre em docs/visual/icones-faltando.md.
10. Revisão: scripts/screens.mjs com Playwright abre cada janela em 1366x768 e 390x844 e salva PNG em screens/ (no .gitignore). Compare com os mockups e corrija diferenças grandes. Passe pelo checklist da seção 12 do guia.
11. npm run build e npm test passando em cada commit. Prefixo: "ui:".
