import type { AcaoJogo } from '../game/actions';
import type { ConfiguracaoBot } from '../game/bot';
import { obterArteClasse } from '../game/data/arte';
import {
  CATALOGO_CLASSES,
  obterTodasHabilidadesClasse,
} from '../game/data/classes';
import {
  CAMINHO,
  COR_ELEMENTO,
  SKILLS,
  type Elemento,
  type TipoSkill,
} from '../game/data/skills';
import {
  chanceRealDropJogador,
  melhoresFontesItem,
} from '../game/drops';
import { contarItemPorId } from '../game/inventory';
import {
  bonusXpAlmasPercent,
  executarRenascer,
  obterPreviaRenascer,
} from '../game/rebirth';
import {
  aplicarPerfilSugeridoClasse,
  aplicarRascunhoHabilidades,
  concluirProvaClasse,
  criarRascunhoHabilidades,
  incrementarRascunhoHabilidade,
  iniciarProvaClasse,
  obterOpcoesEvolucaoClasse,
  podeIniciarProvaClasse,
  requisitosHabilidadeAtendidos,
  type RascunhoHabilidades,
} from '../game/skills';
import type { ClasseId, Personagem } from '../game/types';
import { criarHtmlIconeSkill } from './art/skillIcons';

export interface EstadoSkillsUi {
  rascunho: RascunhoHabilidades | null;
  niveisAoAbrir?: Record<string, number>;
  confirmarRenascer: boolean;
  abaClasseId?: ClasseId;
  skillSelecionadaId?: string;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoSkillsUi(): EstadoSkillsUi {
  return {
    rascunho: null,
    confirmarRenascer: false,
    mensagem: 'Clique em uma habilidade na árvore para ver detalhes e distribuir pontos.',
    erro: false,
  };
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

function obterAbasCaminhoJogador(personagem: Personagem): Array<{
  classeId: ClasseId;
  desbloqueada: boolean;
}> {
  const atual = personagem.classe;
  const baseApr: ClasseId = personagem.transcendido
    ? 'aprendiz-celeste'
    : 'aprendiz';

  if (atual === 'aprendiz' || atual === 'aprendiz-celeste') {
    return [{ classeId: atual, desbloqueada: true }];
  }

  for (const [prim, info] of Object.entries(CAMINHO)) {
    if (atual === prim) {
      const seg0 = info.segunda[0] as ClasseId;
      const trans0 = info.transcendida[seg0] as ClasseId;
      return [
        { classeId: baseApr, desbloqueada: true },
        { classeId: prim as ClasseId, desbloqueada: true },
        { classeId: seg0, desbloqueada: false },
        { classeId: trans0, desbloqueada: false },
      ];
    }
    if (info.segunda.includes(atual)) {
      const trans = info.transcendida[atual] as ClasseId;
      return [
        { classeId: baseApr, desbloqueada: true },
        { classeId: prim as ClasseId, desbloqueada: true },
        { classeId: atual, desbloqueada: true },
        { classeId: trans, desbloqueada: false },
      ];
    }
    for (const [seg, trans] of Object.entries(info.transcendida)) {
      if (atual === trans) {
        return [
          { classeId: baseApr, desbloqueada: true },
          { classeId: prim as ClasseId, desbloqueada: true },
          { classeId: seg as ClasseId, desbloqueada: true },
          { classeId: atual, desbloqueada: true },
        ];
      }
    }
  }

  return [{ classeId: atual, desbloqueada: true }];
}

export function renderizarHabilidades(
  container: HTMLElement,
  personagem: Personagem,
  configBot: ConfiguracaoBot,
  ui: EstadoSkillsUi,
  aoAtualizar: () => void,
  aoAbrirCodice?: (compararIds?: [ClasseId, ClasseId]) => void,
  isVip = false,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void,
  aoExecutarAcao?: (acao: AcaoJogo) => void
): void {
  container.innerHTML = '';

  if (!ui.niveisAoAbrir) {
    ui.niveisAoAbrir = { ...personagem.habilidadesAprendidas };
  }
  ui.rascunho = criarRascunhoHabilidades(personagem);
  const rascunho = ui.rascunho;
  const classeAtual = CATALOGO_CLASSES[personagem.classe];
  const abas = obterAbasCaminhoJogador(personagem);

  if (!ui.abaClasseId || !abas.some((a) => a.classeId === ui.abaClasseId)) {
    ui.abaClasseId = personagem.classe;
  }
  const abaAtualInfo =
    abas.find((a) => a.classeId === ui.abaClasseId) ?? abas[0];
  const abaClasseId = abaAtualInfo.classeId;
  const abaDesbloqueada = abaAtualInfo.desbloqueada;

  const classeParaSkills =
    abaClasseId === 'aprendiz-celeste' ? 'aprendiz' : abaClasseId;
  const skillsAba = SKILLS.filter((s) => s.classe === classeParaSkills);
  const todasHabsClasse = obterTodasHabilidadesClasse(personagem.classe);

  if (
    !ui.skillSelecionadaId ||
    !skillsAba.some((s) => s.id === ui.skillSelecionadaId)
  ) {
    ui.skillSelecionadaId = skillsAba[0]?.id;
  }

  const pontosGastosAba = skillsAba.reduce(
    (acc, s) => acc + (rascunho.niveis[s.id] ?? 0),
    0
  );

  // Painel principal: Árvore de Habilidades
  const treePanel = document.createElement('section');
  treePanel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `
    <h2>Árvore de Habilidades — ${CATALOGO_CLASSES[abaClasseId].nome}</h2>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <span class="points-pill">Livres: ${rascunho.pontosRestantes}</span>
      <span class="points-pill">Gastos na aba: ${pontosGastosAba}</span>
    </div>
  `;
  if (aoAbrirCodice) {
    const btnCodice = document.createElement('button');
    btnCodice.type = 'button';
    btnCodice.className = 'btn';
    btnCodice.textContent = 'Ver no Códice (C)';
    btnCodice.addEventListener('click', () => aoAbrirCodice());
    header.appendChild(btnCodice);
  }
  treePanel.appendChild(header);

  // Abas por classe do caminho
  const tabsRow = document.createElement('div');
  tabsRow.className = 'rpg-skill-tabs';
  for (const aba of abas) {
    const defC = CATALOGO_CLASSES[aba.classeId];
    const arte = obterArteClasse(
      aba.classeId,
      aba.classeId === 'aprendiz' || aba.classeId === 'aprendiz-celeste'
        ? personagem.visualAprendizId
        : undefined
    );
    const btnTab = document.createElement('button');
    btnTab.type = 'button';
    btnTab.className = `rpg-skill-tab${
      aba.classeId === abaClasseId ? ' active' : ''
    }${!aba.desbloqueada ? ' locked' : ''}`;
    btnTab.innerHTML = `
      <img src="${arte.faceset}" alt="" width="20" height="20" style="image-rendering:pixelated;border-radius:3px" />
      <span>${defC.nome}${aba.desbloqueada ? '' : ' 🔒'}</span>
    `;
    btnTab.addEventListener('click', () => {
      ui.abaClasseId = aba.classeId;
      const proxClasse =
        aba.classeId === 'aprendiz-celeste' ? 'aprendiz' : aba.classeId;
      ui.skillSelecionadaId = SKILLS.find((s) => s.classe === proxClasse)?.id;
      aoAtualizar();
    });
    tabsRow.appendChild(btnTab);
  }
  treePanel.appendChild(tabsRow);

  // Layout: Grade 7x5 à esquerda + Painel de Detalhe à direita (ou embaixo no mobile)
  const layout = document.createElement('div');
  layout.className = 'rpg-skill-layout';

  const gridWrap = document.createElement('div');
  gridWrap.className = 'rpg-skill-grid-wrap';
  const gridStage = document.createElement('div');
  gridStage.className = 'rpg-skill-grid-stage';

  // Linhas SVG entre skill e requisitos
  const maxCol = Math.max(1, ...skillsAba.map((s) => s.pos.col));
  const maxLin = Math.max(0, ...skillsAba.map((s) => s.pos.lin));
  const cols = maxCol + 1;
  const lins = maxLin + 1;

  const svgNs = 'http://www.w3.org/2000/svg';
  const svgLines = document.createElementNS(svgNs, 'svg');
  svgLines.setAttribute('class', 'rpg-skill-lines');
  svgLines.setAttribute('viewBox', `0 0 ${cols * 100} ${lins * 100}`);
  svgLines.setAttribute('preserveAspectRatio', 'none');

  gridStage.style.width = `${cols * 68}px`;
  gridStage.style.height = `${lins * 68}px`;

  for (const sk of skillsAba) {
    for (const req of sk.requisitos ?? []) {
      const origem = skillsAba.find((x) => x.id === req.id);
      if (!origem) continue;
      const x1 = origem.pos.col * 100 + 50;
      const y1 = origem.pos.lin * 100 + 50;
      const x2 = sk.pos.col * 100 + 50;
      const y2 = sk.pos.lin * 100 + 50;
      const cumprido = (rascunho.niveis[req.id] ?? 0) >= req.nivel;

      const path = document.createElementNS(svgNs, 'path');
      const midX = (x1 + x2) / 2;
      const d =
        y1 === y2
          ? `M ${x1} ${y1} L ${x2} ${y2}`
          : `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', cumprido ? 'var(--accent)' : 'var(--line)');
      path.setAttribute('stroke-width', cumprido ? '3' : '2');
      svgLines.appendChild(path);
    }
  }
  gridStage.appendChild(svgLines);

  const gridSlots = document.createElement('div');
  gridSlots.className = 'rpg-skill-grid';
  gridSlots.style.gridTemplateColumns = `repeat(${cols}, minmax(56px, 1fr))`;
  gridSlots.style.gridTemplateRows = `repeat(${lins}, minmax(56px, 1fr))`;

  for (const sk of skillsAba) {
    const nivelReal = personagem.habilidadesAprendidas[sk.id] ?? 0;
    const nivelRasc = rascunho.niveis[sk.id] ?? 0;
    const reqCheck = abaDesbloqueada
      ? requisitosHabilidadeAtendidos(personagem.classe, rascunho.niveis, sk.id)
      : { atendidos: false, faltando: ['Classe ainda não alcançada'] };
    const bloqueada = !abaDesbloqueada || (nivelRasc === 0 && !reqCheck.atendidos);
    const selecionada = ui.skillSelecionadaId === sk.id;
    const corEl = COR_ELEMENTO[sk.elemento];

    const node = document.createElement('button');
    node.type = 'button';
    node.className = `rpg-skill-node${selecionada ? ' selected' : ''}${
      bloqueada ? ' locked' : ''
    }`;
    node.style.gridColumn = String(sk.pos.col + 1);
    node.style.gridRow = String(sk.pos.lin + 1);
    node.style.borderColor = selecionada ? 'var(--accent)' : corEl;
    node.title = `${sk.nome} (${nivelRasc}/${sk.nivelMax})`;

    if (sk.tipo !== 'passiva' && nivelReal > 0) {
      node.draggable = true;
      node.addEventListener('dragstart', (ev) => {
        ev.dataTransfer?.setData('text/plain', sk.id);
      });
    }

    node.innerHTML = `
      ${criarHtmlIconeSkill(sk.id, sk.tipo, sk.elemento, {
        bloqueada,
        tamanho: 40,
      })}
      <span class="rpg-skill-lvl" style="color:${
        nivelRasc > 0 ? 'var(--accent-highlight)' : 'var(--text-muted)'
      }">${nivelRasc}/${sk.nivelMax}</span>
    `;
    node.addEventListener('click', () => {
      ui.skillSelecionadaId = sk.id;
      aoAtualizar();
    });

    gridSlots.appendChild(node);
  }

  gridStage.appendChild(gridSlots);
  gridWrap.appendChild(gridStage);
  layout.appendChild(gridWrap);

  // Painel lateral (ou embaixo no mobile): Detalhes da Skill selecionada
  const detailPanel = document.createElement('div');
  detailPanel.className = 'tooltip-box';
  detailPanel.style.marginTop = '0';

  const skSel =
    skillsAba.find((s) => s.id === ui.skillSelecionadaId) ?? skillsAba[0];

  if (skSel) {
    const nivelReal = personagem.habilidadesAprendidas[skSel.id] ?? 0;
    const nivelRasc = rascunho.niveis[skSel.id] ?? 0;
    const habMeta = todasHabsClasse.find((h) => h.id === skSel.id);
    const reqCheck = abaDesbloqueada
      ? requisitosHabilidadeAtendidos(
          personagem.classe,
          rascunho.niveis,
          skSel.id
        )
      : { atendidos: false, faltando: ['Classe ainda não alcançada'] };
    const bloqueada =
      !abaDesbloqueada || (nivelRasc === 0 && !reqCheck.atendidos);
    const corEl = COR_ELEMENTO[skSel.elemento];
    const custoSp =
      skSel.sp > 0
        ? Math.round(skSel.sp * (1 + Math.max(0, nivelRasc - 1) * 0.1))
        : 0;

    const reqHtml =
      skSel.requisitos && skSel.requisitos.length > 0
        ? skSel.requisitos
            .map((r) => {
              const defReq = SKILLS.find((x) => x.id === r.id);
              const nvAtualReq = rascunho.niveis[r.id] ?? 0;
              const ok = nvAtualReq >= r.nivel;
              return `<div style="font-size:12px;color:${
                ok ? 'var(--success)' : 'var(--danger)'
              }">• ${defReq?.nome ?? r.id} ${Math.min(nvAtualReq, r.nivel)}/${
                r.nivel
              } ${ok ? '✓' : '✗'}</div>`;
            })
            .join('')
        : '<div style="font-size:12px;color:var(--text-muted)">Sem pré-requisitos</div>';

    const proximoHtml =
      nivelRasc < skSel.nivelMax
        ? `<div style="margin-top:6px;font-size:12px;color:var(--text-muted)">Próximo (Nv.${
            nivelRasc + 1
          }): ${skSel.efeito}</div>`
        : `<div style="margin-top:6px;font-size:12px;color:var(--gold)">Nível máximo atingido!</div>`;

    detailPanel.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        ${criarHtmlIconeSkill(skSel.id, skSel.tipo, skSel.elemento, {
          bloqueada,
          tamanho: 44,
        })}
        <div>
          <strong style="font-family:var(--font-title);color:${corEl};font-size:15px">${skSel.nome} (${nivelRasc}/${skSel.nivelMax})</strong>
          <div style="font-size:12px;color:var(--text-muted)">
            ${ROTULO_TIPO[skSel.tipo]} · <span style="color:${corEl}">${
              ROTULO_ELEMENTO[skSel.elemento]
            }</span> · ${custoSp} SP · ${
              skSel.recargaSeg > 0 ? `recarga ${skSel.recargaSeg}s` : 'sem recarga'
            }
          </div>
        </div>
      </div>
      <div style="font-size:13px;color:var(--text);margin-bottom:4px">
        ${nivelRasc > 0 ? `Atual (Nv.${nivelRasc}): ` : ''}${skSel.efeito}
      </div>
      ${proximoHtml}
      <div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--line)">
        <div style="font-size:12px;color:var(--accent);font-weight:bold;margin-bottom:2px">Requisitos:</div>
        ${reqHtml}
      </div>
    `;

    if (skSel.tipo !== 'passiva' && nivelReal > 0) {
      const hintDrag = document.createElement('div');
      hintDrag.style.fontSize = '12px';
      hintDrag.style.color = 'var(--success)';
      hintDrag.style.marginTop = '6px';
      hintDrag.textContent =
        'Dica: arraste o ícone da árvore para a barra de atalhos (1–9).';
      detailPanel.appendChild(hintDrag);
    }

    if (abaDesbloqueada && habMeta) {
      const btns = document.createElement('div');
      btns.className = 'slot-buttons';
      btns.style.marginTop = '10px';

      const nivelAoAbrir = ui.niveisAoAbrir[skSel.id] ?? 0;
      const temDependenteUpado = SKILLS.some(
        (outra) =>
          (personagem.habilidadesAprendidas[outra.id] ?? 0) > 0 &&
          (outra.requisitos ?? []).some(
            (r) => r.id === skSel.id && nivelReal - 1 < r.nivel
          )
      );

      const btnMenos = document.createElement('button');
      btnMenos.type = 'button';
      btnMenos.className = 'btn';
      btnMenos.textContent = '- Remover';
      btnMenos.disabled = nivelReal <= nivelAoAbrir || temDependenteUpado;
      btnMenos.addEventListener('click', () => {
        const minPermitido = ui.niveisAoAbrir?.[skSel.id] ?? 0;
        const atual = rascunho.niveis[skSel.id] ?? 0;
        if (atual <= minPermitido) return;
        rascunho.niveis[skSel.id] = atual - 1;
        rascunho.pontosRestantes += 1;
        aplicarRascunhoHabilidades(personagem, rascunho);
        ui.rascunho = criarRascunhoHabilidades(personagem);
        aoExecutarAcao?.({
          tipo: 'aplicar_habilidades',
          niveis: { ...personagem.habilidadesAprendidas },
          pontosRestantes: personagem.pontosHabilidadeLivres,
        });
        aoAtualizar();
      });

      const btnMais = document.createElement('button');
      btnMais.type = 'button';
      btnMais.className = 'btn btn-plus';
      btnMais.textContent = '+ Upar';
      btnMais.title = 'Clique: +1 · Shift+clique: +10';
      btnMais.disabled =
        !reqCheck.atendidos ||
        rascunho.pontosRestantes <= 0 ||
        nivelRasc >= skSel.nivelMax;
      btnMais.addEventListener('click', (ev) => {
        const qtd = ev.shiftKey ? 10 : 1;
        let aplicados = 0;
        for (let i = 0; i < qtd; i += 1) {
          if (incrementarRascunhoHabilidade(personagem, rascunho, skSel.id)) {
            aplicados += 1;
          } else {
            break;
          }
        }
        if (aplicados <= 0) return;
        const res = aplicarRascunhoHabilidades(personagem, rascunho);
        ui.rascunho = criarRascunhoHabilidades(personagem);
        ui.mensagem =
          aplicados > 1
            ? `${skSel.nome} +${aplicados}!`
            : res.mensagem;
        ui.erro = !res.sucesso;
        aoExecutarAcao?.({
          tipo: 'aplicar_habilidades',
          niveis: { ...personagem.habilidadesAprendidas },
          pontosRestantes: personagem.pontosHabilidadeLivres,
        });
        aoAtualizar();
      });

      btns.append(btnMenos, btnMais);
      detailPanel.appendChild(btns);
    } else if (!abaDesbloqueada) {
      const lockMsg = document.createElement('div');
      lockMsg.className = 'bot-hint';
      lockMsg.style.marginTop = '8px';
      lockMsg.textContent =
        'Classe ainda não alcançada. Prévia somente leitura.';
      detailPanel.appendChild(lockMsg);
    }
  }

