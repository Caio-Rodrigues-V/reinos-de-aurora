import { iconeSkill } from '../../game/data/skillIcones';
import { COR_ELEMENTO, type Elemento, type TipoSkill } from '../../game/data/skills';
import type { ClasseId } from '../../game/types';

export function corDaClasse(classe: ClasseId): string {
  if (classe === 'aprendiz' || classe === 'aprendiz-celeste') return '#b07a4c';
  if (
    classe === 'espadachim' ||
    classe === 'paladino' ||
    classe === 'berserker' ||
    classe === 'guardiao-celeste' ||
    classe === 'lorde-carmesim'
  ) {
    return '#e8505b';
  }
  if (
    classe === 'arcanista' ||
    classe === 'elementalista' ||
    classe === 'sabio' ||
    classe === 'arquimago-prismatico' ||
    classe === 'oraculo-arcano'
  ) {
    return '#b57cf0';
  }
  if (
    classe === 'batedor' ||
    classe === 'cacador' ||
    classe === 'menestrel' ||
    classe === 'patrulheiro-estelar' ||
    classe === 'bardo-da-aurora'
  ) {
    return '#8fdc5a';
  }
  if (
    classe === 'trapaceiro' ||
    classe === 'sombra' ||
    classe === 'saqueador' ||
    classe === 'lamina-do-eclipse' ||
    classe === 'barao-das-sombras'
  ) {
    return '#9aa3b5';
  }
  if (
    classe === 'clerigo' ||
    classe === 'sacerdote' ||
    classe === 'monge' ||
    classe === 'arauto-da-luz' ||
    classe === 'asceta-celeste'
  ) {
    return '#ffd75e';
  }
  return '#f59e3d';
}

export function criarHtmlIconeSkill(
  skillId: string,
  tipo: TipoSkill,
  elemento: Elemento,
  opcoes?: { bloqueada?: boolean; tamanho?: number }
): string {
  const corEl = COR_ELEMENTO[elemento];
  const tam = opcoes?.tamanho ?? 32;
  const bloqueada = opcoes?.bloqueada ?? false;
  const src = iconeSkill(skillId, bloqueada);
  const estiloBorda = tipo === 'passiva' ? 'dashed' : 'solid';
  const seloCanto =
    tipo === 'area'
      ? `<span style="position:absolute;top:1px;left:1px;width:4px;height:4px;background:${corEl};"></span><span style="position:absolute;bottom:1px;right:1px;width:4px;height:4px;background:${corEl};"></span>`
      : tipo === 'passiva'
        ? `<span style="position:absolute;bottom:1px;right:1px;font-size:8px;line-height:1;color:${corEl};font-weight:bold">P</span>`
        : '';

  return `
    <span
      class="skill-pixel-icon"
      style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:${tam}px;height:${tam}px;border:2px ${estiloBorda} ${corEl};border-radius:4px;background:#11162a;flex-shrink:0;overflow:hidden;"
      aria-hidden="true"
    >
      <img src="${src}" alt="" width="${tam - 4}" height="${tam - 4}" style="image-rendering:pixelated;object-fit:contain;" />
      ${seloCanto}
    </span>
  `;
}
