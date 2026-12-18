# Prompt 7B: monstros novos (colar no Antigravity)

Os 56 PNGs já estão em public/assets/monstros/.

Objetivo: trocar os monstros 16x16 do Ninja Adventure pelos novos (public/assets/monstros/<id>.png, 64x64 comuns e 128x128 chefes, virados para a esquerda).

Hoje: desenharAtorNinja (src/ui/art/ninjaArt.ts) desenha monstros via obterArteMonstro, usando folhas 16x16 de 4 direções; os ids dos monstros estão em src/game/data/maps.ts.

Faça:
1. src/ui/art/monstros.ts: carregar public/assets/monstros/<id>.png sob demanda (cache). Se o arquivo não existir, cair no desenho atual do Ninja (fallback por monstro, nada quebra).
2. desenharMonstro(ctx, op) com as mesmas opções de OpcoesDesenhoNinja. Animação por código, sem folha:
   - parado: respiração (escala Y 1.00 a 1.04, 1.6 s) e leve balanço;
   - andar: pulinhos (sobe 2 px) e inclinação de 4° no sentido do movimento;
   - atacar: avanço de 6 px e volta com easing (200 ms);
   - dano: flash branco (filtro brightness) 80 ms e tremida de 2 px;
   - morrer: tomba, desbota e encolhe em 400 ms;
   - voadores (vespa, morcego, coruja, grifo, alma, espírito, olho, crânios): flutuam em seno e a sombra no chão fica menor.
   Espelhar horizontalmente quando o monstro vai para a direita.
3. Escala: comum ocupa cerca de 1,3x a altura do herói; chefe cerca de 2,5x; elite com aura (glow) na cor do elemento.
4. Sombra elíptica no chão proporcional à largura do sprite.
5. Usar também na Enciclopédia/Wiki, Cartas e "onde dropa" (miniatura do monstro).
6. imageSmoothingEnabled = false e posições arredondadas.
7. Teste: monstro sem PNG cai no fallback; todos os ids de maps.ts têm arquivo (teste lista os que faltam, sem falhar o build).
Commit: "arte: monstros novos com animação por código"
