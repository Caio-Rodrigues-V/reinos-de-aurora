// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAPAS } from '../data/maps';
import {
  alternarCelulaBloqueadaMapa,
  celulaBloqueadaNoMapa,
} from '../data/colisoes';
import { encontrarCaminhoAStar } from '../pathfinding';
import { carregarCenarioMapa } from '../../ui/art/cenarios';

describe('Cenários WebP e Colisões dos Mapas (Prompt 8B)', () => {
  it('todo mapa de MAPAS tem .webp em public/assets/mapas ou cai no fallback sem lançar erro', () => {
    const dirMapas = path.resolve('public/assets/mapas');
    const faltando: string[] = [];
    for (const m of MAPAS) {
      if (!fs.existsSync(path.join(dirMapas, `${m.id}.webp`))) {
        faltando.push(m.id);
      }
      // carregarCenarioMapa retorna null no jsdom/antes do onload sem lançar erro
      expect(() => carregarCenarioMapa(m.id)).not.toThrow();
    }
    expect(faltando).toEqual([]);
    expect(fs.existsSync(path.join(dirMapas, 'cidade-aurora.webp'))).toBe(true);
  });

  it('colisão bloqueia movimento numa célula marcada no pathfinding', () => {
    const mapaId = 'campos-de-aurora';
    // Bloqueia parede vertical de x=10, y=8..12
    for (let y = 8; y <= 12; y += 1) {
      alternarCelulaBloqueadaMapa(mapaId, 10, y, true);
    }
    expect(celulaBloqueadaNoMapa(mapaId, 10, 10)).toBe(true);

    const caminho = encontrarCaminhoAStar(
      8,
      10,
      12,
      10,
      64,
      40,
      400,
      (cx, cy) => celulaBloqueadaNoMapa(mapaId, cx, cy)
    );

    expect(caminho.length).toBeGreaterThan(0);
    // Nenhuma célula do caminho passa pelas células bloqueadas
    for (const passo of caminho) {
      expect(celulaBloqueadaNoMapa(mapaId, passo.x, passo.y)).toBe(false);
    }

    // Limpa marcações de teste
    for (let y = 8; y <= 12; y += 1) {
      alternarCelulaBloqueadaMapa(mapaId, 10, y, false);
    }
  });
});