  layout.appendChild(detailPanel);
  treePanel.appendChild(layout);

  const rascActions = document.createElement('div');
  rascActions.className = 'actions-row';

  const btnSugerido = document.createElement('button');
  btnSugerido.type = 'button';
  btnSugerido.className = 'btn btn-tab active';
  btnSugerido.textContent = 'Distribuir sugerido';
  btnSugerido.disabled = rascunho.pontosRestantes <= 0;
  btnSugerido.addEventListener('click', () => {
    const ordemSug =
      classeAtual.perfilBotSugerido?.rotacaoHabilidades ?? [];
    const todas = obterTodasHabilidadesClasse(personagem.classe);
    const fila = [
      ...ordemSug,
      ...todas.map((h) => h.id).filter((id) => !ordemSug.includes(id)),
    ];
    let guard = 0;
    let distribuidos = 0;
    while (rascunho.pontosRestantes > 0 && guard < 100) {
      let progrediu = false;
      for (const hId of fila) {
        if (rascunho.pontosRestantes <= 0) break;
        if (incrementarRascunhoHabilidade(personagem, rascunho, hId)) {
          progrediu = true;
          distribuidos += 1;
        }
      }
      if (!progrediu) break;
      guard += 1;
    }
    if (distribuidos > 0) {
      aplicarRascunhoHabilidades(personagem, rascunho);
      ui.rascunho = criarRascunhoHabilidades(personagem);
      aoExecutarAcao?.({
        tipo: 'aplicar_habilidades',
        niveis: { ...personagem.habilidadesAprendidas },
        pontosRestantes: personagem.pontosHabilidadeLivres,
      });
    }
    ui.mensagem = `${distribuidos} pontos distribuídos`;
    ui.erro = false;
    aoAtualizar();
  });

