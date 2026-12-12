import { DEFINICOES_ATRIBUTOS } from '../game/data/attributes';
import { obterArteClasse } from '../game/data/arte';
import {
  CATALOGO_CLASSES,
  PRIMEIRAS_CLASSES,
  type DefinicaoClasseCompleta,
} from '../game/data/classes';
import { MAPAS } from '../game/data/maps';
import { CAMINHO, COR_ELEMENTO, SKILLS } from '../game/data/skills';
import type { ClasseId, Personagem } from '../game/types';
import {
  corDaClasse,
  criarHtmlIconeSkill,
  criarTooltipSkillHtml,
  vincularTooltipSkill,
} from './art/skillIcons';

export interface EstadoCodiceUi {
  classeSelecionadaId: ClasseId;
  compararIds: [ClasseId, ClasseId] | null;
}

export function criarEstadoCodiceUi(classeAtual: ClasseId): EstadoCodiceUi {
  return {
    classeSelecionadaId: classeAtual,
    compararIds: null,
  };
}

function obterCaminhoAlcancado(personagem: Personagem): Set<ClasseId> {
  const set = new Set<ClasseId>(['aprendiz']);
  let cur: ClasseId | undefined = personagem.classe;
  while (cur) {
    set.add(cur);
    cur = CATALOGO_CLASSES[cur]?.classeAnterior;
  }
  if (personagem.transcendido || personagem.renascimentos > 0) {
    set.add('aprendiz-celeste');
  }
  return set;
}

function criarNoArvore(
  classeId: ClasseId,
  atualId: ClasseId,
  alcancadas: Set<ClasseId>,
  selecionadaId: ClasseId,
  aoSelecionar: (id: ClasseId) => void
): HTMLElement {
  const def = CATALOGO_CLASSES[classeId];
  const arte = obterArteClasse(classeId);
  const cor = corDaClasse(classeId);
  const ehAtual = classeId === atualId;
  const jaAlcancou = alcancadas.has(classeId);
  const selecionada = classeId === selecionadaId;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn';
  btn.style.display = 'inline-flex';
  btn.style.alignItems = 'center';
  btn.style.gap = '6px';
  btn.style.padding = '4px 8px';
  btn.style.borderColor = selecionada ? '#ffd75e' : cor;
  btn.style.opacity = jaAlcancou || selecionada ? '1' : '0.58';
  if (ehAtual) {
    btn.style.boxShadow = `0 0 8px ${cor}`;
  } else if (jaAlcancou) {
    btn.style.boxShadow = `inset 0 0 6px ${cor}55`;
  }
  btn.innerHTML = `<img src="${arte.faceset}" alt="" width="20" height="20" style="image-rendering:pixelated;border-radius:3px" /><span style="color:${cor};font-size:12px">${def.nome}</span>`;
  btn.addEventListener('click', () => aoSelecionar(classeId));
  return btn;
}

