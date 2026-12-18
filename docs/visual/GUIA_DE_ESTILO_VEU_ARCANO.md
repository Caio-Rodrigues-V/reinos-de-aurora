# REINOS DE AURORA — VÉU ARCANO
## Guia de estilo v1.0 · Etapa 5A

**Direção aprovada:** Véu Arcano (proposta B).
**Escopo:** identidade visual, layout, componentes e especificações de assets. Não é implementação do código do jogo.
**Referência primária:** `mockups/01_hud_ficha.jpg`. Os demais mockups mostram variações da mesma interface.

## 1. Conceito e linguagem visual

Fantasia sombria mística, com navegação elegante e legível sobre mapas em pixel art 16×16. Painéis em azul-noite/transparência mínima; prata fria em molduras facetadas; ciano elétrico para ações positivas, foco e seleção; violeta para magia e ornamentação. Usar marfim frio no texto. O mapa é o protagonista e não deve ser escurecido permanentemente nem substituído pelos cenários conceituais.

- Preferir geometria angular: cantos chanfrados a 45°, traços finos, losangos e pequenos sigilos. Ornamentação somente nas bordas, cabeçalhos e pontos de transição.
- Painéis sólidos o bastante para manter a informação legível, mesmo sobre mapa claro; opacidade entre 94% e 98%.
- Brilho ciano reservado a ações e seleção; brilho violeta reservado a magia/raridade épica. Não aplicar neon em todos os elementos.
- Ícones de interface: traço prata/lavanda sobre fundo transparente; itens e habilidades: pixel art colorida com silhuetas legíveis.
- Não utilizar imagens de texto, números ou rótulos nos componentes. Todo texto é HTML/CSS editável e traduzível.
- Todo conteúdo, estado e funcionalidade existente devem ser preservados. Os valores dos mockups são exemplos, não regras de balanceamento.

## 2. Paleta

| Token | HEX | Uso |
|---|---|---|
| bg | #080E1D | Fundo da aplicação / tela vazia |
| panel | #141C30 | Fundo das janelas |
| panel-deep | #101626 | Tooltip, faixa e área interna |
| panel-raised | #202940 | Botões secundários, cartões |
| panel-hover | #27334B | Hover de listas / seleção neutra |
| line | #3C4A6A | Divisores e contorno discreto |
| border | #7784AE | Linha prata de contorno |
| border-light | #C4CDE8 | Realce da moldura |
| border-shadow | #303854 | Sombra da moldura |
| text | #F0F1FA | Texto principal / títulos |
| text-muted | #ADB8D2 | Informações secundárias |
| text-disabled | #74819A | Controle inativo |
| accent | #36DDE9 | Seleção e ação principal |
| accent-highlight | #AAFAFF | Brilho ciano |
| accent-dark | #103B49 | Fundo de botão ativo |
| magic | #A78BFA | Ornamento arcano |
| magic-dark | #43346F | Fundo violeta |
| danger | #F46D84 | Erro, dano, ação destrutiva |
| success | #69D99D | Sucesso e requisito cumprido |
| warning | #F5C86A | Atenção, confirmação |
| gold | #F6CB70 | Coroas / moeda |
| HP | #E7527D | Preenchimento HP |
| SP | #33A8F5 | Preenchimento SP |
| XP | #A273F1 | Preenchimento XP |
| common | #AEB8CA | Raridade comum |
| uncommon | #65D497 | Raridade incomum |
| rare | #63B9FF | Raridade rara |
| epic | #B581F6 | Raridade épica |
| legendary | #F5CA64 | Raridade lendária |

Sempre combinar a cor de raridade com nome/símbolo quando o estado for importante. Não comunicar erro, raridade ou disponibilidade somente por cor.

## 3. Tipografia

Google Fonts (decisão de implementação para aproximar o mockup sem sacrificar legibilidade):
- **Lora** 500/600/700 — títulos, nome do jogador, nome de itens, cabeçalho de janelas e etiquetas de navegação. O serifado lembra o conceito arcano.
- **Nunito Sans** 400/600/700 — corpo, formulários, filtros, botões, descrição e mensagens. A escolha facilita leitura de textos pequenos.
- **Roboto Mono** 500/600 — números do HUD, pontos, valores de moeda e estatísticas. Utilizar números tabulares.

