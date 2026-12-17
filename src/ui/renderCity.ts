import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import type { NpcCidade } from '../game/data/cidade';
import type { EstadoCaca } from '../game/combat';
import { ITENS_LOJA_SELOS, comprarComSelos } from '../game/contracts';
import {
  ITENS_LOJA_CIDADE,
  RECEITAS_FERREIRO,
  ROTULOS_RARIDADE,
  buscarDefinicaoItem,
} from '../game/data/items';
import {
  NIVEL_REFINO_MAXIMO,
  comprarCosmeticoCoroas,
  comprarItemLoja,
  contarItemPorId,
  criarItemReceita,
  encantarEquipamento,
  expandirPesoMochila,
  obterRequisitosRefino,
  refinarItem,
  repararEquipamento,
  venderTodosMateriais,
} from '../game/inventory';
import {
  COSMETICOS_COROAS,
  custoProximaExpansaoPeso,
  custoReparoItem,
} from '../game/economy';
import {
  chanceRealDropJogador,
  melhoresFontesItem,
} from '../game/drops';
import {
  desafiarAndarTorre,
  garantirDiaTorre,
  iniciarEntradaTorre,
  limiteEntradasTorre,
  simularOndaTorre,
  type EstadoTorre,
} from '../game/tower';
import { CATALOGO_CLASSES } from '../game/data/classes';
import type { ClasseId, ItemNaMochila, Personagem } from '../game/types';
import { iconeItem } from '../game/data/itemIcones';
import { criarHtmlIconeItem, vincularTooltipItem } from './art/icons';
import {
  classeCssRefino,
  desenharBrilhoRefino,
  formatarNomeRefinado,
} from './art/refineGlow';
import {
  tocarSomRefinoFalha,
  tocarSomRefinoSucesso,
  tocarSomUiComprar,
  tocarSomUiErro,
} from './sound';

export interface EstadoCidadeUi {
  abaFerreiro: 'refinar' | 'criar';
  itemRefinoUid: number | null;
  mensagem: string;
  erro: boolean;
  ultimoRefinoFx?: { tipo: 'sucesso' | 'falha'; seq: number };
}

export function criarEstadoCidadeUi(): EstadoCidadeUi {
  return {
    abaFerreiro: 'refinar',
    itemRefinoUid: null,
    mensagem: 'Compre suprimentos, venda drops ou refine seus equipamentos.',
    erro: false,
  };
}

