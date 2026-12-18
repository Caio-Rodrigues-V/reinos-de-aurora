# Prompt 5C: correções do visual Véu Arcano (colar no Antigravity)

Revisei o master (2bdeeee) rodando o jogo e tirando prints em 1366x768 e 390x844. Build e testes ok, mas tem estes problemas. Corrija um por commit, prefixo "ui:".

1. Janela vazando o fundo: dentro das janelas (.game-window) aparece o mapa por trás (nomes de NPC, monstros, os botões "Caçar / Voltar à caça" fantasmas embaixo). O corpo e os painéis internos precisam ser opacos (guia: 94–98%). Confira opacity, backdrop-filter, rgba nos painéis e a ordem de z-index entre janela, hotbar e barra de ação.
2. Moldura dupla e desalinhada: o 9-slice desenha uma moldura e o conteúdo começa ~22 px para dentro com outro retângulo, então a janela fica com duas bordas e cantos sobrando. Deixe uma moldura só: o padding do corpo começa logo dentro da borda do 9-slice (border-width 24px como no guia) e o cabeçalho encosta nela.
3. Janela cortada: Ficha e Mochila cortam o conteúdo embaixo (Ficha para no INT, faltam DES/SOR) e a janela invade a hotbar. A janela deve caber entre o topo do HUD e o topo da hotbar (max-height calculado), com rolagem no .game-window-body e cabeçalho fixo.
4. Botões pequenos deformados: "?", "+", "X", "Som", "⚙", "Ir →", "Esqueci minha senha" usam o PNG de 240x64 esticado e os losangos ficam espremidos. Use o PNG só em .btn com largura ≥ 96 px. Para botões pequenos/ícone crie .btn-icone em CSS puro (panel-raised, borda border, hover accent, 32x32 no desktop, 44x44 no mobile), conforme a seção 6 do guia.
5. Barra de atributo quebrada na Ficha: depois do "+" aparece só um pontinho roxo; a barra de progresso do atributo deve ocupar a linha inteira embaixo (grid-column 1 / -1) ou ser removida.
6. Login por cima do jogo: a tela de login aparece como janela em cima do HUD e da cidade, com o personagem "Viajante" no HUD. Siga o mockup 05_login.jpg: tela cheia própria, sem HUD, sem mapa ativo, com fundo ilustrado e o painel centralizado. Mesmo para a seleção de personagem (06_selecao_personagem.jpg).
7. Canto superior direito: as moedas (0/0/0) ficam espremidas e encostam no painel do minimapa, e o painel de Missões sobrepõe o minimapa. Moedas viram uma pílula ao lado do nome do mapa (topo centro) ou acima do minimapa; Missões fica abaixo do minimapa com margem de 8 px.
8. Barra de ação: "Caçar" e "Voltar à caça" aparecem juntos o tempo todo. Mostre só o que faz sentido no estado atual (na cidade: "Voltar à caça"; caçando: "Parar"), e tire a faixa vazia entre a janela e a hotbar.
9. Mobile 390 px: o painel de Missões cobre o mapa e o minimapa, o nome do mapa sobrepõe o HUD, e a hotbar tem 9 slots minúsculos. No mobile: Missões vira um botão que abre um painel, hotbar mostra 5 slots + poções com rolagem lateral, e o nome do mapa fica numa linha própria abaixo do HUD.
10. Contraste: o aviso "Seu progresso fica só neste navegador" fica no meio da tela por cima das janelas. Mova para uma faixa fina no topo, abaixo do nome do mapa, e esconda quando uma janela estiver aberta.
11. Revisão: rode scripts/screens.mjs de novo e compare cada print com o mockup correspondente. Inclua também prints de Cartas, Mercado, Social e de um mapa de caça com monstros na tela.

## Também: desempenho do servidor (3B)

Rodando npm test aqui, o teste "(d) carga com 200 sessões" de src/game/__tests__/wsAuth.test.ts falhou: 200 sessões levaram ~57 ms por tick, e o tick do servidor (server/index.ts) é de 50 ms. Com ~200 jogadores online o servidor não acompanha e o jogo atrasa.
Corrija sem aumentar o limite do teste:
1. Meça onde o tempo vai (processarTickCombate por sessão) e otimize o que for óbvio (sem recalcular calcularEstatisticas a cada tick; cache invalidado quando equipamento/atributo muda).
2. Processe as sessões em lotes intercalados (metade em cada tick) ou rode o servidor a 100 ms por tick processando 2 ticks de jogo por sessão, mantendo o mesmo resultado.
3. Registre no log o tempo médio do tick a cada minuto, para acompanharmos no Railway.
Commit: "perf: tick do servidor cabe em 50 ms com 200 sessões"

## Igualar à referência

O alvo final é a imagem docs/visual/mockups/01_hud_ficha.jpg (e a cópia docs/visual/referencia-alvo.png). Além das correções acima, deixe o HUD igual a ela:
12. Topo esquerdo: retrato com moldura, nome grande, "Nv. X | Classe Y", estandarte da classe à direita do nome, barras HP/SP/XP com ícone e valores "atual / máximo" (XP com %).
13. Topo centro: nome do mapa numa placa ornamentada com lua crescente em cima.
14. Topo direito: coroas numa pílula com botão "+", e minimapa quadrado com moldura, bússola "N" e botões + / − de zoom. Missões ficam abaixo, recolhíveis.
15. Embaixo centro: pílula "Caça automática ativa" acima da hotbar; hotbar com 6 skills + 2 poções, número no canto de cada slot, sem a barra de botões Caçar/Parar (o ligar/desligar fica na própria pílula).
16. Barra de menu: faixa ornamentada de ponta a ponta com ícone + texto, item ativo sublinhado em ciano.
17. Ficha: abre ancorada à direita (não no centro), abas "Atributos / Status", à esquerda o herói em pé num pedestal com o estandarte da classe atrás; atributos com ícone, valor, custo e "+"; "Pontos disponíveis" em destaque; "Atributos derivados" numa faixa com 4 colunas (Ataque, Defesa, Velocidade, Crítico) com ícones.
18. Números de dano grandes e vermelhos acima do alvo, barra de HP fina sobre cada personagem e nome acima.