Fallback: Georgia/serif; system-ui/sans-serif; ui-monospace/monospace. Servir localmente quando possível, com font-display: swap; não travar o jogo se a fonte externa falhar.

| Uso | Desktop | Mobile | Peso / altura de linha |
|---|---:|---:|---|
| Logotipo/título inicial | 48–64px | 32–40px | 700 / 1.12 |
| Título de tela | 30px | 24px | 600 / 1.22 |
| Cabeçalho da janela | 22px | 19px | 600 / 1.25 |
| Nome do personagem | 20px | 16px | 700 / 1.25 |
| Cabeçalho de seção | 16px | 15px | 600 / 1.35 |
| Texto e botão | 14px | 14px | 600 / 1.45 |
| Informação secundária | 12px | 12px | 400 / 1.4 |
| Valor de atributo / preço | 16px | 14px | 600 / 1.2 |
| Indicadores pequenos | 11–12px | 12px | 600 / 1.3 |

Corpo de texto no mínimo 14px quando possível. Não usar fonte pixelizada para descrições, preços ou menus.

## 4. Tokens base CSS

Estes são valores de partida recomendados. O programador pode preservar a disposição e classes existentes sem mudar a lógica.

```css
:root {
  --bg: #080e1d;
  --panel: #141c30;
  --panel-deep: #101626;
  --panel-raised: #202940;
  --panel-hover: #27334b;
  --line: #3c4a6a;
  --border: #7784ae;
  --border-light: #c4cde8;
  --border-shadow: #303854;
  --text: #f0f1fa;
  --text-muted: #adb8d2;
  --text-disabled: #74819a;
  --accent: #36dde9;
  --accent-highlight: #aafaff;
  --accent-dark: #103b49;
  --magic: #a78bfa;
  --magic-dark: #43346f;
  --danger: #f46d84;
  --success: #69d99d;
  --warning: #f5c86a;
  --gold: #f6cb70;
  --hp: #e7527d;
  --sp: #33a8f5;
  --xp: #a273f1;
  --rarity-common: #aeb8ca;
  --rarity-uncommon: #65d497;
  --rarity-rare: #63b9ff;
  --rarity-epic: #b581f6;
  --rarity-legendary: #f5ca64;

  --font-title: "Lora", Georgia, serif;
  --font-ui: "Nunito Sans", system-ui, sans-serif;
  --font-number: "Roboto Mono", ui-monospace, monospace;
  --size-xs: 11px;
  --size-sm: 12px;
  --size-base: 14px;
  --size-label: 16px;
  --size-name: 20px;
  --size-window: 22px;
  --size-page: 30px;
  --size-logo: 56px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-pill: 999px;
  --chamfer: 8px;
  --border-width: 1px;
  --frame-width: 24px;
  --frame-slice: 32;

  --shadow-window: 0 12px 32px #02050bb3, 0 0 0 1px #02050b;
  --shadow-inner: inset 0 0 12px #080e1da6;
  --shadow-focus: 0 0 0 2px var(--accent);
  --glow-accent: 0 0 12px #36dde94d;
  --glow-magic: 0 0 12px #a78bfa40;
  --glow-rare: 0 0 7px #63b9ff55;
  --glow-legendary: 0 0 10px #f5ca6466;

  --hud-margin: 16px;
  --nav-height: 70px;
  --nav-height-mobile: 72px;
  --slot-size: 56px;
  --skill-slot-size: 64px;
  --tap-size: 44px;
  --window-header-height: 48px;
  --window-max-height: 84dvh;
  --window-top: 160px;

  --duration-press: 80ms;
  --duration-hover: 140ms;
  --duration-close: 160ms;
  --duration-open: 220ms;
  --duration-meter: 160ms;
  --duration-toast: 240ms;
  --duration-levelup: 950ms;
  --duration-drop: 700ms;
  --ease-out: cubic-bezier(.16, 1, .3, 1);
  --ease-standard: cubic-bezier(.2, .8, .2, 1);

  --z-map: 0;
  --z-hud: 10;
  --z-window: 30;
  --z-tooltip: 80;
  --z-toast: 90;
  --z-modal: 100;
}
```

## 5. Geometria, moldura e superfícies

Use cantos chanfrados em botões médios/maiores e molduras de janela. O fundo principal é um gradiente com topo discretamente mais claro (panel-raised) e centro em panel. As linhas devem ser suaves e a parte interna sem textura forte.

