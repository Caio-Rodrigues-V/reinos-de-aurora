import { COR_ELEMENTO, type Elemento, type TipoSkill } from '../../game/data/skills';
import type { ClasseId } from '../../game/types';

export function corDaClasse(classe: ClasseId): string {
  if (classe === 'aprendiz' || classe === 'aprendiz-celeste') return '#b07a4c';
  if (
    classe === 'espadachim' ||
    classe === 'paladino' ||
    classe === 'berserker' ||
    classe === 'guardiao-celeste' ||
    classe === 'lorde-carmesim' ||
    classe === 'furia-celeste'
  ) {
    return '#e8505b';
  }
  if (
    classe === 'arcanista' ||
    classe === 'elementalista' ||
    classe === 'sabio' ||
    classe === 'arquimago-prismatico' ||
    classe === 'oraculo-arcano' ||
    classe === 'arcanjo-elemental' ||
    classe === 'oraculo'
  ) {
    return '#b57cf0';
  }
  if (
    classe === 'batedor' ||
    classe === 'cacador' ||
    classe === 'menestrel' ||
    classe === 'patrulheiro-estelar' ||
    classe === 'bardo-da-aurora' ||
    classe === 'atirador-celeste' ||
    classe === 'trovador'
  ) {
    return '#8fdc5a';
  }
  if (
    classe === 'trapaceiro' ||
    classe === 'sombra' ||
    classe === 'saqueador' ||
    classe === 'lamina-do-eclipse' ||
    classe === 'barao-das-sombras' ||
    classe === 'espectro' ||
    classe === 'corsario'
  ) {
    return '#9aa3b5';
  }
  if (
    classe === 'clerigo' ||
    classe === 'sacerdote' ||
    classe === 'monge' ||
    classe === 'arauto-da-luz' ||
    classe === 'asceta-celeste' ||
    classe === 'arcebispo' ||
    classe === 'punho-celeste'
  ) {
    return '#ffd75e';
  }
  return '#f59e3d';
}

const GLIFO_POR_TIPO: Record<TipoSkill, string> = {
  // ativa: espada
  ativa:
    '<rect x="11" y="4" width="2" height="11" fill="#fbf6ea"/><rect x="8" y="13" width="8" height="2" fill="#fbf6ea"/><rect x="11" y="15" width="2" height="4" fill="#fbf6ea"/>',
  // area: círculo
  area:
    '<rect x="8" y="6" width="8" height="2" fill="#fbf6ea"/><rect x="8" y="16" width="8" height="2" fill="#fbf6ea"/><rect x="6" y="8" width="2" height="8" fill="#fbf6ea"/><rect x="16" y="8" width="2" height="8" fill="#fbf6ea"/>',
  // buff: seta para cima
  buff:
    '<rect x="11" y="5" width="2" height="13" fill="#fbf6ea"/><rect x="9" y="7" width="2" height="2" fill="#fbf6ea"/><rect x="13" y="7" width="2" height="2" fill="#fbf6ea"/><rect x="7" y="9" width="2" height="2" fill="#fbf6ea"/><rect x="15" y="9" width="2" height="2" fill="#fbf6ea"/>',
  // cura: cruz
  cura:
    '<rect x="10" y="5" width="4" height="14" fill="#fbf6ea"/><rect x="5" y="10" width="14" height="4" fill="#fbf6ea"/>',
  // passiva: escudo
  passiva:
    '<rect x="7" y="5" width="10" height="8" fill="#fbf6ea"/><rect x="9" y="13" width="6" height="3" fill="#fbf6ea"/><rect x="11" y="16" width="2" height="2" fill="#fbf6ea"/>',
  // invocacao: pata
  invocacao:
    '<rect x="7" y="6" width="2" height="3" fill="#fbf6ea"/><rect x="11" y="5" width="2" height="3" fill="#fbf6ea"/><rect x="15" y="6" width="2" height="3" fill="#fbf6ea"/><rect x="8" y="11" width="8" height="6" fill="#fbf6ea"/>',
};

export function criarHtmlIconeSkill(
  classe: ClasseId,
  tipo: TipoSkill,
  elemento: Elemento
): string {
  const borda = corDaClasse(classe);
  const corEl = COR_ELEMENTO[elemento];
  return `
    <span
      class="skill-pixel-icon"
      style="display:inline-flex;width:24px;height:24px;border:2px solid ${borda};border-radius:4px;background:color-mix(in srgb, ${corEl} 25%, #11162a);flex-shrink:0;"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" shape-rendering="crispEdges">
        ${GLIFO_POR_TIPO[tipo]}
      </svg>
    </span>
  `;
}
