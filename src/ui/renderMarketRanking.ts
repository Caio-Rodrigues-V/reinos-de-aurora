import { CATALOGO_CLASSES } from '../game/data/classes';
import {
  CATALOGO_ITENS,
  ROTULOS_SLOTS,
  type SlotEquipamento,
} from '../game/data/items';
import { calcularTaxaAnuncioMercado } from '../game/economy';
import { resgatarMensagemCorreio } from '../game/mailbox';
import { obterArteClasse } from '../game/data/arte';
import type { ClasseId } from '../game/types';
import type { SaveJogo } from '../game/save';
import { salvarJogoLocal } from './storage';
import type { EstadoNuvemUi } from './renderCloud';
import {
  anunciarItemMercado,
  buscarHistoricoPreco,
  buscarRanking,
  comprarAnuncioMercadoRpc,
  criarOfertaCompra,
  listarAnunciosMercado,
  listarOfertasCompra,
  supabaseConfigurado,
  type AnuncioMercado,
  type CriterioRanking,
  type EntradaRanking,
  type OfertaCompraMercado,
  type RegistroHistoricoPreco,
} from './supabase';

export interface EstadoMercadoRankingUi {
  subAba: 'ranking' | 'mercado' | 'correio';
  criterioRanking: CriterioRanking;
  filtroClasseRanking: string;
  rankingLista: EntradaRanking[];
  jogadorInspecionado: EntradaRanking | null;
  anuncios: AnuncioMercado[];
  ofertasCompra: OfertaCompraMercado[];
  filtroBusca: string;
  filtroMinRefino: number;
  filtroMinCartas: number;
  filtroMinRunas: number;
  anunciarItemUid: number | null;
  anunciarPreco: number;
  ofertaItemId: string;
  ofertaPrecoMax: number;
  ofertaMinRefino: number;
  historicoItemId: string;
  historicoDias: 7 | 30;
  historicoLista: RegistroHistoricoPreco[];
  mensagem: string;
  erro: boolean;
}

export function criarEstadoMercadoRankingUi(): EstadoMercadoRankingUi {
  return {
    subAba: 'ranking',
    criterioRanking: 'nivel',
    filtroClasseRanking: 'todas',
    rankingLista: [],
    jogadorInspecionado: null,
    anuncios: [],
    ofertasCompra: [],
    filtroBusca: '',
    filtroMinRefino: 0,
    filtroMinCartas: 0,
    filtroMinRunas: 0,
    anunciarItemUid: null,
    anunciarPreco: 100,
    ofertaItemId: Object.keys(CATALOGO_ITENS)[0],
    ofertaPrecoMax: 150,
    ofertaMinRefino: 0,
    historicoItemId: Object.keys(CATALOGO_ITENS)[0],
    historicoDias: 7,
    historicoLista: [],
    mensagem:
      'Comércio liberado para todos (limite de 5/dia para contas com menos de 7 dias). Taxa de 5%.',
    erro: false,
  };
}

export async function carregarDadosMercadoRanking(
  ui: EstadoMercadoRankingUi,
  aoAtualizar: () => void
): Promise<void> {
  if (!supabaseConfigurado()) return;
  const [rk, an, of, hist] = await Promise.all([
    buscarRanking(ui.criterioRanking, ui.filtroClasseRanking),
    listarAnunciosMercado(),
    listarOfertasCompra(),
    buscarHistoricoPreco(ui.historicoItemId, ui.historicoDias),
  ]);
  ui.rankingLista = rk;
  ui.anuncios = an;
  ui.ofertasCompra = of;
  ui.historicoLista = hist;
  aoAtualizar();
}