**Moldura 9-slice:** arquivo transparente `ui_moldura_janela_9slice.png`, 128×128 px; cortes de 32 px em cada lado. Centro transparente 64×64. Os quatro cantos não se repetem, as quatro bordas esticam na direção longitudinal. Fonte visual prateada, detalhe de canto violeta. Não incluir ornamentos exclusivos no centro das bordas esticáveis; adicione um losango de cabeçalho separado em CSS se necessário.

```css
.game-window {
  position: absolute;
  box-sizing: border-box;
  border: var(--frame-width) solid transparent;
  border-image: url("/assets/ui/ui_moldura_janela_9slice.png") 32 stretch;
  background: linear-gradient(155deg, var(--panel-raised), var(--panel) 35%, var(--panel-deep));
  background-clip: border-box;
  border-radius: 12px;
  box-shadow: var(--shadow-window);
  color: var(--text);
  min-width: 300px;
  max-height: var(--window-max-height);
  font-family: var(--font-ui);
}
.game-window-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--window-header-height);
  font-family: var(--font-title);
  font-size: var(--size-window);
  border-bottom: var(--border-width) solid var(--line);
  padding: var(--space-2) var(--space-3);
}
.game-window-body {
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--border) var(--panel-deep);
}
```

Se preferir CSS puro: use borda externa 1px em border-light, contorno interno 1px em border-shadow e um pseudo-elemento de acabamento em line, com recorte de canto a 45° via clip-path. A sombra fica no elemento exterior para não ser cortada pelo clip-path. O centro deve continuar livre de arte e totalmente adaptável.

Valores de partida: moldura 24px visual, cabeçalho 48px, corpo com padding 16px, separadores 1px. Botão fechar quadrado 32–36px desktop e área interativa mínima 44px no mobile. O cabeçalho é a área de arraste, não o corpo. Foco visível e bem delimitado.

## 6. Botões, abas e campos

**Arquivos base de botão:** 240×64 px, mesmo chanfro/padding/posição em todos os estados. Não escrever texto dentro do PNG.
- Normal: painel azul-noite, prata fria e sombra interna.
- Hover: borda ciano iluminada, painel em accent-dark com brilho baixo.
- Pressionado: mesmo contorno, interior mais escuro, brilho interno e leve deslocamento visual de 1px (via CSS).
- Desabilitado: PNG normal com saturação reduzida e opacidade ~55%; sem glow, sem hover, cursor not-allowed.
- Primário: usar hover/variante ciano como estado padrão, apenas mais brilho no hover.
- Secundário: normal padrão.
- Perigo: superfície escura com borda danger; texto claro, sem confundir com HP.

```css
.btn {
  min-height: 40px; min-width: 96px; padding: 8px 16px;
  color: var(--text); font: 600 var(--size-base)/1.2 var(--font-ui);
  border: 0; background: center / 100% 100% no-repeat url("/assets/ui/ui_botao_normal.png");
  transition: filter var(--duration-hover) var(--ease-standard),
              transform var(--duration-press) var(--ease-standard);
  cursor: pointer;
}
.btn:not(:disabled):hover { background-image: url("/assets/ui/ui_botao_hover.png"); }
.btn:not(:disabled):active { background-image: url("/assets/ui/ui_botao_pressionado.png"); transform: translateY(1px); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.btn:disabled { opacity: .55; filter: grayscale(.85); cursor: not-allowed; }
```

**Abas:** altura 36–40px; largura flexível, padding horizontal 12px, separação de 4px. Ativa: preenchimento accent-dark, borda accent e texto claro. Inativa: panel-raised, border. Sem esconder rótulo de aba por causa do efeito visual.

**Input:** fundo panel-deep, 1px border-shadow, padding 10px 12px, altura 42px desktop/44px mobile, rótulo de 13–14px. Focus com borda accent e outline visível. Erro: border danger + mensagem de texto. Placeholder text-muted. Formulário de senha tem botão mostrar/ocultar com rótulo acessível. Asterisco/legenda não substituem validação textual.

## 7. Barras, slots e raridades

