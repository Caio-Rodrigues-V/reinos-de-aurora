import type { ConfiguracaoBot } from '../game/bot';
import {
  CATALOGO_CLASSES,
  PRIMEIRAS_CLASSES,
  SEGUNDAS_CLASSES_POR_PRIMEIRA,
  obterTodasHabilidadesClasse,
} from '../game/data/classes';
import { calcularEstatisticas } from '../game/formulas';
import { contarItemPorId } from '../game/inventory';
import {
  aplicarPerfilSugeridoClasse,
  aplicarRascunhoHabilidades,
  concluirProvaClasse,
  criarRascunhoHabilidades,
  decrementarRascunhoHabilidade,
  incrementarRascunhoHabilidade,
  iniciarProvaClasse,
  podeIniciarProvaClasse,
  type RascunhoHabilidades,
} from '../game/skills';
import type { Personagem } from '../game/types';

export interface EstadoSkillsUi {
  rascunho: RascunhoHabilidades | null;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoSkillsUi(): EstadoSkillsUi {
  return {
    rascunho: null,
    mensagem: 'Teste alterações no modo rascunho antes de aplicar.',
    erro: false,
  };
}

export function renderizarHabilidades(
  container: HTMLElement,
  personagem: Personagem,
  configBot: ConfiguracaoBot,
  ui: EstadoSkillsUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';

  if (!ui.rascunho) {
    ui.rascunho = criarRascunhoHabilidades(personagem);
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

  const skillsList = document.createElement('div');
  skillsList.className = 'slots-list';

  for (const hab of obterTodasHabilidadesClasse(personagem.classe)) {
    const nivelReal = personagem.habilidadesAprendidas[hab.id] ?? 0;
    const nivelRasc = rascunho.niveis[hab.id] ?? 0;

    const row = document.createElement('div');
    row.className = 'slot-row';

    const tipoTag = hab.tipo === 'passiva' ? 'Passiva' : `Ativa · ${hab.custoSp} SP`;
    const meta = document.createElement('div');
    meta.className = 'slot-meta';
    meta.innerHTML = `
      <strong>${hab.nome} (Nv. ${nivelRasc}/${hab.nivelMaximo})</strong>
      <span>${tipoTag} · ${hab.descricao}</span>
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
      rascunho.pontosRestantes <= 0 || nivelRasc >= hab.nivelMaximo;
    btnMais.addEventListener('click', () => {
      incrementarRascunhoHabilidade(personagem, rascunho, hab.id);
      aoAtualizar();
    });

    btns.append(btnMenos, btnMais);
    row.append(meta, btns);
    skillsList.appendChild(row);
  }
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

  rascActions.append(btnDescartar, btnAplicar);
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

  const opcoesEvolucao =
    personagem.classe === 'aprendiz'
      ? PRIMEIRAS_CLASSES
      : (SEGUNDAS_CLASSES_POR_PRIMEIRA[personagem.classe] ?? []);

  if (opcoesEvolucao.length > 0) {
    const checagem = podeIniciarProvaClasse(personagem);

    if (personagem.provaClasseAtiva) {
      const alvo = CATALOGO_CLASSES[personagem.provaClasseAtiva.classeAlvoId];
      const p = alvo.prova!;
      const qtdItens = contarItemPorId(personagem, p.itemId);

      const provaCard = document.createElement('div');
      provaCard.className = 'map-card selected';
      provaCard.innerHTML = `
        <strong>Prova em andamento: ${alvo.nome}</strong>
        <p class="map-desc">
          Abates: ${personagem.provaClasseAtiva.abatesAtual} / ${p.quantidadeAbates} ${p.monstroNome}<br/>
          Entrega: ${qtdItens} / ${p.quantidadeItem} ${p.itemNome}
        </p>
      `;

      const btnsProva = document.createElement('div');
      btnsProva.className = 'slot-buttons';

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

      const listClasses = document.createElement('div');
      listClasses.className = 'slots-list';
      for (const cId of opcoesEvolucao) {
        const cDef = CATALOGO_CLASSES[cId];
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong>${cDef.nome}</strong>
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

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  classPanel.appendChild(feedback);

  grid.appendChild(classPanel);
  container.appendChild(grid);
}