  rascActions.append(btnSugerido);
  treePanel.appendChild(rascActions);
  container.appendChild(treePanel);

  // Abaixo: Classe e Evolução + Renascer
  const classPanel = document.createElement('section');
  classPanel.className = 'panel';
  classPanel.style.marginTop = '12px';
  classPanel.innerHTML = `
    <div class="panel-header">
      <h2>Classe e Evolução</h2>
      <span class="points-pill">${classeAtual.nome} (Nv. ${personagem.nivelClasse}/${classeAtual.nivelClasseMaximo})</span>
    </div>
  `;

  const infoClasse = document.createElement('div');
  infoClasse.className = 'tooltip-box';
  infoClasse.innerHTML = `
    <div class="tooltip-title">${classeAtual.nome}</div>
    <div>${classeAtual.descricao}</div>
    <div style="margin-top:6px;color:#cbd5f0">Armas permitidas: ${classeAtual.armasPermitidas.join(', ')}</div>
  `;
  classPanel.appendChild(infoClasse);

  if (classeAtual.perfilBotSugerido) {
    const btnPreset = document.createElement('button');
    btnPreset.type = 'button';
    btnPreset.className = 'btn';
    btnPreset.textContent = `Aplicar perfil de bot sugerido (${classeAtual.nome})`;
    btnPreset.addEventListener('click', () => {
      const res = aplicarPerfilSugeridoClasse(personagem, configBot);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });
    classPanel.appendChild(btnPreset);
  }