**HP/SP/XP do retrato:**
- Arquivos de moldura transparentes 256×24 px. Renderizar preenchimento e números abaixo da moldura; ela é uma sobreposição sem interceptar pointer events.
- Desktop: altura visual 16–18px, largura flexível 190–270px. Mobile: altura 14–16px, largura flexível.
- Trilho: panel-deep. Preenchimento com gradiente sutil da cor principal para uma versão mais clara; preserve leitura em 0% e 100%. Não remover HP quando baixo.
- HP rosa-avermelhado, SP azul, XP violeta. Valores em Roboto Mono, branco e sombra de texto escura; o nome curto HP/SP/XP sempre presente.
- Mudanças: 160ms ease-out; largura nunca abaixo de zero ou acima de 100%.
- No combate, mini barra em cima dos atores com fundo escuro, HP verde do herói e vermelho do inimigo, nome/contraste suficientes.

**Slots:** base 64×64 px, arte interna 32–48 px, margem interna 6 px. Renderizar base `ui_slot_item.png`, ícone e por cima exatamente uma das bordas de raridade 64×64. Borda overlay com centro transparente. Tamanho CSS de mochila 48–56px; hotbar 56–64px. Empilhamento indicado por número inferior direito; tecla indicada em pequeno selo superior esquerdo. Estado vazio com fundo panel-deep e detalhe central discreto (sem número). Hover outline ciano e tooltip; seleção por teclado ou toque tem estado equivalente.
- Comum: prata neutra.
- Incomum: verde.
- Raro: azul.
- Épico: violeta.
- Lendário: dourado, brilho discreto.
- Equipado: pequeno marcador de confirmação. Bloqueado: opacidade 55% + cadeado e rótulo.

**Tooltip:** 230–300px de largura, fundo panel-deep com 98% opacidade, contorno 1px border-light, padding 12–16px, texto 13–14px. Nome de item predominante, raridade indicada por texto e cor, divisores entre propriedades. Deve reposicionar junto aos limites do viewport; no mobile use toque/long press, modal compacto ou detalhe de item.

**Toast:** posição superior central ou imediatamente acima da área de atalhos, sem cobrir a hotbar. Altura mínima 40px, largura 260–360px; fundo panel-deep e borda de 1px da semântica. Ícone + texto curto; sucesso ciano/verde, erro danger, aviso warning. Normal 3–4s, erro pode persistir e ter ação de fechar. Não empilhar mais de três.

## 8. Layout e telas

### Desktop · 1920×1080 (adaptar a 1366×768)
O canvas ocupa toda a área atrás da interface. Margem base do HUD 16px.
- Retrato + informações no topo esquerdo: aprox. 340×120px. Retrato quadrado 96px.
- Nome do mapa no topo centro, altura 40px, sem sobreposição com retrato/minimapa.
- Moeda e minimapa topo direito: minimapa 140–180px; minimizar ou esconder no menu se faltar espaço.
- Hotbar: centrada acima da navegação inferior, slots quadrados de 56–64px, espaçamento 4px.
- Navegação: faixa inferior 70px, 8 entradas iguais (Ficha, Skills, Mochila, Cartas, Mapas, Mercado, Social, Mais). Indicador de seleção ciano em ícone e linha inferior. Configurações é um nono ícone opcional, pode permanecer dentro de Mais.
- Janela Ficha: direita, largura recomendada 540–650px, altura suficiente para a lista de atributos, seção de pontos e derivados. Organize estatísticas em colunas com valores alinhados à direita.
- Mochila: largura 780–900px, duas áreas: retrato/equipamentos + grade de inventário. Filtros acima da grade, tooltip no item.
- Árvore de habilidades: 850–1000px, coluna de classe/pontos, árvore com linhas de conexão e detalhe da habilidade selecionada. Habilidades conectadas pela hierarquia real do jogo; não redesenhar as regras.
- Mercado: 900–1100px ou largura máxima disponível. Tabela responsiva com cabeçalhos, filtros e ação. Mostrar preço e quantidade claramente. Uma lista em cartões pode substituir a tabela no mobile.
- Login: painel central 440–520px com fundo arejado. Logo acima, fluxo de abas, formulário e ações.
- Seleção: lista de personagens à esquerda, prévia no centro, informações/ação à direita. Em telas estreitas, substituir três colunas por lista + prévia contextual. O botão Excluir tem confirmação independente.
- Demais janelas: usar a mesma moldura, tipografia, abas, listas e diálogos, sem criar sistema visual adicional.

