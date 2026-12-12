import { iconeSkill } from '../../game/data/skillIcones';
import {
  COR_ELEMENTO,
  SKILLS,
  type Elemento,
  type SkillDef,
  type TipoSkill,
} from '../../game/data/skills';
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

const ROTULO_TIPO: Record<TipoSkill, string> = {
  ativa: 'Ativa',
  area: 'Área',
  buff: 'Buff',
  cura: 'Cura',
  passiva: 'Passiva',
  invocacao: 'Invocação',
};

const ROTULO_ELEMENTO: Record<Elemento, string> = {
  neutro: 'Neutro',
  fogo: 'Fogo',
  agua: 'Água',
  terra: 'Terra',
  vento: 'Vento',
  sagrado: 'Sagrado',
  sombra: 'Sombra',
  veneno: 'Veneno',
};

export function criarTooltipSkillHtml(
  skill: SkillDef,
  nivelAtual: number,
  faltando: string[] = []
): string {
  const corEl = COR_ELEMENTO[skill.elemento];
  const proxNivel = Math.min(skill.nivelMax, nivelAtual + 1);
  const reqHtml =
    faltando.length > 0
      ? `<div style="color:#ff6b6b;margin-top:4px;font-size:11px">Requisitos faltando: ${faltando.join(', ')}</div>`
      : '';
  const reqNomes =
    skill.requisitos && skill.requisitos.length > 0
      ? skill.requisitos
          .map((r) => {
            const reqDef = SKILLS.find((x) => x.id === r.id);
            return `${reqDef?.nome ?? r.id} ${r.nivel}`;
          })
          .join(', ')
      : '';

  return `
    <div style="min-width:210px;max-width:270px;font-size:12px;line-height:1.35">
      <div style="font-weight:bold;color:${corEl};font-size:13px">${skill.nome} (Nv. ${nivelAtual}/${skill.nivelMax})</div>
      <div style="color:#cbd5f0;margin-bottom:4px">${ROTULO_TIPO[skill.tipo]} · ${ROTULO_ELEMENTO[skill.elemento]} · ${skill.sp} SP · recarga ${skill.recargaSeg}s</div>
      <div style="color:#ffffff">Atual (Nv.${nivelAtual}): ${skill.efeito}</div>
      ${
        nivelAtual < skill.nivelMax
          ? `<div style="color:#9ca3af;margin-top:2px">Próximo (Nv.${proxNivel}): ${skill.efeito}</div>`
          : ''
      }
      ${reqNomes && faltando.length === 0 ? `<div style="color:#ffd75e;margin-top:3px;font-size:11px">Requer: ${reqNomes}</div>` : ''}
      ${reqHtml}
    </div>
  `;
}

let tooltipEl: HTMLDivElement | null = null;

function garantirTooltipEl(): HTMLDivElement {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.style.position = 'fixed';
    tooltipEl.style.zIndex = '9999';
    tooltipEl.style.pointerEvents = 'none';
    tooltipEl.style.display = 'none';
    tooltipEl.style.background = 'rgba(13, 11, 18, 0.96)';
    tooltipEl.style.border = '1px solid #6b6f8a';
    tooltipEl.style.borderRadius = '6px';
    tooltipEl.style.padding = '8px 10px';
    tooltipEl.style.boxShadow = '0 6px 20px rgba(0,0,0,0.6)';
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

export function vincularTooltipSkill(
  el: HTMLElement,
  gerarHtml: () => string
): void {
  el.addEventListener('mouseenter', (ev) => {
    const box = garantirTooltipEl();
    box.innerHTML = gerarHtml();
    box.style.display = 'block';
    const x = Math.min(window.innerWidth - 290, ev.clientX + 12);
    const y = Math.min(window.innerHeight - 160, Math.max(8, ev.clientY - 10));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
  });
  el.addEventListener('mousemove', (ev) => {
    if (!tooltipEl || tooltipEl.style.display === 'none') return;
    const x = Math.min(window.innerWidth - 290, ev.clientX + 12);
    const y = Math.min(window.innerHeight - 160, Math.max(8, ev.clientY - 10));
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
  });
  el.addEventListener('mouseleave', () => {
    if (tooltipEl) tooltipEl.style.display = 'none';
  });
}
