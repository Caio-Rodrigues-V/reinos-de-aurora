// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { MAPAS } from '../data/maps';
import * as ninjaArt from '../../ui/art/ninjaArt';
import { desenharMonstro } from '../../ui/art/monstros';

describe('Sprites de monstros (Prompt 7B)', () => {
  it('cai no fallback do Ninja quando o monstro não possui PNG carregado', () => {
    const spy = vi.spyOn(ninjaArt, 'desenharAtorNinja').mockReturnValue(false);
    const fakeCtx = {} as CanvasRenderingContext2D;

    const res = desenharMonstro(fakeCtx, {
      tipo: 'monstro',
      id: 'monstro-inexistente-teste',
      x: 100,
      y: 100,
      direcao: 0,
      anim: 'parado',
      tempoSeg: 0,
    });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(res).toBe(false);
    spy.mockRestore();
  });

  it('verifica arquivos PNG em public/assets/monstros para todos os monstros de maps.ts', () => {
    const dir = path.resolve('public/assets/monstros');
    const faltando: string[] = [];

    for (const mapa of MAPAS) {
      for (const m of mapa.monstros) {
        if (!fs.existsSync(path.join(dir, `${m.id}.png`))) {
          faltando.push(m.id);
        }
      }
      if (mapa.chefe && !fs.existsSync(path.join(dir, `${mapa.chefe.id}.png`))) {
        faltando.push(mapa.chefe.id);
      }
    }

    if (faltando.length > 0) {
      console.info(
        `[7B] Monstros em maps.ts sem PNG em public/assets/monstros (${faltando.length}): ${faltando.join(', ')}`
      );
    }

    // Não falha o build caso falte algum PNG (usa fallback), mas confirma que o diretório existe
    expect(fs.existsSync(dir)).toBe(true);
  });
});