Use clamp() para larguras quando necessário. Janelas devem caber no viewport e permitir rolagem interna, sem redimensionar ou deslocar o HUD a cada atualização de valores. Evite sobrepor ações clicáveis do jogo com áreas invisíveis. Preservar zoom e qualidade do pixel art (image-rendering: pixelated no mapa/sprites; não no texto e nas molduras).

### Mobile · 390×844
- Navegação inferior 72px + safe-area-inset-bottom, com cinco entradas: Ficha, Skills, Mochila, Mapa, Mais. Cartas, Mercado, Social e Configurações ficam em Mais.
- HP/SP/XP e avatar compactos na faixa superior, minimapa pequeno no canto direito; nome do mapa abaixo do HUD. Se a largura não comportar, recolher minimapa com botão.
- Área de combate ampla; hotbar de até 5 ações principais + consumíveis se houver espaço. Para mais slots use rolagem horizontal sem comprometer o alvo de toque.
- Janelas abertas em tela cheia/sheet, barra de título e fechar fixos, corpo rolável, rodapé de ação fixo quando necessário; NÃO usar arraste de janela.
- Alvo de toque mínimo 44×44px, espaçamento 4–8px. Texto mínimo 12px e ação principal 14px. Respeitar env(safe-area-inset-*).
- Login: painel max-width 100%, margens 16px, scroll vertical se teclado estiver aberto. Seleção e criação: uma coluna.

Breakpoints sugeridos: 600px (mobile), 900px (compacto), 1200px (desktop). Priorize conteúdo, não copie as dimensões do mockup de desktop para um celular.

## 9. Animação e feedback

| Evento | Duração | Easing / efeito |
|---|---:|---|
| Hover de botão/slot | 140ms | ease-standard; borda e fundo, sem deslocar layout |
| Pressionar | 80ms | ease-standard; escurecer, translateY(1px) |
| Abrir janela | 220ms | ease-out; opacity 0→1, translateY(6px)→0 |
| Fechar janela | 160ms | ease-standard; opacity 1→0 |
| Trocar aba | 140ms | mudança de fundo e linha ciano |
| Barra HP/SP/XP | 160ms | ease-out; interpolação da largura |
| Toast entrar/sair | 240ms | ease-out; opacidade e 6px de deslocamento |
| Level up | 950ms | pulso ciano/dourado atrás do retrato + texto, sem cobrir ações |
| Drop raro | 700ms | pulso discreto da borda da raridade, sem piscar repetidamente |
| Dano/flutuantes | 600–850ms | sobe 14–22px, opacidade decrescente |

Animar transform e opacity sempre que possível. Não emitir flashes agressivos. Nenhum efeito decorativo deve impedir input. Com `prefers-reduced-motion: reduce`, desabilitar transições e animações decorativas e mostrar estado final imediatamente.

## 10. Assets PNG da interface

Todos os arquivos de interface têm canal alpha real. Os 9 ícones são 32×32 px, sem fundo, com uma pequena margem de segurança. Os arquivos são independentes; reutilizar por composição.

| Arquivo | Dimensão | Uso |
|---|---|---|
| ui_moldura_janela_9slice.png | 128×128 | 9-slice 32px; centro transparente |
| ui_botao_normal.png | 240×64 | Botão secundário padrão |
| ui_botao_hover.png | 240×64 | Hover/primário iluminado |
| ui_botao_pressionado.png | 240×64 | Pressionado |
| ui_slot_item.png | 64×64 | Base do slot |
| ui_borda_comum.png | 64×64 | Overlay comum |
| ui_borda_incomum.png | 64×64 | Overlay incomum |
| ui_borda_raro.png | 64×64 | Overlay raro |
| ui_borda_epico.png | 64×64 | Overlay épico |
| ui_borda_lendario.png | 64×64 | Overlay lendário |
| ui_moldura_retrato.png | 128×128 | Frame do retrato, centro transparente |
| ui_moldura_barra_hp.png | 256×24 | Frame HP |
| ui_moldura_barra_sp.png | 256×24 | Frame SP |
| ui_moldura_barra_xp.png | 256×24 | Frame XP |
| icone_menu_ficha.png | 32×32 | Silhueta de personagem |
| icone_menu_skills.png | 32×32 | Espadas cruzadas |
| icone_menu_mochila.png | 32×32 | Mochila |
| icone_menu_cartas.png | 32×32 | Cartas sobrepostas |
| icone_menu_mapas.png | 32×32 | Mapa dobrado |
| icone_menu_mercado.png | 32×32 | Balança |
| icone_menu_social.png | 32×32 | Grupo de personagens |
| icone_menu_mais.png | 32×32 | Reticências |
| icone_menu_configuracoes.png | 32×32 | Engrenagem, nono ícone opcional |