  const opcoesEvolucao = obterOpcoesEvolucaoClasse(personagem);
  if (opcoesEvolucao.length > 0) {
    const checagem = podeIniciarProvaClasse(personagem);
    if (personagem.provaClasseAtiva) {
      const alvo = CATALOGO_CLASSES[personagem.provaClasseAtiva.classeAlvoId];
      const p = alvo.prova!;
      const qtdItens = contarItemPorId(personagem, p.itemId);
      const faltaProva = Math.max(0, p.quantidadeItem - qtdItens);
      const fonteProva =
        faltaProva > 0 ? melhoresFontesItem(p.itemId, 1)[0] : undefined;
      const faltaHtml =
        faltaProva > 0
          ? `<br/><span style="color:#ffd75e">Faltam ${faltaProva} ${p.itemNome}${
              fonteProva
                ? ` · dropa de ${fonteProva.monstroNome} (${fonteProva.mapaNome}, ${chanceRealDropJogador(
                    fonteProva.chancePercent,
                    fonteProva.nivel,
                    personagem,
                    isVip
                  ).toFixed(1)}%)`
                : ''
            }</span>`
          : '';

      const provaCard = document.createElement('div');
      provaCard.className = 'map-card selected';
      provaCard.innerHTML = `
        <strong>Prova em andamento: ${alvo.nome}</strong>
        <p class="map-desc">
          Abates: ${personagem.provaClasseAtiva.abatesAtual} / ${p.quantidadeAbates} ${p.monstroNome}<br/>
          Entrega: ${qtdItens} / ${p.quantidadeItem} ${p.itemNome}${faltaHtml}
        </p>
      `;
      const btnsProva = document.createElement('div');
      btnsProva.className = 'slot-buttons';
      if (fonteProva && aoCacarAqui) {
        const btnCacarProva = document.createElement('button');
        btnCacarProva.type = 'button';
        btnCacarProva.className = 'btn';
        btnCacarProva.textContent = 'Caçar aqui';
        btnCacarProva.addEventListener('click', () =>
          aoCacarAqui(fonteProva.mapaId, fonteProva.monstroId)
        );
        btnsProva.appendChild(btnCacarProva);
      }
      const btnConcluir = document.createElement('button');
      btnConcluir.type = 'button';
      btnConcluir.className = 'btn btn-tab active';
      btnConcluir.textContent = 'Concluir Prova';
      btnConcluir.addEventListener('click', () => {
        const res = aoExecutarAcao
          ? (aoExecutarAcao({ tipo: 'concluir_prova' }) as unknown as { sucesso: boolean; mensagem: string })
          : concluirProvaClasse(personagem);
        ui.rascunho = criarRascunhoHabilidades(personagem);
        ui.abaClasseId = personagem.classe;
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      const btnCancelar = document.createElement('button');
      btnCancelar.type = 'button';
      btnCancelar.className = 'btn';
      btnCancelar.textContent = 'Cancelar';
      btnCancelar.addEventListener('click', () => {
        personagem.provaClasseAtiva = null;
        ui.mensagem = 'Prova cancelada.';
        ui.erro = false;
        aoAtualizar();
      });
      btnsProva.append(btnConcluir, btnCancelar);
      provaCard.appendChild(btnsProva);
      classPanel.appendChild(provaCard);
    } else {
      const aviso = document.createElement('div');
      aviso.className = 'bot-hint';
      aviso.textContent = checagem.motivo;
      classPanel.appendChild(aviso);

      if (aoAbrirCodice && opcoesEvolucao.length === 2) {
        const btnComp = document.createElement('button');
        btnComp.type = 'button';
        btnComp.className = 'btn btn-tab active';
        btnComp.style.marginBottom = '8px';
        btnComp.textContent = 'Comparar opções no Códice';
        btnComp.addEventListener('click', () =>
          aoAbrirCodice([opcoesEvolucao[0], opcoesEvolucao[1]])
        );
        classPanel.appendChild(btnComp);
      }

      const listClasses = document.createElement('div');
      listClasses.className = 'slots-list';
      for (const cId of opcoesEvolucao) {
        const cDef = CATALOGO_CLASSES[cId];
        const arteC = obterArteClasse(cId);
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong style="display:flex;align-items:center;gap:8px">
              <img src="${arteC.faceset}" alt="" width="28" height="28" style="image-rendering:pixelated;border-radius:4px" />
              <span>${cDef.nome}</span>
            </strong>
            <span>Armas: ${cDef.armasPermitidas.join(', ')} · Prova: ${
              cDef.prova?.quantidadeAbates
            }x ${cDef.prova?.monstroNome} + ${cDef.prova?.quantidadeItem}x ${
              cDef.prova?.itemNome
            }</span>
          </div>
        `;
        const btnIniciar = document.createElement('button');
        btnIniciar.type = 'button';
        btnIniciar.className = 'btn';
        btnIniciar.textContent = 'Escolher';
        btnIniciar.disabled = !checagem.pode;
        btnIniciar.addEventListener('click', () => {
          const res = aoExecutarAcao
            ? (aoExecutarAcao({ tipo: 'iniciar_prova', classeAlvoId: cId }) as unknown as { sucesso: boolean; mensagem: string })
            : iniciarProvaClasse(personagem, cId);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        row.appendChild(btnIniciar);
        listClasses.appendChild(row);
      }
      classPanel.appendChild(listClasses);
    }
  }

  // Seção Renascer (Transclasse)
  const previaRenascer = obterPreviaRenascer(personagem);
  const bonusAtualXp = bonusXpAlmasPercent(personagem.almasEstelares ?? 0);
  const rebirthCard = document.createElement('div');
  rebirthCard.className = 'tooltip-box';
  rebirthCard.innerHTML = `
    <div class="tooltip-title">Renascer (Transclasse) · Renascimentos: ${
      personagem.renascimentos ?? 0
    }/5 · Almas Estelares: ${personagem.almasEstelares ?? 0} (+${bonusAtualXp}% XP)</div>
    <div>Requer Nível Base 99 e Nível de Classe 50 na 2ª classe. Volta ao Nv. 1 como <strong>Aprendiz Celeste</strong>, mantendo itens, equipamentos e cartas.</div>
    <div class="tooltip-deltas">
      <span class="delta-chip">+${previaRenascer.almasGanhas} Almas Estelares</span>
      <span class="delta-chip">XP Permanente: +${previaRenascer.bonusXpPercentDepois}%</span>
      <span class="delta-chip">Pontos iniciais: ${previaRenascer.pontosAtributoIniciaisDepois}</span>
    </div>
    <div class="tooltip-deltas" style="margin-top:4px">
      ${previaRenascer.marcos
        .map(
          (m) =>
            `<span class="delta-chip" style="${
              m.desbloqueado ? 'border-color:#5fae4f;color:#8fdc5a' : ''
            }">${m.descricao}</span>`
        )
        .join('')}
    </div>
  `;

  if (!previaRenascer.pode) {
    const reqMsg = document.createElement('div');
    reqMsg.className = 'bot-hint';
    reqMsg.textContent = previaRenascer.motivo;
    rebirthCard.appendChild(reqMsg);
  } else if (!ui.confirmarRenascer) {
    const btnRenascer = document.createElement('button');
    btnRenascer.type = 'button';
    btnRenascer.className = 'btn btn-tab active';
    btnRenascer.textContent = 'Renascer como Aprendiz Celeste';
    btnRenascer.addEventListener('click', () => {
      ui.confirmarRenascer = true;
      aoAtualizar();
    });
    rebirthCard.appendChild(btnRenascer);
  } else {
    const confirmBtns = document.createElement('div');
    confirmBtns.className = 'slot-buttons';
    const btnConf = document.createElement('button');
    btnConf.type = 'button';
    btnConf.className = 'btn btn-tab active';
    btnConf.textContent = 'Confirmar Renascimento';
    btnConf.addEventListener('click', () => {
      const res = aoExecutarAcao
        ? (aoExecutarAcao({ tipo: 'renascer' }) as unknown as { sucesso: boolean; mensagem: string })
        : executarRenascer(personagem);
      ui.confirmarRenascer = false;
      ui.rascunho = criarRascunhoHabilidades(personagem);
      ui.abaClasseId = personagem.classe;
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });
    const btnCanc = document.createElement('button');
    btnCanc.type = 'button';
    btnCanc.className = 'btn';
    btnCanc.textContent = 'Cancelar';
    btnCanc.addEventListener('click', () => {
      ui.confirmarRenascer = false;
      aoAtualizar();
    });
    confirmBtns.append(btnConf, btnCanc);
    rebirthCard.appendChild(confirmBtns);
  }
  classPanel.appendChild(rebirthCard);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  classPanel.appendChild(feedback);

  container.appendChild(classPanel);
}