export function renderizarMercadoRanking(
  container: HTMLElement,
  save: SaveJogo,
  nuvemUi: EstadoNuvemUi,
  ui: EstadoMercadoRankingUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';
  const { personagem } = save;

  const panel = document.createElement('section');
  panel.className = 'panel';

  const header = document.createElement('div');
  header.className = 'panel-header';
  header.innerHTML = `<h2>Ranking & Mercado Central</h2>`;

  const subTabs = document.createElement('div');
  subTabs.className = 'nav-tabs';

  const btnRk = document.createElement('button');
  btnRk.type = 'button';
  btnRk.className = ui.subAba === 'ranking' ? 'btn btn-tab active' : 'btn btn-tab';
  btnRk.textContent = 'Ranking';
  btnRk.addEventListener('click', () => {
    ui.subAba = 'ranking';
    aoAtualizar();
  });

  const btnMk = document.createElement('button');
  btnMk.type = 'button';
  btnMk.className = ui.subAba === 'mercado' ? 'btn btn-tab active' : 'btn btn-tab';
  btnMk.textContent = 'Mercado Central';
  btnMk.addEventListener('click', () => {
    ui.subAba = 'mercado';
    aoAtualizar();
  });

  const btnAtualizarDados = document.createElement('button');
  btnAtualizarDados.type = 'button';
  btnAtualizarDados.className = 'btn';
  btnAtualizarDados.textContent = 'Atualizar';
  btnAtualizarDados.addEventListener('click', () => {
    void carregarDadosMercadoRanking(ui, aoAtualizar);
  });

  const btnCorreio = document.createElement('button');
  btnCorreio.type = 'button';
  btnCorreio.className = ui.subAba === 'correio' ? 'btn btn-tab active' : 'btn btn-tab';
  const naoLidas = (save.correio ?? []).filter((c) => !c.resgatado).length;
  btnCorreio.textContent = naoLidas > 0 ? `Correio (${naoLidas})` : 'Correio';
  btnCorreio.addEventListener('click', () => {
    ui.subAba = 'correio';
    aoAtualizar();
  });

  subTabs.append(btnRk, btnMk, btnCorreio, btnAtualizarDados);
  header.appendChild(subTabs);
  panel.appendChild(header);

  if (ui.subAba === 'correio') {
    const corrPanel = document.createElement('div');
    corrPanel.className = 'slots-list';
    const lista = save.correio ?? [];
    if (lista.length === 0) {
      corrPanel.innerHTML =
        '<div class="bot-hint">Sua caixa de correio está vazia. Recompensas semanais de ranking chegam aqui toda segunda-feira às 00:00 (BRT).</div>';
    } else {
      for (const msg of lista) {
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong>${msg.titulo}</strong>
            <span>${msg.mensagem} · +${msg.coroasAnexas} Coroas · +${msg.selosAnexos} Selos</span>
          </div>
        `;
        const bResg = document.createElement('button');
        bResg.type = 'button';
        bResg.className = 'btn';
        bResg.disabled = msg.resgatado;
        bResg.textContent = msg.resgatado ? 'Resgatado' : 'Resgatar';
        bResg.addEventListener('click', () => {
          const r = resgatarMensagemCorreio(personagem, lista, msg.id);
          ui.mensagem = r.mensagem;
          ui.erro = !r.sucesso;
          aoAtualizar();
        });
        row.appendChild(bResg);
        corrPanel.appendChild(row);
      }
    }
    panel.appendChild(corrPanel);
    container.appendChild(panel);
    return;
  }

  if (ui.subAba === 'ranking') {
    const critRow = document.createElement('div');
    critRow.className = 'nav-tabs';
    const criterios: Array<{
      id: CriterioRanking;
      label: string;
    }> = [
      { id: 'nivel', label: 'Nível' },
      { id: 'riqueza', label: 'Riqueza' },
      { id: 'cartas', label: 'Cartas' },
      { id: 'torre', label: 'Torre' },
      { id: 'masmorras', label: 'Masmorras' },
      { id: 'raide', label: 'Raide' },
      { id: 'guildas', label: 'Guildas' },
    ];
    for (const c of criterios) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className =
        ui.criterioRanking === c.id ? 'btn btn-tab active' : 'btn btn-tab';
      b.textContent = c.label;
      b.addEventListener('click', () => {
        ui.criterioRanking = c.id;
        void carregarDadosMercadoRanking(ui, aoAtualizar);
      });
      critRow.appendChild(b);
    }
    const selClasse = document.createElement('select');
    selClasse.className = 'name-input';
    selClasse.innerHTML = `<option value="todas">Todas as classes</option>${Object.values(
      CATALOGO_CLASSES
    )
      .map((cl) => `<option value="${cl.id}">${cl.nome}</option>`)
      .join('')}`;
    selClasse.value = ui.filtroClasseRanking;
    selClasse.addEventListener('change', () => {
      ui.filtroClasseRanking = selClasse.value;
      void carregarDadosMercadoRanking(ui, aoAtualizar);
    });
    critRow.appendChild(selClasse);
    panel.appendChild(critRow);

    const grid = document.createElement('div');
    grid.className = 'sheet-grid';

    const listaExibida: EntradaRanking[] =
      ui.rankingLista.length > 0
        ? ui.rankingLista
        : [
            {
              id: 'local',
              nome: `${personagem.nome} (Local)`,
              nivel_base: personagem.nivelBase,
              classe: personagem.classe,
              cartas_encontradas: Object.keys(personagem.albumCartas).length,
              renascimentos: personagem.renascimentos,
              equipamentos: personagem.equipamentos,
            },
          ];

    const listCol = document.createElement('div');
    listCol.className = 'slots-list';
    listaExibida.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'slot-row';
      const nomeClasse =
        CATALOGO_CLASSES[entry.classe as keyof typeof CATALOGO_CLASSES]?.nome ??
        entry.classe;
      const arteRk =
        entry.classe === 'guilda'
          ? obterArteClasse('espadachim').faceset
          : obterArteClasse(entry.classe as ClasseId).faceset;
      const tituloHtml = entry.titulo
        ? `<small style="color:var(--gold)">[${entry.titulo}]</small> `
        : '';
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px">
          <img src="${arteRk}" width="28" height="28" style="image-rendering:pixelated;border-radius:4px" alt="" />
          <div class="slot-meta">
            <strong>#${idx + 1} ${tituloHtml}${entry.nome} — ${nomeClasse}</strong>
            <span>Nv. ${entry.nivel_base} · ${entry.cartas_encontradas} cartas · ${entry.renascimentos} renascimentos${
              entry.torre_andar ? ` · Torre ${entry.torre_andar}` : ''
            }</span>
          </div>
        </div>
      `;
      const btnVer = document.createElement('button');
      btnVer.type = 'button';
      btnVer.className = 'btn';
      btnVer.textContent = 'Ver equipamento';
      btnVer.addEventListener('click', () => {
        ui.jogadorInspecionado = entry;
        aoAtualizar();
      });
      row.appendChild(btnVer);
      listCol.appendChild(row);
    });

    const inspCol = document.createElement('div');
    inspCol.className = 'panel';
    const alvo = ui.jogadorInspecionado ?? listaExibida[0];
    inspCol.innerHTML = `<div class="panel-header"><h2>Equipamento de ${alvo.nome}</h2></div>`;
    const eqList = document.createElement('div');
    eqList.className = 'slots-list';
    for (const slot of Object.keys(ROTULOS_SLOTS) as SlotEquipamento[]) {
      const item = alvo.equipamentos?.[slot] ?? null;
      const r = document.createElement('div');
      r.className = 'slot-row';
      r.innerHTML = item
        ? `<div class="slot-meta"><strong>${ROTULOS_SLOTS[slot]}</strong><span>${
            item.nivelRefino > 0 ? `+${item.nivelRefino} ` : ''
          }${item.nome} (${item.cartasEncaixadas?.length ?? 0} cartas)</span></div>`
        : `<div class="slot-meta"><strong>${ROTULOS_SLOTS[slot]}</strong><span>Vazio</span></div>`;
      eqList.appendChild(r);
    }
    inspCol.appendChild(eqList);

    grid.append(listCol, inspCol);
    panel.appendChild(grid);

    const idxMinha = listaExibida.findIndex(
      (e) => e.nome === personagem.nome || e.nome.startsWith(`${personagem.nome} (`)
    );
    const rodapePos = document.createElement('div');
    rodapePos.className = 'slot-row';
    rodapePos.style.marginTop = '8px';
    rodapePos.innerHTML = `<strong>Minha posição:</strong><span>${
      idxMinha >= 0 ? `#${idxMinha + 1} (${personagem.nome})` : `Fora do Top 100 (${personagem.nome})`
    }</span>`;
    panel.appendChild(rodapePos);
  } else {
    // Mercado Central
    const filtros = document.createElement('div');
    filtros.className = 'actions-row';

    const inpBusca = document.createElement('input');
    inpBusca.id = 'mercado-busca';
    inpBusca.type = 'text';
    inpBusca.className = 'name-input';
    inpBusca.placeholder = 'Filtrar item...';
    inpBusca.value = ui.filtroBusca;
    inpBusca.addEventListener('input', () => {
      ui.filtroBusca = inpBusca.value;
      aoAtualizar();
    });

    const inpRef = document.createElement('input');
    inpRef.type = 'number';
    inpRef.min = '0';
    inpRef.max = '10';
    inpRef.className = 'name-input';
    inpRef.style.width = '110px';
    inpRef.title = 'Refino mínimo';
    inpRef.placeholder = 'Refino >= 0';
    inpRef.value = String(ui.filtroMinRefino);
    inpRef.addEventListener('input', () => {
      ui.filtroMinRefino = Number(inpRef.value) || 0;
      aoAtualizar();
    });

    const inpCar = document.createElement('input');
    inpCar.type = 'number';
    inpCar.min = '0';
    inpCar.max = '4';
    inpCar.className = 'name-input';
    inpCar.style.width = '110px';
    inpCar.title = 'Cartas mínimas';
    inpCar.placeholder = 'Cartas >= 0';
    inpCar.value = String(ui.filtroMinCartas);
    inpCar.addEventListener('input', () => {
      ui.filtroMinCartas = Number(inpCar.value) || 0;
      aoAtualizar();
    });

    const inpRun = document.createElement('input');
    inpRun.type = 'number';
    inpRun.min = '0';
    inpRun.max = '4';
    inpRun.className = 'name-input';
    inpRun.style.width = '110px';
    inpRun.title = 'Runas mínimas';
    inpRun.placeholder = 'Runas >= 0';
    inpRun.value = String(ui.filtroMinRunas);
    inpRun.addEventListener('input', () => {
      ui.filtroMinRunas = Number(inpRun.value) || 0;
      aoAtualizar();
    });

    filtros.append(inpBusca, inpRef, inpCar, inpRun);
    panel.appendChild(filtros);

    const grid = document.createElement('div');
    grid.className = 'sheet-grid';

    // Esquerda: Anúncios e Ofertas de Compra
    const leftCol = document.createElement('div');
    leftCol.className = 'stack-col';

    const listAnuncios = document.createElement('div');
    listAnuncios.className = 'slots-list';
    const filtrados = ui.anuncios.filter((a) => {
      if (
        ui.filtroBusca &&
        !a.item_name.toLowerCase().includes(ui.filtroBusca.toLowerCase())
      ) {
        return false;
      }
      if (a.refine_level < ui.filtroMinRefino) return false;
      if (a.card_count < ui.filtroMinCartas) return false;
      if (a.rune_count < ui.filtroMinRunas) return false;
      return true;
    });

    if (filtrados.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bot-hint';
      empty.textContent = 'Nenhum anúncio ativo encontrado.';
      listAnuncios.appendChild(empty);
    } else {
      for (const a of filtrados) {
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `
          <div class="slot-meta">
            <strong>${a.refine_level > 0 ? `+${a.refine_level} ` : ''}${a.item_name} — ${a.price_coroas} Coroas</strong>
            <span>Vendedor: ${a.seller_name} · ${a.card_count} cartas · ${a.rune_count} runas</span>
          </div>
        `;
        const btnComp = document.createElement('button');
        btnComp.type = 'button';
        btnComp.className = 'btn btn-tab active';
        btnComp.textContent = 'Comprar';
        btnComp.disabled = !nuvemUi.personagemAtivoId;
        btnComp.addEventListener('click', async () => {
          if (!nuvemUi.personagemAtivoId) return;
          const res = await comprarAnuncioMercadoRpc(
            a.id,
            nuvemUi.personagemAtivoId
          );
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          await carregarDadosMercadoRanking(ui, aoAtualizar);
        });
        row.appendChild(btnComp);
        listAnuncios.appendChild(row);
      }
    }
    leftCol.appendChild(listAnuncios);

    // Ofertas de compra
    const offersBox = document.createElement('div');
    offersBox.className = 'panel';
    offersBox.innerHTML = `<div class="panel-header"><h2>Ofertas de Compra (${ui.ofertasCompra.length})</h2></div>`;
    const ofList = document.createElement('div');
    ofList.className = 'slots-list';
    for (const of of ui.ofertasCompra.slice(0, 6)) {
      const r = document.createElement('div');
      r.className = 'slot-row';
      r.innerHTML = `<div class="slot-meta"><strong>${of.item_name} (Refino >= ${of.min_refine})</strong><span>Até ${of.max_price_coroas} Coroas · por ${of.buyer_name}</span></div>`;
      ofList.appendChild(r);
    }
    offersBox.appendChild(ofList);
    leftCol.appendChild(offersBox);

    // Direita: Anunciar, Criar Oferta, Histórico 7d/30d
    const rightCol = document.createElement('div');
    rightCol.className = 'stack-col';

    // Anunciar item da mochila
    const sellBox = document.createElement('div');
    sellBox.className = 'panel';
    sellBox.innerHTML = `<div class="panel-header"><h2>Anunciar Item</h2></div>`;
    if (personagem.mochila.length > 0 && nuvemUi.personagemAtivoId) {
      const sel = document.createElement('select');
      sel.className = 'name-input';
      sel.style.width = '100%';
      for (const it of personagem.mochila) {
        const opt = document.createElement('option');
        opt.value = String(it.uid);
        opt.textContent = `${it.nivelRefino > 0 ? `+${it.nivelRefino} ` : ''}${it.nome} (x${it.quantidade})`;
        opt.selected = it.uid === ui.anunciarItemUid;
        sel.appendChild(opt);
      }
      if (!ui.anunciarItemUid) ui.anunciarItemUid = personagem.mochila[0].uid;
      sel.addEventListener('change', () => {
        ui.anunciarItemUid = Number(sel.value);
      });

      const inpP = document.createElement('input');
      inpP.type = 'number';
      inpP.min = '1';
      inpP.className = 'name-input';
      inpP.style.width = '100%';
      inpP.value = String(ui.anunciarPreco);
      inpP.addEventListener('input', () => {
        ui.anunciarPreco = Math.max(1, Number(inpP.value) || 1);
      });

      const btnAnunc = document.createElement('button');
      btnAnunc.type = 'button';
      btnAnunc.className = 'btn btn-tab active';
      btnAnunc.textContent = 'Publicar (taxa 1% + 5% venda / 3% VIP)';
      btnAnunc.addEventListener('click', async () => {
        if (!nuvemUi.personagemAtivoId || !ui.anunciarItemUid) return;
        const item = personagem.mochila.find((i) => i.uid === ui.anunciarItemUid);
        if (!item) return;
        const taxaAnuncio = calcularTaxaAnuncioMercado(ui.anunciarPreco);
        if (personagem.coroas < taxaAnuncio) {
          ui.mensagem = `Taxa de anúncio (1%) custa ${taxaAnuncio} Coroas.`;
          ui.erro = true;
          aoAtualizar();
          return;
        }
        const copiaItem = { ...item, quantidade: 1 };
        const res = await anunciarItemMercado(
          nuvemUi.personagemAtivoId,
          personagem.nome,
          copiaItem,
          ui.anunciarPreco
        );
        if (res.sucesso && res.saveServidor) {
          Object.assign(save, res.saveServidor);
          salvarJogoLocal(save);
        }
        ui.mensagem = res.mensagem;
        ui.erro = !res.sucesso;
        await carregarDadosMercadoRanking(ui, aoAtualizar);
      });
      sellBox.append(sel, inpP, btnAnunc);
    } else {
      const h = document.createElement('div');
      h.className = 'bot-hint';
      h.textContent = 'Carregue um personagem na aba Conta para anunciar itens.';
      sellBox.appendChild(h);
    }
    rightCol.appendChild(sellBox);

    // Criar oferta de compra
    const buyOrdBox = document.createElement('div');
    buyOrdBox.className = 'panel';
    buyOrdBox.innerHTML = `<div class="panel-header"><h2>Criar Oferta de Compra</h2></div>`;
    const selOf = document.createElement('select');
    selOf.className = 'name-input';
    selOf.style.width = '100%';
    for (const it of Object.values(CATALOGO_ITENS)) {
      const opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.nome;
      opt.selected = it.id === ui.ofertaItemId;
      selOf.appendChild(opt);
    }
    selOf.addEventListener('change', () => {
      ui.ofertaItemId = selOf.value;
    });

    const inpOfPreco = document.createElement('input');
    inpOfPreco.type = 'number';
    inpOfPreco.min = '1';
    inpOfPreco.className = 'name-input';
    inpOfPreco.style.width = '100%';
    inpOfPreco.value = String(ui.ofertaPrecoMax);
    inpOfPreco.addEventListener('input', () => {
      ui.ofertaPrecoMax = Math.max(1, Number(inpOfPreco.value) || 1);
    });

    const btnCriarOf = document.createElement('button');
    btnCriarOf.type = 'button';
    btnCriarOf.className = 'btn';
    btnCriarOf.textContent = 'Publicar oferta de compra';
    btnCriarOf.disabled = !nuvemUi.personagemAtivoId;
    btnCriarOf.addEventListener('click', async () => {
      if (!nuvemUi.personagemAtivoId) return;
      const def = CATALOGO_ITENS[ui.ofertaItemId];
      if (!def) return;
      const res = await criarOfertaCompra(
        nuvemUi.personagemAtivoId,
        personagem.nome,
        def.id,
        def.nome,
        ui.ofertaPrecoMax,
        ui.ofertaMinRefino
      );
      if (res.sucesso && res.saveServidor) {
        Object.assign(save, res.saveServidor);
        salvarJogoLocal(save);
      }
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      await carregarDadosMercadoRanking(ui, aoAtualizar);
    });
    buyOrdBox.append(selOf, inpOfPreco, btnCriarOf);
    rightCol.appendChild(buyOrdBox);

    // Histórico 7 e 30 dias
    const histBox = document.createElement('div');
    histBox.className = 'panel';
    histBox.innerHTML = `<div class="panel-header"><h2>Histórico de Preço (${ui.historicoDias} dias)</h2></div>`;
    const histBtns = document.createElement('div');
    histBtns.className = 'slot-buttons';
    for (const d of [7, 30] as const) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = ui.historicoDias === d ? 'btn btn-tab active' : 'btn';
      b.textContent = `${d} dias`;
      b.addEventListener('click', () => {
        ui.historicoDias = d;
        void carregarDadosMercadoRanking(ui, aoAtualizar);
      });
      histBtns.appendChild(b);
    }
    const selHist = document.createElement('select');
    selHist.className = 'name-input';
    selHist.style.width = '100%';
    for (const it of Object.values(CATALOGO_ITENS)) {
      const opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.nome;
      opt.selected = it.id === ui.historicoItemId;
      selHist.appendChild(opt);
    }
    selHist.addEventListener('change', () => {
      ui.historicoItemId = selHist.value;
      void carregarDadosMercadoRanking(ui, aoAtualizar);
    });

    const media =
      ui.historicoLista.length > 0
        ? Math.round(
            ui.historicoLista.reduce((acc, x) => acc + x.price_coroas, 0) /
              ui.historicoLista.length
          )
        : 0;
    const histInfo = document.createElement('div');
    histInfo.className = 'bot-hint';
    histInfo.textContent =
      ui.historicoLista.length > 0
        ? `${ui.historicoLista.length} vendas · Média: ${media} Coroas`
        : 'Sem vendas registradas neste período.';

    histBox.append(histBtns, selHist, histInfo);
    rightCol.appendChild(histBox);

    grid.append(leftCol, rightCol);
    panel.appendChild(grid);
  }

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  panel.appendChild(feedback);

  container.appendChild(panel);
}
