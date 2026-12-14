import {
  entregarContrato,
  garantirQuadroDoDia,
  progressoContrato,
} from '../game/contracts';
import { obterTodasHabilidadesClasse } from '../game/data/classes';
import {
  CATALOGO_ITENS,
  ROTULOS_RARIDADE,
  type CategoriaItem,
  type RaridadeItem,
} from '../game/data/items';
import {
  MAPAS,
  obterElementoMonstro,
  type DefinicaoMonstro,
} from '../game/data/maps';
import { COR_ELEMENTO } from '../game/data/skills';
import {
  chanceRealDropJogador,
  indiceFontes,
  melhoresFontesItem,
} from '../game/drops';
import {
  ROTULO_ELEMENTO,
  fraquezaElemental,
  multiplicadorDiferencaNivel,
  simularDanoContraMonstro,
} from '../game/formulas';
import { METAS_DIARIO, calcularBonusDiario } from '../game/journal';
import {
  CATALOGO_MASCOTES,
  CATALOGO_MONTARIAS,
  alimentarMascote,
  bonusColecaoEstabuloPercent,
  comprarMontaria,
  definirMascoteAtivo,
  evoluirMascote,
} from '../game/pets';
import {
  CATALOGO_MISSOES,
  resgatarRecompensaMissao,
} from '../game/missions';
import type { SaveJogo } from '../game/save';
import type { WikiDestino } from '../game/wikiSearch';
import {
  renderizarAbaClassesWiki,
  renderizarAbaMecanicasWiki,
  renderizarAbaReceitasWiki,
  renderizarAbaRunasWiki,
  renderizarBuscaGlobalWiki,
  renderizarDetalheWiki,
} from './renderWiki';

export type SubAbaEnciclopedia =
  | 'missoes'
  | 'quadro'
  | 'diario'
  | 'calculadora'
  | 'monstros'
  | 'itens'
  | 'mapas'
  | 'mascotes'
  | 'classes'
  | 'receitas'
  | 'runas'
  | 'mecanicas';