Compor estados de foco e seleção pelo CSS; não duplicar PNG para toda variação. Para ícones de traço monocromático, usar mask-image/ máscara CSS em versões que precisem assumir a cor ativa. Conservar alpha e renderizar o ícone 32×32 sem suavização exagerada. Não incorporar números/texto em PNGs.

## 11. Lista de 40 ícones para expansão (32×32)

Nove ícones de menu entregues estão acima; abaixo documentamos os 31 restantes para geração futura. Todos devem usar silhuetas legíveis, prata lavanda e sombra muito discreta. Não reutilizar cor de raridade como ícone de função.

| # | Nome sugerido | Descrição |
|---:|---|---|
| 1 | icone_menu_ficha.png | Silhueta de personagem |
| 2 | icone_menu_skills.png | Espadas cruzadas |
| 3 | icone_menu_mochila.png | Mochila |
| 4 | icone_menu_cartas.png | Cartas sobrepostas |
| 5 | icone_menu_mapas.png | Mapa dobrado |
| 6 | icone_menu_mercado.png | Balança |
| 7 | icone_menu_social.png | Grupo |
| 8 | icone_menu_mais.png | Três pontos |
| 9 | icone_menu_configuracoes.png | Engrenagem |
| 10 | icone_for.png | Punho fechado |
| 11 | icone_agi.png | Asa |
| 12 | icone_vit.png | Coração |
| 13 | icone_int.png | Livro aberto |
| 14 | icone_des.png | Mira |
| 15 | icone_sor.png | Trevo |
| 16 | icone_ataque.png | Espada na diagonal |
| 17 | icone_defesa.png | Escudo |
| 18 | icone_velocidade.png | Asa estilizada |
| 19 | icone_critico.png | Estrela de impacto |
| 20 | icone_hp.png | Coração rubi |
| 21 | icone_sp.png | Gota azul |
| 22 | icone_xp.png | Cristal violeta |
| 23 | icone_coroas.png | Coroa pequena dourada |
| 24 | icone_amigos.png | Duas silhuetas |
| 25 | icone_guilda.png | Estandarte |
| 26 | icone_grupo.png | Três silhuetas com conexão |
| 27 | icone_chat.png | Balões de conversa |
| 28 | icone_correio.png | Envelope lacrado |
| 29 | icone_troca.png | Setas opostas |
| 30 | icone_masmorra.png | Portal de pedra |
| 31 | icone_torre.png | Torre mística |
| 32 | icone_missoes.png | Pergaminho com marca |
| 33 | icone_trofeu.png | Troféu |
| 34 | icone_busca.png | Lupa |
| 35 | icone_fechar.png | X |
| 36 | icone_mais_ponto.png | Sinal de + |
| 37 | icone_menos_ponto.png | Sinal de - |
| 38 | icone_cadeado.png | Cadeado |
| 39 | icone_hunt.png | Espadas e movimento |
| 40 | icone_recarga.png | Ampulheta |

## 12. Checklist visual para a futura implementação
- Comparar o HUD e as janelas nos sete mockups; preservar nomes reais, mapa original e lógica.
- Testar 1920×1080, 1366×768 e 390×844. Nenhum texto deve se sobrepor, cortar ou escapar.
- Identificar todas as imagens via nome de arquivo; fallback visual em CSS se algum PNG faltar.
- Garantir contraste e foco de teclado, estados disabled, toque e reduced-motion.
- Testar itens comuns e lendários sobre o mapa claro/escuro, tooltips ao lado das bordas, login com erro/teclado e rolagem de janelas longas.
- Confirmar que não há texto ilegível incorporado em arte ou números de exemplo usados como valor real.

**Observação:** os mockups são referências conceituais. Algumas imagens foram ajustadas para 1920×1080 com pequenas margens escuras para preservar o HUD sem recortar; a versão mobile foi ajustada para 390×844.
