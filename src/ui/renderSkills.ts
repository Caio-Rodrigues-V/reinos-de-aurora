import type { ConfiguracaoBot } from '../game/bot';
import { obterArteClasse } from '../game/data/arte';
import {
  CATALOGO_CLASSES,
  obterTodasHabilidadesClasse,
} from '../game/data/classes';
import { COR_ELEMENTO, SKILLS } from '../game/data/skills';
import { calcularEstatisticas } from '../game/formulas';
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
  decrementarRascunhoHabilidade,
  incrementarRascunhoHabilidade,
  iniciarProvaClasse,
  obterOpcoesEvolucaoClasse,
  podeIniciarProvaClasse,
  requisitosHabilidadeAtendidos,
  type RascunhoHabilidades,
} from '../game/skills';
import type { ClasseId, Personagem } from '../game/types';
import {
  criarHtmlIconeSkill,
  criarTooltipSkillHtml,
  vincularTooltipSkill,
} from './art/skillIcons';

export interface EstadoSkillsUi {
  rascunho: RascunhoHabilidades | null;
  confirmarRenascer: boolean;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoSkillsUi(): EstadoSkillsUi {
  return {
    rascunho: null,
    confirmarRenascer: false,
    mensagem: 'Teste alterações no modo rascunho antes de aplicar.',
    erro: false,
  };
}

export function renderizarHabilidades(
  container: HTMLElement,
  personagem: Personagem,
  configBot: ConfiguracaoBot,
  ui: EstadoSkillsUi,
  aoAtualizar: () => void,
  aoAbrirCodice?: (compararIds?: [ClasseId, ClasseId]) => void,
  isVip = false,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void
): void {
  container.innerHTML = '';

  if (!ui.rascunho) {
    ui.rascunho = criarRascunhoHabilidades(personagem);
  } else {
    let gastosNoRascunho = 0;
    for (const [id, nv] of Object.entries(ui.rascunho.niveis)) {
      const real = personagem.habilidadesAprendidas[id] ?? 0;
      if (nv < real) {
        ui.rascunho.niveis[id] = real;
      } else {
        gastosNoRascunho += nv - real;
      }
    }
    for (const [id, real] of Object.entries(personagem.habilidadesAprendidas)) {
      if ((ui.rascunho.niveis[id] ?? 0) < real) {
        ui.rascunho.niveis[id] = real;
      }
    }
    ui.rascunho.pontosRestantes = Math.max(
      0,
      personagem.pontosHabilidadeLivres - gastosNoRascunho
    );
  }
  const rascunho = ui.rascunho;
  const classeAtual = CATALOGO_CLASSES[personagem.classe];

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Habilidades da classe + Modo Rascunho
  const skillsPanel = document.createElement('section');
  skillsPanel.className = 'panel';
  skillsPanel.innerHTML = `
    <div class="panel-header">
      <h2>Habilidades — ${classeAtual.nome}</h2>
      <span class="points-pill">Pts no rascunho: ${rascunho.pontosRestantes}</span>
    </div>
  `;
  if (aoAbrirCodice) {
    const btnCodice = document.createElement('button');
    btnCodice.type = 'button';
    btnCodice.className = 'btn';
    btnCodice.style.marginBottom = '8px';
    btnCodice.textContent = 'Ver no Códice (C)';
    btnCodice.addEventListener('click', () => aoAbrirCodice());
    skillsPanel.appendChild(btnCodice);
  }

  const skillsList = document.createElement('div');
  skillsList.className = 'slots-list';

  // Agrupa em colunas/etapas da árvore (1ª classe -> 2ª classe -> Transcendida)
  const todasSkills = obterTodasHabilidadesClasse(personagem.classe);
  const grupos = Array.from(new Set(todasSkills.map((h) => h.classe)));

  const treeColumns = document.createElement('div');
  treeColumns.className = 'skill-tree-cols';

  for (const grupoClasse of grupos) {
    const col = document.createElement('div');
    col.className = 'skill-tree-col';
    const nomeGrupo =
      CATALOGO_CLASSES[grupoClasse as ClasseId]?.nome ?? grupoClasse;
    col.innerHTML = `<div class="skill-col-title">${nomeGrupo}</div>`;

    for (const hab of todasSkills.filter((h) => h.classe === grupoClasse)) {
      const nivelReal = personagem.habilidadesAprendidas[hab.id] ?? 0;
      const nivelRasc = rascunho.niveis[hab.id] ?? 0;
      const req = requisitosHabilidadeAtendidos(
        personagem.classe,
        rascunho.niveis,
        hab.id
      );

      const row = document.createElement('div');
      row.className = req.atendidos ? 'slot-row' : 'slot-row skill-locked';
      if (!req.atendidos) {
        row.style.opacity = '0.55';
      }
      if (hab.tipo !== 'passiva' && nivelReal > 0) {
        row.draggable = true;
        row.style.cursor = 'grab';
        row.addEventListener('dragstart', (ev) => {
          ev.dataTransfer?.setData('text/plain', hab.id);
        });
      }
      const skillDef = SKILLS.find((x) => x.id === hab.id);
      if (skillDef) {
        vincularTooltipSkill(row, () =>
          criarTooltipSkillHtml(skillDef, nivelRasc, req.faltando)
        );
      }

      const recargaSeg = Math.round((hab.recargaTicks / 4) * 10) / 10;
      const corEl = COR_ELEMENTO[hab.elemento];
      const reqTexto =
        hab.requisitos && hab.requisitos.length > 0
          ? ` · Req: ${hab.requisitos
              .map((r) => `${r.id} Nv.${r.nivel}`)
              .join(', ')}`
          : '';
      const infoDetalhe = `${hab.tipo.toUpperCase()} · <span style="color:${corEl}">${
        hab.elemento
      }</span> · ${hab.custoSp} SP · ${recargaSeg}s${reqTexto}`;

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      meta.title = `${hab.nome}\nTipo: ${hab.tipo} | Elemento: ${hab.elemento}\nSP: ${hab.custoSp} | Recarga: ${recargaSeg}s\n${hab.descricao}${
        req.faltando.length > 0 ? `\nFalta: ${req.faltando.join(', ')}` : ''
      }`;
      meta.innerHTML = `
        <strong style="display:flex;align-items:center;gap:8px">
          ${criarHtmlIconeSkill(hab.id, hab.tipo, hab.elemento, {
            bloqueada: nivelRasc === 0 && !req.atendidos,
            tamanho: 32,
          })}
          <span>${hab.nome} (${nivelRasc}/${hab.nivelMaximo})</span>
        </strong>
        <span>${infoDetalhe}</span>
        <span>${hab.descricao}</span>
      `;

      const btns = document.createElement('div');
      btns.className = 'slot-buttons';

      const btnMenos = document.createElement('button');
      btnMenos.type = 'button';
      btnMenos.className = 'btn';
      btnMenos.textContent = '-';
      btnMenos.disabled = nivelRasc <= nivelReal;
      btnMenos.addEventListener('click', () => {
        decrementarRascunhoHabilidade(personagem, rascunho, hab.id);
        aoAtualizar();
      });

      const btnMais = document.createElement('button');
      btnMais.type = 'button';
      btnMais.className = 'btn btn-plus';
      btnMais.style.width = '30px';
      btnMais.style.height = '30px';
      btnMais.textContent = '+';
      btnMais.disabled =
        !req.atendidos ||
        rascunho.pontosRestantes <= 0 ||
        nivelRasc >= hab.nivelMaximo;
      btnMais.addEventListener('click', () => {
        incrementarRascunhoHabilidade(personagem, rascunho, hab.id);
        aoAtualizar();
      });

      btns.append(btnMenos, btnMais);
      row.append(meta, btns);
      col.appendChild(row);
    }

    treeColumns.appendChild(col);
  }

  skillsList.appendChild(treeColumns);
  skillsPanel.appendChild(skillsList);

  // Prévia do rascunho nas estatísticas
  const statsAtuais = calcularEstatisticas(personagem);
  const personagemRascunho: Personagem = {
    ...personagem,
    habilidadesAprendidas: { ...rascunho.niveis },
  };
  const statsPrev = calcularEstatisticas(personagemRascunho);

  const previewBox = document.createElement('div');
  previewBox.className = 'tooltip-box';
  previewBox.innerHTML = `
    <div class="tooltip-title">Prévia do rascunho (antes de aplicar)</div>
    <div class="tooltip-deltas">
      <span class="delta-chip">ATQ: ${statsAtuais.ataqueFisico} → ${statsPrev.ataqueFisico}</span>
      <span class="delta-chip">ATQM: ${statsAtuais.ataqueMagico} → ${statsPrev.ataqueMagico}</span>
      <span class="delta-chip">DEF: ${statsAtuais.defesaFisica} → ${statsPrev.defesaFisica}</span>
      <span class="delta-chip">Esquiva: ${statsAtuais.esquiva} → ${statsPrev.esquiva}</span>
      <span class="delta-chip">Crítico: ${statsAtuais.critico}% → ${statsPrev.critico}%</span>
      <span class="delta-chip">HP Máx: ${statsAtuais.hpMaximo} → ${statsPrev.hpMaximo}</span>
    </div>
  `;
  skillsPanel.appendChild(previewBox);

  const rascActions = document.createElement('div');
  rascActions.className = 'actions-row';

  const btnDescartar = document.createElement('button');
  btnDescartar.type = 'button';
  btnDescartar.className = 'btn';
  btnDescartar.textContent = 'Descartar rascunho';
  btnDescartar.addEventListener('click', () => {
    ui.rascunho = criarRascunhoHabilidades(personagem);
    ui.mensagem = 'Rascunho restaurado.';
    ui.erro = false;
    aoAtualizar();
  });

  const btnAplicar = document.createElement('button');
  btnAplicar.type = 'button';
  btnAplicar.className = 'btn btn-tab active';
  btnAplicar.textContent = 'Aplicar habilidades';
  btnAplicar.addEventListener('click', () => {
    const res = aplicarRascunhoHabilidades(personagem, rascunho);
    ui.rascunho = criarRascunhoHabilidades(personagem);
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    aoAtualizar();
  });

  const btnSugerido = document.createElement('button');
  btnSugerido.type = 'button';
  btnSugerido.className = 'btn';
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
    while (rascunho.pontosRestantes > 0 && guard < 100) {
      let progrediu = false;
      for (const hId of fila) {
        if (rascunho.pontosRestantes <= 0) break;
        if (incrementarRascunhoHabilidade(personagem, rascunho, hId)) {
          progrediu = true;
        }
      }
      if (!progrediu) break;
      guard += 1;
    }
    ui.mensagem = 'Pontos distribuídos no rascunho conforme a classe. Clique em Aplicar!';
    ui.erro = false;
    aoAtualizar();
  });

  rascActions.append(btnDescartar, btnSugerido, btnAplicar);
  skillsPanel.appendChild(rascActions);
  grid.appendChild(skillsPanel);

  // Direita: Classe atual, Armas permitidas, Perfil sugerido e Prova de 1ª Classe
  const classPanel = document.createElement('section');
  classPanel.className = 'panel';
  classPanel.innerHTML = `
    <div class="panel-header">
      <h2>Classe e Evolução</h2>
      <span class="points-pill">${classeAtual.nome} (Nv. ${personagem.nivelClasse}/${classeAtual.nivelClasseMaximo})</span>
    </div>
  `;

  const infoClasse = document.createElement('div');
  infoClasse.className = 'tooltip-box';
  infoClasse.innerHTML = `
    <div class="tooltip-title">Armas permitidas: ${classeAtual.armasPermitidas.join(', ')}</div>
    <div>${classeAtual.descricao}</div>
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
      const fonteProva = faltaProva > 0 ? melhoresFontesItem(p.itemId, 1)[0] : undefined;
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
        btnCacarProva.addEventListener('click', () => {
          aoCacarAqui(fonteProva.mapaId, fonteProva.monstroId);
        });
        btnsProva.appendChild(btnCacarProva);
      }

      const btnConcluir = document.createElement('button');
      btnConcluir.type = 'button';
      btnConcluir.className = 'btn btn-tab active';
      btnConcluir.textContent = 'Concluir Prova';
      btnConcluir.addEventListener('click', () => {
        const res = concluirProvaClasse(personagem);
        ui.rascunho = criarRascunhoHabilidades(personagem);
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
          const res = iniciarProvaClasse(personagem, cId);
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
      const res = executarRenascer(personagem);
      ui.confirmarRenascer = false;
      ui.rascunho = criarRascunhoHabilidades(personagem);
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

  grid.appendChild(classPanel);
  container.appendChild(grid);
}