function renderizarCardDetalheClasse(
  def: DefinicaoClasseCompleta,
  personagem: Personagem,
  aoIrParaMapa: (mapaId: string) => void
): HTMLElement {
  const card = document.createElement('div');
  card.className = 'panel';
  const cor = corDaClasse(def.id);
  const arte = obterArteClasse(def.id);
  const atributosTxt = def.atributosClasse
    ? def.atributosClasse
        .map(
          (a) => DEFINICOES_ATRIBUTOS.find((d) => d.id === a)?.nome ?? a
        )
        .join(' + ')
    : 'Equilibrado';
  const hpPct = Math.min(100, Math.round((def.multiplicadorHp / 1.8) * 100));
  const spPct = Math.min(100, Math.round((def.multiplicadorSp / 1.8) * 100));

  card.innerHTML = `
    <div class="panel-header">
      <div style="display:flex;align-items:center;gap:8px">
        <img src="${arte.faceset}" alt="" width="36" height="36" style="image-rendering:pixelated;border:2px solid ${cor};border-radius:4px" />
        <div>
          <strong style="color:${cor};font-size:16px">${def.nome}</strong>
          <div style="font-size:12px;color:#c8c1b4">Papel: <strong>${def.papel ?? 'Versátil'}</strong> · Nv. Máx. Classe: ${def.nivelClasseMaximo}</div>
        </div>
      </div>
    </div>
    <p style="margin:6px 0;font-size:13px;line-height:1.4">${def.descricaoLonga ?? def.descricao}</p>
    <div class="tooltip-deltas" style="margin-bottom:8px">
      <span class="delta-chip">Armas: ${def.armasPermitidas.join(', ')}</span>
      <span class="delta-chip">Atributos recomendados: ${atributosTxt}</span>
      <span class="delta-chip">Bônus por nível: ${atributosTxt} (+1 a cada 5 nv.)</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <div>
        <div style="font-size:11px">Multiplicador HP: <strong>${def.multiplicadorHp.toFixed(2)}x</strong></div>
        <div class="bar-track" style="height:8px"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
      </div>
      <div>
        <div style="font-size:11px">Multiplicador SP: <strong>${def.multiplicadorSp.toFixed(2)}x</strong></div>
        <div class="bar-track" style="height:8px"><div class="bar-fill bar-sp" style="width:${spPct}%"></div></div>
      </div>
    </div>
  `;

  if (def.prova) {
    const mapaProva = MAPAS.find(
      (m) =>
        m.chefe.id === def.prova?.monstroId ||
        m.monstros.some((mon) => mon.id === def.prova?.monstroId)
    );
    const provaBox = document.createElement('div');
    provaBox.className = 'tooltip-box';
    provaBox.style.marginBottom = '10px';
    provaBox.innerHTML = `
      <div class="tooltip-title">Prova de Evolução</div>
      <div style="font-size:12px">
        Abater <strong>${def.prova.quantidadeAbates}x ${def.prova.monstroNome}</strong> ·
        Entregar <strong>${def.prova.quantidadeItem}x ${def.prova.itemNome}</strong>${
          def.prova.custoCoroas ? ` · Taxa: <strong>${def.prova.custoCoroas} Coroas</strong>` : ''
        }
      </div>
    `;
    if (mapaProva) {
      const btnMapa = document.createElement('button');
      btnMapa.type = 'button';
      btnMapa.className = 'btn';
      btnMapa.style.marginTop = '6px';
      btnMapa.textContent = `Ir para o mapa (${mapaProva.nome})`;
      btnMapa.addEventListener('click', () => aoIrParaMapa(mapaProva.id));
      provaBox.appendChild(btnMapa);
    }
    card.appendChild(provaBox);
  }

  const skillsTitle = document.createElement('h3');
  skillsTitle.textContent = `Habilidades (${def.habilidades.length})`;
  skillsTitle.style.marginBottom = '6px';
  card.appendChild(skillsTitle);

  const skillList = document.createElement('div');
  skillList.className = 'slots-list';

  for (const hab of def.habilidades) {
    const nivelAtual = personagem.habilidadesAprendidas[hab.id] ?? 0;
    const proxNivel = Math.min(hab.nivelMaximo, nivelAtual + 1);
    const recSeg = Math.round((hab.recargaTicks / 4) * 10) / 10;
    const corEl = COR_ELEMENTO[hab.elemento];
    const reqs =
      hab.requisitos && hab.requisitos.length > 0
        ? hab.requisitos
            .map((r) => {
              const reqHab = def.habilidades.find((x) => x.id === r.id);
              return `Requer ${reqHab?.nome ?? r.id} ${r.nivel}`;
            })
            .join(', ')
        : '';

    const row = document.createElement('div');
    row.className = 'slot-row';
    const skillDef = SKILLS.find((x) => x.id === hab.id);
    if (skillDef) {
      vincularTooltipSkill(row, () => criarTooltipSkillHtml(skillDef, nivelAtual));
    }
    if (reqs) {
      row.style.borderLeft = `3px solid ${cor}`;
      row.style.paddingLeft = '8px';
    }
    row.innerHTML = `
      <div class="slot-meta">
        <strong style="display:flex;align-items:center;gap:8px">
          ${criarHtmlIconeSkill(hab.id, hab.tipo, hab.elemento, { tamanho: 32 })}
          <span style="color:${corEl}">${hab.nome}</span>
          <span style="font-size:11px;color:#c8c1b4">(Nv. ${nivelAtual}/${hab.nivelMaximo})</span>
        </strong>
        <span style="font-size:12px">${hab.tipo} · <span style="color:${corEl}">${hab.elemento}</span> · ${hab.custoSp} SP · recarga ${recSeg}s</span>
        <span style="font-size:12px">${hab.descricao} (Atual: Nv.${nivelAtual} · Próx: Nv.${proxNivel})</span>
        ${reqs ? `<span style="font-size:11px;color:#ffd75e">↳ ${reqs}</span>` : ''}
      </div>
    `;
    skillList.appendChild(row);
  }
  card.appendChild(skillList);
  return card;
}