export interface EstadoEnciclopediaUi {
  subAba: SubAbaEnciclopedia;
  busca: string;
  buscaGlobal?: string;
  historicoWiki?: WikiDestino[];
  paginaWikiAtual?: WikiDestino | null;
  mecanicaSelecionadaId?: string;
  filtroCategoriaItem?: 'todos' | CategoriaItem;
  filtroRaridadeItem?: 'todos' | RaridadeItem;
  calcMonstroId: string;
  calcHabilidadeId: string;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoEnciclopediaUi(): EstadoEnciclopediaUi {
  return {
    subAba: 'missoes',
    busca: '',
    buscaGlobal: '',
    historicoWiki: [],
    paginaWikiAtual: null,
    mecanicaSelecionadaId: 'mec-dano-elementos',
    calcMonstroId: MAPAS[0].monstros[0].id,
    calcHabilidadeId: '',
    mensagem: 'Explore a Wiki, o Diário de caça e as Missões.',
    erro: false,
  };
}

const SUB_ABAS: Array<{ id: SubAbaEnciclopedia; label: string }> = [
  { id: 'missoes', label: 'Missões' },
  { id: 'quadro', label: 'Quadro' },
  { id: 'diario', label: 'Diário de Caça' },
  { id: 'calculadora', label: 'Calculadora' },
  { id: 'monstros', label: 'Monstros' },
  { id: 'itens', label: 'Itens' },
  { id: 'mapas', label: 'Mapas' },
  { id: 'mascotes', label: 'Mascotes' },
  { id: 'classes', label: 'Classes' },
  { id: 'receitas', label: 'Receitas' },
  { id: 'runas', label: 'Runas' },
  { id: 'mecanicas', label: 'Mecânicas' },
];

export function renderizarEnciclopedia(
  container: HTMLElement,
  save: SaveJogo,
  ui: EstadoEnciclopediaUi,
  aoAtualizar: () => void,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `<h2>Wiki de Reinos de Aurora</h2>`;

  const navWiki = (dest: WikiDestino) => {
    if (!ui.historicoWiki) ui.historicoWiki = [];
    if (ui.paginaWikiAtual) {
      ui.historicoWiki.push(ui.paginaWikiAtual);
    }
    ui.paginaWikiAtual = dest;
    ui.buscaGlobal = '';
    aoAtualizar();
  };

  const barraGlobal = document.createElement('div');
  barraGlobal.style.cssText =
    'display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap';
  if ((ui.historicoWiki?.length ?? 0) > 0 || ui.paginaWikiAtual) {
    const btnVoltar = document.createElement('button');
    btnVoltar.type = 'button';
    btnVoltar.className = 'btn';
    btnVoltar.textContent = '← Voltar';
    btnVoltar.addEventListener('click', () => {
      const ant = ui.historicoWiki?.pop() ?? null;
      ui.paginaWikiAtual = ant;
      aoAtualizar();
    });
    barraGlobal.appendChild(btnVoltar);
  }
  const inpGlobal = document.createElement('input');
  inpGlobal.type = 'search';
  inpGlobal.className = 'name-input';
  inpGlobal.style.flex = '1';
  inpGlobal.style.minWidth = '200px';
  inpGlobal.placeholder =
    'Busca global na Wiki (itens, monstros, mapas, receitas, runas, classes, mecânicas)...';
  inpGlobal.value = ui.buscaGlobal ?? '';
  inpGlobal.addEventListener('input', () => {
    ui.buscaGlobal = inpGlobal.value;
    if (ui.buscaGlobal.trim()) {
      ui.paginaWikiAtual = null;
    }
    aoAtualizar();
  });
  barraGlobal.appendChild(inpGlobal);

  const subTabs = document.createElement('div');
  subTabs.className = 'nav-tabs';
  for (const s of SUB_ABAS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className =
      !ui.paginaWikiAtual && !(ui.buscaGlobal ?? '').trim() && ui.subAba === s.id
        ? 'btn btn-tab active'
        : 'btn btn-tab';
    b.textContent = s.label;
    b.addEventListener('click', () => {
      ui.paginaWikiAtual = null;
      ui.buscaGlobal = '';
      ui.subAba = s.id;
      aoAtualizar();
    });
    subTabs.appendChild(b);
  }
  header.appendChild(subTabs);
  panel.appendChild(header);
  panel.appendChild(barraGlobal);

  if ((ui.buscaGlobal ?? '').trim()) {
    const hostBusca = document.createElement('div');
    renderizarBuscaGlobalWiki(hostBusca, ui.buscaGlobal!.trim(), navWiki);
    panel.appendChild(hostBusca);
    container.appendChild(panel);
    return;
  }

  if (ui.paginaWikiAtual) {
    const hostDet = document.createElement('div');
    renderizarDetalheWiki(
      hostDet,
      ui.paginaWikiAtual,
      save,
      navWiki,
      aoCacarAqui
    );
    panel.appendChild(hostDet);
    container.appendChild(panel);
    return;
  }

  if (ui.subAba === 'classes') {
    const host = document.createElement('div');
    renderizarAbaClassesWiki(host, save, aoAtualizar, aoCacarAqui);
    panel.appendChild(host);
    container.appendChild(panel);
    return;
  }
  if (ui.subAba === 'receitas') {
    const host = document.createElement('div');
    renderizarAbaReceitasWiki(host, navWiki);
    panel.appendChild(host);
    container.appendChild(panel);
    return;
  }
  if (ui.subAba === 'runas') {
    const host = document.createElement('div');
    renderizarAbaRunasWiki(host, save, navWiki);
    panel.appendChild(host);
    container.appendChild(panel);
    return;
  }
  if (ui.subAba === 'mecanicas') {
    const host = document.createElement('div');
    renderizarAbaMecanicasWiki(
      host,
      ui.mecanicaSelecionadaId ?? 'mec-dano-elementos',
      (id) => {
        ui.mecanicaSelecionadaId = id;
        aoAtualizar();
      }
    );
    panel.appendChild(host);
    container.appendChild(panel);
    return;
  }

  if (ui.subAba === 'missoes') {
    const trilhaAtual = save.trilhaMissao ?? 'com-historia';
    if (!save.trilhaMissao) {
      save.trilhaMissao = 'com-historia';
    }

    const switchRow = document.createElement('div');
    switchRow.className = 'actions-row';
    switchRow.innerHTML = `<span>Trilha ativa: <strong>${
      trilhaAtual === 'com-historia' ? 'Com história' : 'Direto ao ponto'
    }</strong></span>`;

    const btnsTrilha = document.createElement('div');
    btnsTrilha.className = 'slot-buttons';

    const btnHist = document.createElement('button');
    btnHist.type = 'button';
    btnHist.className =
      trilhaAtual === 'com-historia' ? 'btn btn-tab active' : 'btn';
    btnHist.textContent = 'Com história';
    btnHist.addEventListener('click', () => {
      save.trilhaMissao = 'com-historia';
      ui.mensagem = 'Trilha alterada para "Com história".';
      ui.erro = false;
      aoAtualizar();
    });

    const btnDir = document.createElement('button');
    btnDir.type = 'button';
    btnDir.className =
      trilhaAtual === 'direto-ao-ponto' ? 'btn btn-tab active' : 'btn';
    btnDir.textContent = 'Direto ao ponto';
    btnDir.addEventListener('click', () => {
      save.trilhaMissao = 'direto-ao-ponto';
      ui.mensagem = 'Trilha alterada para "Direto ao ponto".';
      ui.erro = false;
      aoAtualizar();
    });

    btnsTrilha.append(btnHist, btnDir);
    switchRow.appendChild(btnsTrilha);
    panel.appendChild(switchRow);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const m of CATALOGO_MISSOES.filter((x) => x.trilha === trilhaAtual)) {
      const chefes = save.estadoCaca.chefesDerrotados ?? save.chefesDerrotados ?? {};
      const jaResgatada = save.missoesConcluidas.includes(m.id);
      const concluida = m.verificarConcluida(
        save.personagem,
        save.diarioAbates,
        chefes
      );

      const card = document.createElement('div');
      card.className = jaResgatada
        ? 'map-card'
        : concluida
          ? 'map-card selected'
          : 'map-card';
      card.innerHTML = `
        <div class="map-head">
          <strong>${m.titulo}</strong>
          <span class="risk-badge ${
            jaResgatada ? 'risk-safe' : concluida ? 'risk-warn' : 'risk-danger'
          }">${jaResgatada ? 'Resgatada' : concluida ? 'Pronta' : 'Em andamento'}</span>
        </div>
        ${m.narrativa ? `<p class="map-desc">${m.narrativa}</p>` : ''}
        <p class="map-desc">Objetivo: ${m.objetivoTexto} · Recompensa: ${m.recompensaCoroas} Coroas</p>
      `;

      if (!jaResgatada) {
        const btnResgatar = document.createElement('button');
        btnResgatar.type = 'button';
        btnResgatar.className = 'btn';
        btnResgatar.disabled = !concluida;
        btnResgatar.textContent = concluida
          ? 'Resgatar recompensa'
          : 'Objetivo pendente';
        btnResgatar.addEventListener('click', () => {
          const res = resgatarRecompensaMissao(
            save.personagem,
            save.diarioAbates,
            save.missoesConcluidas,
            m.id,
            chefes
          );
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        card.appendChild(btnResgatar);
      }

      list.appendChild(card);
    }
    panel.appendChild(list);
  } else if (ui.subAba === 'quadro') {
    const agoraMs = Date.now();
    save.quadroContratos = garantirQuadroDoDia(
      save.personagem,
      save.quadroContratos,
      save.isVip,
      agoraMs
    );

    const resumo = document.createElement('div');
    resumo.className = 'tooltip-box';
    resumo.innerHTML = `
      <div class="tooltip-title">Quadro de Caça Diário (${save.quadroContratos.dataDia})</div>
      <div>Selos de Caça: <strong>${save.personagem.selosCaca ?? 0}</strong> · Renova às 00:00 (Brasília). VIP recebe 4 contratos.</div>
    `;
    panel.appendChild(resumo);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const c of save.quadroContratos.contratos) {
      const prog = progressoContrato(save.personagem, c);
      const pronto = !c.entregue && prog >= c.quantidadeNecessaria;
      const card = document.createElement('div');
      card.className = c.entregue
        ? 'map-card'
        : pronto
          ? 'map-card selected'
          : 'map-card';
      const descObj =
        c.tipo === 'abate'
          ? `Abater ${c.quantidadeNecessaria}x ${c.monstroNome}`
          : `Entregar ${c.quantidadeNecessaria}x ${c.itemNome}`;
      card.innerHTML = `
        <div class="map-head">
          <strong>${descObj}</strong>
          <span class="risk-badge ${
            c.entregue ? 'risk-safe' : pronto ? 'risk-warn' : 'risk-danger'
          }">${c.entregue ? 'Entregue' : `${prog}/${c.quantidadeNecessaria}`}</span>
        </div>
        <p class="map-desc">Recompensa: +${c.recompensaXpBase} XP Base · +${c.recompensaCoroas} Coroas · +${c.recompensaSelos} Selo de Caça</p>
      `;
      if (!c.entregue) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn';
        btn.disabled = !pronto;
        btn.textContent = pronto ? 'Entregar' : 'Em andamento';
        btn.addEventListener('click', () => {
          const res = entregarContrato(save.personagem, save.quadroContratos!, c.id);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        card.appendChild(btn);
        if (!pronto && c.tipo === 'entrega' && c.itemId) {
          const fontes = melhoresFontesItem(c.itemId, 1);
          if (fontes[0]) {
            const f = fontes[0];
            const faltam = Math.max(0, c.quantidadeNecessaria - prog);
            const dica = document.createElement('div');
            dica.style.fontSize = '11px';
            dica.style.marginTop = '4px';
            dica.innerHTML = `Faltam ${faltam} ${c.itemNome ?? ''} · dropa de <strong>${f.monstroNome}</strong> (${f.mapaNome}, ${f.chancePercent}%) `;
            if (aoCacarAqui && !f.ehChefe) {
              const btnCacar = document.createElement('button');
              btnCacar.type = 'button';
              btnCacar.className = 'btn';
              btnCacar.style.fontSize = '10px';
              btnCacar.style.padding = '2px 6px';
              btnCacar.textContent = 'Caçar aqui';
              btnCacar.addEventListener('click', () =>
                aoCacarAqui(f.mapaId, f.monstroId)
              );
              dica.appendChild(btnCacar);
            }
            card.appendChild(dica);
          }
        }
      }
      list.appendChild(card);
    }
    panel.appendChild(list);
  } else if (ui.subAba === 'diario') {
    const bonus = calcularBonusDiario(save.diarioAbates);
    const resumo = document.createElement('div');
    resumo.className = 'tooltip-box';
    resumo.innerHTML = `
      <div class="tooltip-title">Bônus permanentes do Diário para a conta (${bonus.metasConcluidas} metas)</div>
      <div class="tooltip-deltas">
        <span class="delta-chip">+${bonus.ataqueFisico} Ataque Físico</span>
        <span class="delta-chip">+${bonus.ataqueMagico} Ataque Mágico</span>
        <span class="delta-chip">+${bonus.hpMaximo} HP Máximo</span>
        <span class="delta-chip">+${bonus.bonusXpPercent}% XP</span>
      </div>
    `;
    panel.appendChild(resumo);

    const list = document.createElement('div');
    list.className = 'slots-list';
    for (const mapa of MAPAS) {
      for (const monstro of mapa.monstros) {
        const abates = save.diarioAbates[monstro.id] ?? 0;
        const badges = METAS_DIARIO.map((meta) => {
          const ok = abates >= meta;
          return `<span class="risk-badge ${ok ? 'risk-safe' : 'risk-warn'}">${meta.toLocaleString(
            'pt-BR'
          )}</span>`;
        }).join(' ');

        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong>${monstro.nome} (${mapa.nome})</strong>
            <span>Abates totais: ${abates.toLocaleString('pt-BR')}</span>
          </div>
          <div class="slot-buttons">${badges}</div>
        `;
        list.appendChild(row);
      }
    }
    panel.appendChild(list);
  } else if (ui.subAba === 'calculadora') {
    const todosMonstros: Array<{ mapa: string; m: DefinicaoMonstro }> =
      MAPAS.flatMap((mp) => mp.monstros.map((m) => ({ mapa: mp.nome, m })));
    const alvo =
      todosMonstros.find((x) => x.m.id === ui.calcMonstroId)?.m ??
      todosMonstros[0].m;

    const selMonstro = document.createElement('select');
    selMonstro.className = 'name-input';
    selMonstro.style.width = '100%';
    for (const item of todosMonstros) {
      const opt = document.createElement('option');
      opt.value = item.m.id;
      opt.textContent = `${item.m.nome} (Nv. ${item.m.nivel} · ${item.mapa})`;
      opt.selected = item.m.id === alvo.id;
      selMonstro.appendChild(opt);
    }
    selMonstro.addEventListener('change', () => {
      ui.calcMonstroId = selMonstro.value;
      aoAtualizar();
    });

    const skillsAtivas = obterTodasHabilidadesClasse(
      save.personagem.classe
    ).filter(
      (h) =>
        (h.tipo === 'ativa' || h.tipo === 'area') && h.multiplicadorDano > 0
    );
    const selSkill = document.createElement('select');
    selSkill.className = 'name-input';
    selSkill.style.width = '100%';
    const optBasico = document.createElement('option');
    optBasico.value = '';
    optBasico.textContent = 'Ataque Básico';
    selSkill.appendChild(optBasico);
    for (const sk of skillsAtivas) {
      const opt = document.createElement('option');
      opt.value = sk.id;
      opt.textContent = `${sk.nome} (Nv. ${
        save.personagem.habilidadesAprendidas[sk.id] ?? 1
      })`;
      opt.selected = ui.calcHabilidadeId === sk.id;
      selSkill.appendChild(opt);
    }
    selSkill.addEventListener('change', () => {
      ui.calcHabilidadeId = selSkill.value;
      aoAtualizar();
    });

    const calc = simularDanoContraMonstro(
      save.personagem,
      alvo,
      ui.calcHabilidadeId,
      save.diarioAbates
    );

    const resBox = document.createElement('div');
    resBox.className = 'stats-grid';
    resBox.innerHTML = `
      <div class="stat-item"><span>Chance de Acerto</span><strong>${calc.chanceAcertoPercent}%</strong></div>
      <div class="stat-item"><span>Dano Normal (Mín–Máx)</span><strong>${calc.danoMin} – ${calc.danoMax}</strong></div>
      <div class="stat-item"><span>Dano Crítico</span><strong>${calc.danoCritico}</strong></div>
      <div class="stat-item"><span>DPS Estimado</span><strong>${calc.dpsEstimado}</strong></div>
      <div class="stat-item"><span>Golpes p/ Derrotar</span><strong>${calc.golpesParaMatar} (${calc.segundosParaMatar}s)</strong></div>
      <div class="stat-item"><span>Dano do Monstro em Você</span><strong>${calc.danoMonstroMedio} (${calc.chanceAcertoMonstroPercent}% acerto)</strong></div>
    `;

    panel.append(selMonstro, selSkill, resBox);
  } else {
    // Monstros / Itens / Mapas pesquisáveis
    const buscaInp = document.createElement('input');
    buscaInp.id = 'enciclopedia-busca';
    buscaInp.type = 'text';
    buscaInp.className = 'name-input';
    buscaInp.style.width = '100%';
    buscaInp.placeholder = 'Filtrar por nome...';
    buscaInp.value = ui.busca;
    buscaInp.addEventListener('input', () => {
      ui.busca = buscaInp.value;
      aoAtualizar();
    });
    panel.appendChild(buscaInp);

    const termo = ui.busca.trim().toLowerCase();
    const list = document.createElement('div');
    list.className = 'slots-list';

    if (ui.subAba === 'monstros') {
      for (const mapa of MAPAS) {
        const listaM = [...mapa.monstros, mapa.chefe];
        for (const m of listaM) {
          if (termo && !m.nome.toLowerCase().includes(termo)) continue;
          const drops = m.tabelaDrops
            .map((d) => {
              const real = chanceRealDropJogador(
                d.chancePercent,
                m.nivel,
                save.personagem,
                save.isVip
              );
              return `${d.nome} (${real}%)`;
            })
            .join(', ');
          const multNv = multiplicadorDiferencaNivel(
            m.nivel,
            save.personagem.nivelBase
          );
          const pctNv = Math.round(multNv * 100);
          const classeNv =
            pctNv >= 100
              ? 'risk-safe'
              : pctNv >= 50
                ? 'risk-warn'
                : 'risk-danger';
          const { elemento, nivel } = obterElementoMonstro(m);
          const fraq = fraquezaElemental(elemento);
          const elemHtml = `<span style="color:${COR_ELEMENTO[elemento]}">${ROTULO_ELEMENTO[elemento]} Nv.${nivel}</span>${
            fraq
              ? ` · <span style="color:${COR_ELEMENTO[fraq]}">Fraqueza: ${ROTULO_ELEMENTO[fraq]}</span>`
              : ''
          }`;
          const row = document.createElement('div');
          row.className = 'map-card';
          row.innerHTML = `
            <div class="map-head">
              <strong>${m.id.startsWith('chefe-') ? '[Chefe] ' : ''}${m.nome} (Nv. ${m.nivel})</strong>
              <span class="risk-badge ${classeNv}">${pctNv}% XP/Drop</span>
              <span class="map-req">${mapa.nome}</span>
            </div>
            <p class="map-desc">${elemHtml} · HP ${m.hpMaximo} · ATQ ${m.ataque} · DEF ${m.defesa} · Esquiva ${m.esquiva} · ${m.xpBase} XP · ${m.coroas} Coroas</p>
            <p class="map-desc">Drops (sua chance): ${drops}</p>
          `;
          list.appendChild(row);
        }
      }
    } else if (ui.subAba === 'itens') {
      const catAtual = ui.filtroCategoriaItem ?? 'todos';
      const rarAtual = ui.filtroRaridadeItem ?? 'todos';
      const filtrosRow = document.createElement('div');
      filtrosRow.className = 'actions-row';

      const selCat = document.createElement('select');
      selCat.className = 'name-input';
      for (const op of [
        { id: 'todos', label: 'Todas categorias' },
        { id: 'equipamento', label: 'Equipamentos' },
        { id: 'consumivel', label: 'Consumíveis' },
        { id: 'material', label: 'Materiais' },
      ]) {
        const o = document.createElement('option');
        o.value = op.id;
        o.textContent = op.label;
        o.selected = catAtual === op.id;
        selCat.appendChild(o);
      }
      selCat.addEventListener('change', () => {
        ui.filtroCategoriaItem = selCat.value as 'todos' | CategoriaItem;
        aoAtualizar();
      });

      const selRar = document.createElement('select');
      selRar.className = 'name-input';
      for (const op of [
        { id: 'todos', label: 'Todas raridades' },
        { id: 'comum', label: 'Comum' },
        { id: 'incomum', label: 'Incomum' },
        { id: 'raro', label: 'Raro' },
        { id: 'epico', label: 'Épico' },
        { id: 'lendario', label: 'Lendário' },
      ]) {
        const o = document.createElement('option');
        o.value = op.id;
        o.textContent = op.label;
        o.selected = rarAtual === op.id;
        selRar.appendChild(o);
      }
      selRar.addEventListener('change', () => {
        ui.filtroRaridadeItem = selRar.value as 'todos' | RaridadeItem;
        aoAtualizar();
      });
      filtrosRow.append(selCat, selRar);
      panel.appendChild(filtrosRow);

      const indice = indiceFontes();
      for (const item of Object.values(CATALOGO_ITENS)) {
        if (termo && !item.nome.toLowerCase().includes(termo)) continue;
        if (catAtual !== 'todos' && item.categoria !== catAtual) continue;
        if (rarAtual !== 'todos' && item.raridade !== rarAtual) continue;
        const fontes = melhoresFontesItem(item.id, 3);
        const fExtras = indice[item.id];
        const fontesTxt = [
          ...fontes.map(
            (f) =>
              `${f.monstroNome} (${f.mapaNome}, ${chanceRealDropJogador(
                f.chancePercent,
                f.nivel,
                save.personagem,
                save.isVip
              )}%)`
          ),
          ...(fExtras?.receitas ?? []),
          ...(fExtras?.lojas ?? []),
        ];

        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong><span class="rarity-${item.raridade}">${item.nome}</span> (${ROTULOS_RARIDADE[item.raridade]})</strong>
            <span>${item.categoria} · Peso ${item.peso} · Venda ${item.valorVenda} Coroas · ${item.descricao}</span>
            <span style="font-size:11px;color:#cbd5f0">Fontes: ${
              fontesTxt.length > 0 ? fontesTxt.join(' | ') : '—'
            }</span>
          </div>
        `;
        if (aoCacarAqui && fontes[0] && !fontes[0].ehChefe) {
          const btnC = document.createElement('button');
          btnC.type = 'button';
          btnC.className = 'btn';
          btnC.textContent = 'Caçar aqui';
          btnC.addEventListener('click', () =>
            aoCacarAqui(fontes[0].mapaId, fontes[0].monstroId)
          );
          row.appendChild(btnC);
        }
        list.appendChild(row);
      }
    } else if (ui.subAba === 'mascotes') {
      const p = save.personagem;
      for (const pet of CATALOGO_MASCOTES) {
        if (termo && !pet.nome.toLowerCase().includes(termo)) continue;
        const estadoPet = p.mascotes?.[pet.id];
        const ativo = p.mascoteAtivoId === pet.id;
        const row = document.createElement('div');
        row.className = ativo ? 'map-card selected' : 'map-card';
        const statusTxt = estadoPet
          ? `Fome: ${estadoPet.fome}% · Intimidade: ${estadoPet.intimidade}/100 · Comida: ${pet.comidaNome}`
          : `Não capturado · Capture com HP <= 30% (${pet.chanceCapturaPercent}% chance com Isca)`;
        row.innerHTML = `
          <div class="map-head">
            <strong>${pet.nome}${ativo ? ' (Ativo)' : ''}</strong>
            <span class="map-req">${pet.descricao}</span>
          </div>
          <p class="map-desc">${statusTxt}</p>
        `;
        if (estadoPet) {
          const btns = document.createElement('div');
          btns.className = 'slot-buttons';
          const btnAtivar = document.createElement('button');
          btnAtivar.type = 'button';
          btnAtivar.className = ativo ? 'btn' : 'btn btn-tab active';
          btnAtivar.textContent = ativo ? 'Desativar' : 'Ativar';
          btnAtivar.addEventListener('click', () => {
            definirMascoteAtivo(p, ativo ? null : pet.id);
            aoAtualizar();
          });
          const btnAlimentar = document.createElement('button');
          btnAlimentar.type = 'button';
          btnAlimentar.className = 'btn';
          btnAlimentar.textContent = `Alimentar (${pet.comidaNome})`;
          btnAlimentar.addEventListener('click', () => {
            const res = alimentarMascote(p, pet.id);
            ui.mensagem = res.mensagem;
            ui.erro = !res.sucesso;
            if (res.sucesso && typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('aurora:pet-fed'));
            }
            aoAtualizar();
          });
          const btnEvol = document.createElement('button');
          btnEvol.type = 'button';
          btnEvol.className = 'btn';
          btnEvol.disabled = Boolean(estadoPet.evoluido) || estadoPet.intimidade < 100;
          btnEvol.textContent = estadoPet.evoluido ? 'Evoluído ★' : 'Evoluir (Intim. 100)';
          btnEvol.addEventListener('click', () => {
            const r = evoluirMascote(p, pet.id);
            ui.mensagem = r.mensagem;
            ui.erro = !r.sucesso;
            aoAtualizar();
          });
          btns.append(btnAtivar, btnAlimentar, btnEvol);
          row.appendChild(btns);
        } else if (aoCacarAqui) {
          const btnC = document.createElement('button');
          btnC.type = 'button';
          btnC.className = 'btn';
          btnC.textContent = 'Caçar aqui';
          btnC.addEventListener('click', () =>
            aoCacarAqui(pet.mapaId, pet.monstroId)
          );
          row.appendChild(btnC);
        }
        list.appendChild(row);
      }
      const estabTitle = document.createElement('div');
      estabTitle.className = 'panel-header';
      estabTitle.style.marginTop = '12px';
      estabTitle.innerHTML = `<h3>Estábulo — Montarias</h3><span class="points-pill">Bônus Coleção: +${bonusColecaoEstabuloPercent(p)}% atributos</span>`;
      list.appendChild(estabTitle);

      for (const m of CATALOGO_MONTARIAS) {
        const possui = (p.montarias ?? []).includes(m.id);
        const equipada = p.montariaAtivaId === m.id;
        const mRow = document.createElement('div');
        mRow.className = 'slot-row';
        mRow.innerHTML = `<div class="slot-meta"><strong>${m.nome} (+${m.bonusVelocidadePercent}% vel.)</strong><span>${
          m.custoCoroas > 0 ? `${m.custoCoroas} Coroas` : `${m.custoSelos} Selos`
        }</span></div>`;
        const bM = document.createElement('button');
        bM.type = 'button';
        bM.className = equipada ? 'btn btn-tab active' : 'btn';
        bM.textContent = equipada
          ? 'Desmontar'
          : possui
            ? 'Montar'
            : 'Comprar';
        bM.addEventListener('click', () => {
          if (equipada) {
            p.montariaAtivaId = null;
            aoAtualizar();
            return;
          }
          const r = comprarMontaria(p, m.id);
          ui.mensagem = r.mensagem;
          ui.erro = !r.sucesso;
          aoAtualizar();
        });
        mRow.appendChild(bM);
        list.appendChild(mRow);
      }
    } else {
      for (const mapa of MAPAS) {
        if (termo && !mapa.nome.toLowerCase().includes(termo)) continue;
        const row = document.createElement('div');
        row.className = 'map-card';
        row.innerHTML = `
          <div class="map-head">
            <strong>${mapa.nome}</strong>
            <span class="map-req">Nv. ${mapa.nivelMinimo}+</span>
          </div>
          <p class="map-desc">${mapa.descricao} Monstros: ${mapa.monstros
            .map((m) => m.nome)
            .join(', ')}.</p>
        `;
        list.appendChild(row);
      }
    }
    panel.appendChild(list);
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  panel.appendChild(feedback);

  container.appendChild(panel);
}