export function renderizarCidade(
  container: HTMLElement,
  personagem: Personagem,
  estadoCaca: EstadoCaca,
  ui: EstadoCidadeUi,
  aoAtualizar: () => void,
  isVip = false,
  aoCacarAqui?: (mapaId: string, monstroId: string) => void,
  torre?: EstadoTorre,
  diarioAbates?: Record<string, number>,
  npcAtivo?: NpcCidade | null,
  aoEntrarTorre?: () => void,
  aoAnunciarRefino?: (nomeItem: string, nivelRefino: number) => void,
  aoExecutarAcao?: (acao: AcaoJogo) => RespostaAcaoServidor
): void {
  container.innerHTML = '';

  if (npcAtivo) {
    const npcBanner = document.createElement('div');
    npcBanner.className = 'tooltip-box';
    npcBanner.style.marginBottom = '10px';
    npcBanner.style.display = 'flex';
    npcBanner.style.alignItems = 'center';
    npcBanner.style.gap = '10px';
    npcBanner.innerHTML = `
      <img src="${npcAtivo.faceset}" alt="${npcAtivo.nome}" width="44" height="44" style="image-rendering:pixelated;border-radius:4px;border:1px solid #ffd75e" />
      <div>
        <strong style="color:#ffd75e">${npcAtivo.nome} · ${npcAtivo.titulo}</strong>
        <div style="font-size:13px;color:#fbf6ea;margin-top:2px">"${npcAtivo.fala}"</div>
      </div>
    `;
    container.appendChild(npcBanner);
  }

  const grid = document.createElement('div');
  grid.className = 'sheet-grid';

  // Esquerda: Loja da Cidade
  const shopPanel = document.createElement('section');
  shopPanel.className = 'panel';
  shopPanel.innerHTML = `
    <div class="panel-header">
      <h2>Loja da Cidade</h2>
      <span class="points-pill">Coroas: ${personagem.coroas}</span>
    </div>
  `;

  const sellAllRow = document.createElement('div');
  sellAllRow.className = 'actions-row';

  const btnSellAll = document.createElement('button');
  btnSellAll.type = 'button';
  btnSellAll.className = 'btn';
  btnSellAll.textContent = 'Vender todos os materiais (exceto minérios)';
  btnSellAll.addEventListener('click', () => {
    if (aoExecutarAcao) {
      const res = aoExecutarAcao({ tipo: 'vender_materiais' });
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
    } else {
      const res = venderTodosMateriais(personagem);
      ui.mensagem =
        res.quantidade > 0
          ? `Vendeu ${res.quantidade} materiais por ${res.coroas} Coroas.`
          : 'Nenhum material comum para vender.';
      ui.erro = false;
    }
    aoAtualizar();
  });
  sellAllRow.appendChild(btnSellAll);
  shopPanel.appendChild(sellAllRow);

  const shopList = document.createElement('div');
  shopList.className = 'slots-list';

  for (const itemId of ITENS_LOJA_CIDADE) {
    const def = buscarDefinicaoItem(itemId);
    if (!def) continue;

    const row = document.createElement('div');
    row.className = 'slot-row';

    const meta = document.createElement('div');
    meta.className = 'slot-meta';
    meta.innerHTML = `
      <strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
        def.id,
        def.raridade
      )} <span class="rarity-${def.raridade}">${def.nome}</span> · ${def.valorCompra} Coroas</strong>
      <span>${def.descricao}</span>
    `;

    const btns = document.createElement('div');
    btns.className = 'slot-buttons';

    const btnComprar1 = document.createElement('button');
    btnComprar1.type = 'button';
    btnComprar1.className = 'btn';
    btnComprar1.textContent = 'Comprar 1';
    btnComprar1.disabled = personagem.coroas < def.valorCompra;
    btnComprar1.addEventListener('click', () => {
      const res = aoExecutarAcao
        ? aoExecutarAcao({ tipo: 'comprar', itemId, quantidade: 1 })
        : comprarItemLoja(personagem, itemId, 1);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) tocarSomUiComprar();
      else tocarSomUiErro();
      aoAtualizar();
    });
    btns.appendChild(btnComprar1);

    if (def.categoria !== 'equipamento') {
      const btnComprar5 = document.createElement('button');
      btnComprar5.type = 'button';
      btnComprar5.className = 'btn';
      btnComprar5.textContent = 'x5';
      btnComprar5.disabled = personagem.coroas < def.valorCompra * 5;
      btnComprar5.addEventListener('click', () => {
        const res = aoExecutarAcao
          ? aoExecutarAcao({ tipo: 'comprar', itemId, quantidade: 5 })
          : comprarItemLoja(personagem, itemId, 5);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (res.sucesso) tocarSomUiComprar();
        else tocarSomUiErro();
        aoAtualizar();
      });
      btns.appendChild(btnComprar5);
    }

    row.append(meta, btns);
    vincularTooltipItem(row, itemId, personagem, isVip, aoCacarAqui);
    shopList.appendChild(row);
  }

  shopPanel.appendChild(shopList);

  const expBox = document.createElement('div');
  expBox.className = 'slot-row';
  const custoExp = custoProximaExpansaoPeso(personagem.expansaoPeso ?? 0);
  expBox.innerHTML = `<div class="slot-meta"><strong>Expandir Mochila (+20 peso)</strong><span>Bônus atual: +${personagem.expansaoPeso ?? 0}/100 peso</span></div>`;
  const btnExp = document.createElement('button');
  btnExp.type = 'button';
  btnExp.className = 'btn';
  btnExp.textContent = custoExp === null ? 'Máximo' : `${custoExp} Coroas`;
  btnExp.disabled = custoExp === null || personagem.coroas < custoExp;
  btnExp.addEventListener('click', () => {
    const res = expandirPesoMochila(personagem);
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    if (res.sucesso) tocarSomUiComprar();
    else tocarSomUiErro();
    aoAtualizar();
  });
  expBox.appendChild(btnExp);
  shopPanel.appendChild(expBox);

  const cosTitle = document.createElement('div');
  cosTitle.className = 'bot-hint';
  cosTitle.style.marginTop = '6px';
  cosTitle.textContent = 'Cosméticos e Títulos (apenas visual):';
  shopPanel.appendChild(cosTitle);
  for (const cos of COSMETICOS_COROAS) {
    const jaTem = (personagem.cosmeticosComprados ?? []).includes(cos.id);
    const cRow = document.createElement('div');
    cRow.className = 'slot-row';
    cRow.innerHTML = `<div class="slot-meta"><strong>${cos.nome}</strong><span>${cos.descricao}</span></div>`;
    const bCos = document.createElement('button');
    bCos.type = 'button';
    bCos.className = 'btn';
    bCos.textContent = jaTem
      ? cos.tipo === 'titulo'
        ? personagem.titulo === cos.nome
          ? 'Equipado'
          : 'Equipar'
        : 'Adquirido'
      : `${cos.custoCoroas} Coroas`;
    bCos.disabled = !jaTem && personagem.coroas < cos.custoCoroas;
    bCos.addEventListener('click', () => {
      const res = comprarCosmeticoCoroas(personagem, cos.id);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) tocarSomUiComprar();
      else tocarSomUiErro();
      aoAtualizar();
    });
    cRow.appendChild(bCos);
    shopPanel.appendChild(cRow);
  }

  grid.appendChild(shopPanel);

  // Direita: Forja (Refinar / Criar)
  const forgePanel = document.createElement('section');
  forgePanel.className = 'panel';

  const qtdForja = contarItemPorId(personagem, 'minerio-forja');
  const qtdBrilhante = contarItemPorId(personagem, 'minerio-brilhante');

  const forgeHeader = document.createElement('div');
  forgeHeader.className = 'panel-header';
  forgeHeader.innerHTML = `
    <h2>Ferreiro</h2>
    <span class="points-pill">Minérios: ${qtdForja} Forja · ${qtdBrilhante} Brilhante</span>
  `;
  const forgeTabs = document.createElement('div');
  forgeTabs.className = 'slot-buttons';
  const btnTabRef = document.createElement('button');
  btnTabRef.type = 'button';
  btnTabRef.className =
    ui.abaFerreiro === 'refinar' ? 'btn btn-tab active' : 'btn';
  btnTabRef.textContent = 'Refinar';
  btnTabRef.addEventListener('click', () => {
    ui.abaFerreiro = 'refinar';
    aoAtualizar();
  });
  const btnTabCriar = document.createElement('button');
  btnTabCriar.type = 'button';
  btnTabCriar.className =
    ui.abaFerreiro === 'criar' ? 'btn btn-tab active' : 'btn';
  btnTabCriar.textContent = 'Criar';
  btnTabCriar.addEventListener('click', () => {
    ui.abaFerreiro = 'criar';
    aoAtualizar();
  });
  forgeTabs.append(btnTabRef, btnTabCriar);
  forgeHeader.appendChild(forgeTabs);
  forgePanel.appendChild(forgeHeader);

  if (ui.abaFerreiro === 'criar') {
    const recList = document.createElement('div');
    recList.className = 'slots-list';
    for (const rec of RECEITAS_FERREIRO) {
      const defRes = buscarDefinicaoItem(rec.resultadoItemId);
      if (!defRes) continue;
      const temTudo =
        personagem.coroas >= rec.custoCoroas &&
        rec.materiais.every(
          (m) => contarItemPorId(personagem, m.itemId) >= m.quantidade
        );
      const matsTxt = rec.materiais
        .map((m) => {
          const defM = buscarDefinicaoItem(m.itemId);
          const tem = contarItemPorId(personagem, m.itemId);
          return `${defM?.nome ?? m.itemId}: ${tem}/${m.quantidade}`;
        })
        .join(' · ');

      const faltantes = rec.materiais
        .map((m) => {
          const tem = contarItemPorId(personagem, m.itemId);
          const falta = m.quantidade - tem;
          if (falta <= 0) return null;
          const defM = buscarDefinicaoItem(m.itemId);
          const fonte = melhoresFontesItem(m.itemId, 1)[0];
          return { falta, nome: defM?.nome ?? m.itemId, fonte };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const row = document.createElement('div');
      row.className = 'slot-row';
      row.innerHTML = `
        <div class="slot-meta">
          <strong style="display:flex;align-items:center;gap:6px">${criarHtmlIconeItem(
            defRes.id,
            defRes.raridade
          )} <span class="rarity-${defRes.raridade}">${defRes.nome}</span> (${
            rec.mapaNome
          })</strong>
          <span>${defRes.descricao}</span>
          <span>Requer: ${matsTxt} · ${rec.custoCoroas} Coroas</span>
        </div>
      `;
      const metaEl = row.querySelector('.slot-meta');
      if (metaEl && faltantes.length > 0) {
        const primeiro = faltantes[0];
        const hint = document.createElement('span');
        hint.style.color = '#ffd75e';
        if (primeiro.fonte) {
          const ch = chanceRealDropJogador(
            primeiro.fonte.chancePercent,
            primeiro.fonte.nivel,
            personagem,
            isVip
          );
          hint.textContent = `Faltam ${primeiro.falta} ${primeiro.nome} · dropa de ${primeiro.fonte.monstroNome} (${primeiro.fonte.mapaNome}, ${ch.toFixed(1)}%)`;
        } else {
          hint.textContent = `Faltam ${primeiro.falta} ${primeiro.nome}`;
        }
        metaEl.appendChild(hint);
      }

      const btnsRec = document.createElement('div');
      btnsRec.className = 'slot-buttons';
      if (faltantes[0]?.fonte && aoCacarAqui) {
        const f = faltantes[0].fonte;
        const btnCacar = document.createElement('button');
        btnCacar.type = 'button';
        btnCacar.className = 'btn';
        btnCacar.textContent = 'Caçar aqui';
        btnCacar.addEventListener('click', (ev) => {
          ev.stopPropagation();
          aoCacarAqui(f.mapaId, f.monstroId);
        });
        btnsRec.appendChild(btnCacar);
      }
      const btnCriar = document.createElement('button');
      btnCriar.type = 'button';
      btnCriar.className = temTudo ? 'btn btn-tab active' : 'btn';
      btnCriar.textContent = 'Criar';
      btnCriar.disabled = !temTudo;
      btnCriar.addEventListener('click', () => {
        const res = criarItemReceita(personagem, rec.id);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      btnsRec.appendChild(btnCriar);
      row.appendChild(btnsRec);
      vincularTooltipItem(row, rec.resultadoItemId, personagem, isVip, aoCacarAqui);
      recList.appendChild(row);
    }
    forgePanel.appendChild(recList);
  } else {
    const regra = document.createElement('div');
    regra.className = 'tooltip-box';
    regra.innerHTML = `
      <div class="tooltip-title">Regra segura de refino</div>
      <div>De +1 a +4: sempre funciona (100%). De +5 a +10: se falhar, perde apenas 1 nível de refino e o item nunca quebra.</div>
    `;
    forgePanel.appendChild(regra);

    const equipamentosDisponiveis: Array<{
      item: ItemNaMochila;
      origem: string;
    }> = [];

    for (const eq of Object.values(personagem.equipamentos)) {
      if (eq) equipamentosDisponiveis.push({ item: eq, origem: 'Equipado' });
    }
    for (const bagItem of personagem.mochila) {
      if (bagItem.categoria === 'equipamento') {
        equipamentosDisponiveis.push({ item: bagItem, origem: 'Mochila' });
      }
    }

    if (equipamentosDisponiveis.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bot-hint';
      empty.textContent =
        'Você ainda não possui equipamentos. Compre na loja ou drope em combate.';
      forgePanel.appendChild(empty);
    } else {
      const selecionado =
        equipamentosDisponiveis.find((e) => e.item.uid === ui.itemRefinoUid) ??
        equipamentosDisponiveis[0];
      ui.itemRefinoUid = selecionado.item.uid;

      const select = document.createElement('select');
      select.className = 'name-input';
      select.style.width = '100%';
      for (const entry of equipamentosDisponiveis) {
        const opt = document.createElement('option');
        opt.value = String(entry.item.uid);
        const ref =
          entry.item.nivelRefino > 0 ? `+${entry.item.nivelRefino} ` : '';
        opt.textContent = `[${entry.origem}] ${ref}${entry.item.nome} (${
          ROTULOS_RARIDADE[entry.item.raridade]
        })`;
        opt.selected = entry.item.uid === selecionado.item.uid;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        ui.itemRefinoUid = Number(select.value);
        aoAtualizar();
      });
      forgePanel.appendChild(select);

      const itemAlvo = selecionado.item;
      const noMax = itemAlvo.nivelRefino >= NIVEL_REFINO_MAXIMO;
      const req = obterRequisitosRefino(itemAlvo.nivelRefino);

      const showcase = document.createElement('div');
      showcase.className = `forge-showcase${ui.ultimoRefinoFx ? ' forge-shake' : ''}`;
      const stage = document.createElement('div');
      stage.className = 'forge-weapon-stage';
      const glowCanvas = document.createElement('canvas');
      glowCanvas.width = 76;
      glowCanvas.height = 76;
      const gctx = glowCanvas.getContext('2d');
      if (gctx && itemAlvo.nivelRefino >= 4) {
        desenharBrilhoRefino(gctx, 38, 38, 34, itemAlvo.nivelRefino, performance.now());
      }
      const imgArma = document.createElement('img');
      imgArma.src = iconeItem(itemAlvo.itemId);
      imgArma.alt = itemAlvo.nome;
      stage.append(glowCanvas, imgArma);
      if (ui.ultimoRefinoFx) {
        const fxEl = document.createElement('div');
        fxEl.className = 'forge-fx-burst';
        fxEl.textContent = ui.ultimoRefinoFx.tipo === 'sucesso' ? '🔨✨' : '💨';
        stage.appendChild(fxEl);
        ui.ultimoRefinoFx = undefined;
      }
      const tituloShowcase = document.createElement('strong');
      tituloShowcase.className = classeCssRefino(itemAlvo.nivelRefino);
      tituloShowcase.textContent = formatarNomeRefinado(itemAlvo.nome, itemAlvo.nivelRefino);
      showcase.append(stage, tituloShowcase);
      forgePanel.appendChild(showcase);

      const infoBox = document.createElement('div');
      infoBox.className = 'slot-row';
      const nomeColorido = `<span class="${classeCssRefino(itemAlvo.nivelRefino)}">${formatarNomeRefinado(itemAlvo.nome, itemAlvo.nivelRefino)}</span>`;
      infoBox.innerHTML = noMax
        ? `<div class="slot-meta"><strong>${nomeColorido}</strong><span>Refino máximo atingido!</span></div>`
        : `<div class="slot-meta">
            <strong>${nomeColorido} (+${itemAlvo.nivelRefino} → +${
              itemAlvo.nivelRefino + 1
            })</strong>
            <span>Chance: ${req.chancePercent}% · Requer: 1x ${
              req.nomeMinerio
            } + ${req.custoCoroas} Coroas</span>
          </div>`;

      const btnRefinar = document.createElement('button');
      btnRefinar.type = 'button';
      btnRefinar.className = 'btn btn-tab active';
      btnRefinar.textContent = noMax ? 'Máximo' : 'Refinar';
      btnRefinar.disabled =
        noMax ||
        personagem.coroas < req.custoCoroas ||
        contarItemPorId(personagem, req.minerioId) < 1;
      btnRefinar.addEventListener('click', () => {
        let res: { sucesso: boolean; mensagem: string };
        if (aoExecutarAcao) {
          res = aoExecutarAcao({ tipo: 'refinar', uid: itemAlvo.uid });
        } else {
          const rRef = refinarItem(personagem, itemAlvo.uid, estadoCaca.seed);
          estadoCaca.seed = rRef.proximaSeed;
          res = rRef;
        }
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        ui.ultimoRefinoFx = {
          tipo: res.sucesso ? 'sucesso' : 'falha',
          seq: Date.now(),
        };
        if (res.sucesso) {
          tocarSomRefinoSucesso();
          if (itemAlvo.nivelRefino >= 9) {
            aoAnunciarRefino?.(itemAlvo.nome, itemAlvo.nivelRefino);
          }
        } else {
          tocarSomRefinoFalha();
        }
        aoAtualizar();
      });

      infoBox.appendChild(btnRefinar);
      forgePanel.appendChild(infoBox);

      const durItem = itemAlvo.durabilidade ?? 100;
      const custoRep = custoReparoItem(itemAlvo.raridade, itemAlvo.nivelRefino, durItem);
      const repBox = document.createElement('div');
      repBox.className = 'slot-row';
      repBox.innerHTML = `<div class="slot-meta"><strong>Durabilidade: ${durItem}%</strong><span>${
        durItem <= 0
          ? 'Quebrado! Bônus reduzidos pela metade.'
          : 'Perde 10% ao morrer em combate.'
      }</span></div>`;
      const btnRep = document.createElement('button');
      btnRep.type = 'button';
      btnRep.className = 'btn';
      btnRep.textContent = durItem >= 100 ? '100%' : `Reparar (${custoRep} Coroas)`;
      btnRep.disabled = durItem >= 100 || personagem.coroas < custoRep;
      btnRep.addEventListener('click', () => {
        const res = repararEquipamento(personagem, itemAlvo.uid);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (res.sucesso) tocarSomUiComprar();
        else tocarSomUiErro();
        aoAtualizar();
      });
      repBox.appendChild(btnRep);
      forgePanel.appendChild(repBox);

      const qtdPedraEncanto = contarItemPorId(personagem, 'pedra-encanto');
      const encBox = document.createElement('div');
      encBox.className = 'slot-row';
      encBox.innerHTML = `
        <div class="slot-meta">
          <strong>Encantamento (+7 ou superior)</strong>
          <span>${
            itemAlvo.encanto
              ? `Atual: +${itemAlvo.encanto.valor} ${itemAlvo.encanto.atributo.toUpperCase()} · `
              : ''
          }Pedras de Encanto: ${qtdPedraEncanto}</span>
        </div>
      `;
      const btnEncantar = document.createElement('button');
      btnEncantar.type = 'button';
      btnEncantar.className = 'btn';
      btnEncantar.textContent = itemAlvo.encanto ? 'Reencantar' : 'Encantar';
      btnEncantar.disabled = itemAlvo.nivelRefino < 7 || qtdPedraEncanto < 1;
      btnEncantar.addEventListener('click', () => {
        const res = encantarEquipamento(personagem, itemAlvo.uid, estadoCaca.seed);
        estadoCaca.seed = res.proximaSeed;
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        aoAtualizar();
      });
      encBox.appendChild(btnEncantar);
      forgePanel.appendChild(encBox);
    }
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  forgePanel.appendChild(feedback);

  // NPC Mestre de Caça (Selos)
  const sealTitle = document.createElement('div');
  sealTitle.className = 'panel-header';
  sealTitle.style.marginTop = '12px';
  sealTitle.innerHTML = `<h2>Mestre de Caça (Selos)</h2><span class="points-pill">Selos: ${
    personagem.selosCaca ?? 0
  }</span>`;
  forgePanel.appendChild(sealTitle);

  const agoraMs = Date.now();
  const xpMin = Math.max(
    0,
    Math.ceil(((personagem.buffsTemporarios?.xpAteMs ?? 0) - agoraMs) / 60000)
  );
  const cartaMin = Math.max(
    0,
    Math.ceil(((personagem.buffsTemporarios?.cartaAteMs ?? 0) - agoraMs) / 60000)
  );
  if (xpMin > 0 || cartaMin > 0) {
    const buffsBox = document.createElement('div');
    buffsBox.className = 'tooltip-box';
    buffsBox.textContent = `Buffs ativos: ${
      xpMin > 0 ? `+50% XP (${xpMin}m) ` : ''
    }${cartaMin > 0 ? `+100% Carta (${cartaMin}m)` : ''}`;
    forgePanel.appendChild(buffsBox);
  }

  const sealList = document.createElement('div');
  sealList.className = 'slots-list';
  for (const item of ITENS_LOJA_SELOS) {
    const row = document.createElement('div');
    row.className = 'slot-row';
    row.innerHTML = `
      <div class="slot-meta">
        <strong>${item.nome} · ${item.custoSelos} Selo(s)</strong>
        <span>${item.descricao}</span>
      </div>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.textContent = 'Trocar';
    btn.disabled = (personagem.selosCaca ?? 0) < item.custoSelos;
    btn.addEventListener('click', () => {
      const res = comprarComSelos(personagem, item.id, Date.now());
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      aoAtualizar();
    });
    row.appendChild(btn);
    sealList.appendChild(row);
  }
  forgePanel.appendChild(sealList);

  // Torre Infinita
  if (torre) {
    garantirDiaTorre(torre);
    const limiteTorre = limiteEntradasTorre(isVip);
    const onda = simularOndaTorre(torre.andarAtual);
    const torreHeader = document.createElement('div');
    torreHeader.className = 'panel-header';
    torreHeader.style.marginTop = '12px';
    torreHeader.innerHTML = `<h2>Torre Infinita</h2><span class="points-pill">Entradas hoje: ${torre.entradasUsadasHoje}/${limiteTorre} · Recorde: Andar ${torre.andarMaximo}</span>`;
    forgePanel.appendChild(torreHeader);

    const torreBox = document.createElement('div');
    torreBox.className = 'slot-row';
    torreBox.innerHTML = `
      <div class="slot-meta">
        <strong>Andar ${torre.andarAtual}${onda.ehChefe ? ' [Chefe]' : ''} · ${onda.nomeOnda}</strong>
        <span>Recompensas: Selos, Minérios${onda.ehChefe ? ' e Pedra de Encanto' : ''}</span>
      </div>
    `;
    const btnTorre = document.createElement('button');
    btnTorre.type = 'button';
    btnTorre.className = 'btn btn-tab active';
    if (!torre.emAndamento) {
      btnTorre.textContent = 'Entrar na Torre';
      btnTorre.disabled = torre.entradasUsadasHoje >= limiteTorre;
      btnTorre.addEventListener('click', () => {
        const res = iniciarEntradaTorre(torre, isVip);
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        if (res.sucesso && aoEntrarTorre) {
          aoEntrarTorre();
          return;
        }
        aoAtualizar();
      });
    } else {
      btnTorre.textContent = `Continuar (Andar ${torre.andarAtual})`;
      btnTorre.addEventListener('click', () => {
        if (aoEntrarTorre) {
          aoEntrarTorre();
          return;
        }
        const res = desafiarAndarTorre(
          personagem,
          torre,
          estadoCaca.seed,
          diarioAbates
        );
        estadoCaca.seed = res.proximaSeed;
        ui.mensagem = res.mensagem;
        ui.erro = !res.vitoria;
        aoAtualizar();
      });
    }
    torreBox.appendChild(btnTorre);
    forgePanel.appendChild(torreBox);

    if (torre.rankingLocal.length > 0) {
      const rankBox = document.createElement('div');
      rankBox.className = 'tooltip-box';
      rankBox.style.marginTop = '6px';
      rankBox.innerHTML = `
        <div class="tooltip-title">Ranking Local da Torre (por classe)</div>
        ${torre.rankingLocal
          .slice(0, 8)
          .map((r, i) => {
            const clNome =
              CATALOGO_CLASSES[r.classe as ClasseId]?.nome ?? r.classe;
            return `<div style="font-size:11px">#${i + 1} ${r.nome} (${clNome}) — Andar ${r.andarMaximo}</div>`;
          })
          .join('')}
      `;
      forgePanel.appendChild(rankBox);
    }
  }

  grid.appendChild(forgePanel);
  container.appendChild(grid);
}