export function renderizarCodiceClasses(
  container: HTMLElement,
  personagem: Personagem,
  ui: EstadoCodiceUi,
  aoAtualizar: () => void,
  aoIrParaMapa: (mapaId: string) => void
): void {
  container.innerHTML = '';

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: árvore de classes
  const treePanel = document.createElement('section');
  treePanel.className = 'panel';
  treePanel.innerHTML = `
    <div class="panel-header">
      <h2>Árvore de Classes</h2>
      <span class="points-pill">Atual: ${CATALOGO_CLASSES[personagem.classe].nome}</span>
    </div>
  `;

  const alcancadas = obterCaminhoAlcancado(personagem);
  const selecionar = (id: ClasseId) => {
    ui.classeSelecionadaId = id;
    ui.compararIds = null;
    aoAtualizar();
  };

  const rootRow = document.createElement('div');
  rootRow.style.display = 'flex';
  rootRow.style.gap = '8px';
  rootRow.style.flexWrap = 'wrap';
  rootRow.style.marginBottom = '10px';
  rootRow.append(
    criarNoArvore('aprendiz', personagem.classe, alcancadas, ui.classeSelecionadaId, selecionar),
    criarNoArvore('aprendiz-celeste', personagem.classe, alcancadas, ui.classeSelecionadaId, selecionar)
  );
  treePanel.appendChild(rootRow);

  const colHeader = document.createElement('div');
  colHeader.style.display = 'grid';
  colHeader.style.gridTemplateColumns = '1fr 1fr 1fr';
  colHeader.style.gap = '6px';
  colHeader.style.fontSize = '11px';
  colHeader.style.color = '#9aa6c8';
  colHeader.style.marginBottom = '6px';
  colHeader.innerHTML = '<strong>1ª Classe</strong><strong>2ª Classe</strong><strong>Transcendida</strong>';
  treePanel.appendChild(colHeader);

  const ramos = document.createElement('div');
  ramos.style.display = 'flex';
  ramos.style.flexDirection = 'column';
  ramos.style.gap = '8px';

  for (const pId of PRIMEIRAS_CLASSES) {
    const info = CAMINHO[pId];
    const ramoBox = document.createElement('div');
    ramoBox.className = 'map-card';
    ramoBox.style.padding = '8px';
    ramoBox.style.display = 'grid';
    ramoBox.style.gridTemplateColumns = '1fr 1fr 1fr';
    ramoBox.style.gap = '6px';
    ramoBox.style.alignItems = 'center';

    const cel1 = document.createElement('div');
    cel1.style.gridRow = 'span 2';
    cel1.appendChild(
      criarNoArvore(pId, personagem.classe, alcancadas, ui.classeSelecionadaId, selecionar)
    );
    ramoBox.appendChild(cel1);

    for (const segId of info.segunda) {
      const transId = info.transcendida[segId] as ClasseId;
      const cel2 = document.createElement('div');
      cel2.style.display = 'flex';
      cel2.style.alignItems = 'center';
      cel2.style.gap = '4px';
      cel2.appendChild(
        criarNoArvore(segId as ClasseId, personagem.classe, alcancadas, ui.classeSelecionadaId, selecionar)
      );
      const seta = document.createElement('span');
      seta.style.fontSize = '10px';
      seta.style.color = '#a69fb1';
      seta.style.borderBottom = '1px dashed #7b5cff';
      seta.style.whiteSpace = 'nowrap';
      seta.textContent = 'após Renascer →';
      cel2.appendChild(seta);

      const cel3 = document.createElement('div');
      cel3.appendChild(
        criarNoArvore(transId, personagem.classe, alcancadas, ui.classeSelecionadaId, selecionar)
      );

      ramoBox.append(cel2, cel3);
    }

    ramos.appendChild(ramoBox);
  }
  treePanel.appendChild(ramos);
  grid.appendChild(treePanel);

  // Direita: detalhe ou comparação lado a lado
  const rightCol = document.createElement('div');
  if (ui.compararIds) {
    const compGrid = document.createElement('div');
    compGrid.style.display = 'grid';
    compGrid.style.gridTemplateColumns = '1fr 1fr';
    compGrid.style.gap = '8px';
    compGrid.append(
      renderizarCardDetalheClasse(CATALOGO_CLASSES[ui.compararIds[0]], personagem, aoIrParaMapa),
      renderizarCardDetalheClasse(CATALOGO_CLASSES[ui.compararIds[1]], personagem, aoIrParaMapa)
    );
    rightCol.appendChild(compGrid);
  } else {
    const defSel =
      CATALOGO_CLASSES[ui.classeSelecionadaId] ??
      CATALOGO_CLASSES[personagem.classe];
    rightCol.appendChild(renderizarCardDetalheClasse(defSel, personagem, aoIrParaMapa));
  }
  grid.appendChild(rightCol);
  container.appendChild(grid);
}
