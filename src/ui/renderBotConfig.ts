import type { AcaoJogo, RespostaAcaoServidor } from '../game/actions';
import {
  carregarPerfilBot,
  clonarDadosBot,
  salvarPerfilBot,
  type ConfiguracaoBot,
  type ConfiguracaoBotDados,
  type ModoAtaqueBot,
  type PosturaGrupoBot,
} from '../game/bot';
import { definirBotLigado, type EstadoCaca } from '../game/combat';
import { obterTodasHabilidadesClasse } from '../game/data/classes';
import { buscarDefinicaoItem } from '../game/data/items';
import { MAPAS, buscarMapaPorId } from '../game/data/maps';
import { indiceFontes } from '../game/drops';
import type { Personagem } from '../game/types';
import { criarHtmlIconeSkill } from './art/skillIcons';

export type AbaBot =
  | 'cacada'
  | 'ataque'
  | 'suporte'
  | 'sobrevivencia'
  | 'coleta'
  | 'cidade'
  | 'grupo'
  | 'perfis'
  | 'avancado';

export interface EstadoBotUi {
  aba: AbaBot;
  mapaEditandoId: string;
  rascunho: ConfiguracaoBotDados;
  nomePerfilInput: string;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoBotUi(
  config: ConfiguracaoBot,
  mapaAtualId: string
): EstadoBotUi {
  return {
    aba: 'cacada',
    mapaEditandoId: mapaAtualId,
    rascunho: clonarDadosBot(config),
    nomePerfilInput: '',
    mensagem: 'Edite as regras e clique em Salvar ou Salvar e iniciar.',
    erro: false,
  };
}

function aplicarRascunho(
  config: ConfiguracaoBot,
  rascunho: ConfiguracaoBotDados
): void {
  const copia = clonarDadosBot(rascunho);
  config.alvosPorMapa = copia.alvosPorMapa;
  config.ataque = copia.ataque;
  config.suporte = copia.suporte;
  config.sobrevivencia = copia.sobrevivencia;
  config.coleta = copia.coleta;
  config.cidade = copia.cidade;
  config.grupo = copia.grupo;
}

const ABAS_BOT: Array<{ id: AbaBot; rotulo: string }> = [
  { id: 'cacada', rotulo: 'Caçada' },
  { id: 'ataque', rotulo: 'Ataque' },
  { id: 'suporte', rotulo: 'Suporte' },
  { id: 'sobrevivencia', rotulo: 'Sobrevivência' },
  { id: 'coleta', rotulo: 'Coleta' },
  { id: 'cidade', rotulo: 'Cidade' },
  { id: 'grupo', rotulo: 'Grupo' },
  { id: 'perfis', rotulo: 'Perfis' },
  { id: 'avancado', rotulo: 'Avançado' },
];

export function renderizarConfiguracaoBot(
  container: HTMLElement,
  personagem: Personagem,
  estadoCaca: EstadoCaca,
  config: ConfiguracaoBot,
  ui: EstadoBotUi,
  aoAtualizar: () => void,
  aoFecharParaCaca: () => void,
  aoExecutarAcao?: (acao: AcaoJogo) => RespostaAcaoServidor
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel bot-panel';

  // Topbar do modal/painel: título + interruptor geral
  const header = document.createElement('div');
  header.className = 'panel-header';

  const mapaAtual = buscarMapaPorId(estadoCaca.mapaAtualId);
  const titleWrap = document.createElement('div');
  titleWrap.innerHTML = `<h2>Configuração do bot</h2><span class="bot-subtitle">Mapa selecionado: ${mapaAtual.nome}</span>`;

  const switchBtn = document.createElement('button');
  switchBtn.type = 'button';
  switchBtn.className = config.ligado ? 'btn btn-hunt active' : 'btn btn-hunt';
  switchBtn.style.width = 'auto';
  switchBtn.style.padding = '8px 14px';
  switchBtn.textContent = config.ligado
    ? 'Interruptor Geral: LIGADO'
    : 'Interruptor Geral: DESLIGADO';
  switchBtn.addEventListener('click', () => {
    const res = definirBotLigado(
      personagem,
      estadoCaca,
      config,
      !config.ligado
    );
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    aoAtualizar();
  });

  header.append(titleWrap, switchBtn);
  panel.appendChild(header);

  // Layout interno: abas laterais/topo + conteúdo
  const body = document.createElement('div');
  body.className = 'bot-body';

  const tabsCol = document.createElement('div');
  tabsCol.className = 'bot-tabs';
  for (const aba of ABAS_BOT) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = ui.aba === aba.id ? 'btn btn-tab active' : 'btn btn-tab';
    btn.textContent = aba.rotulo;
    btn.addEventListener('click', () => {
      ui.aba = aba.id;
      aoAtualizar();
    });
    tabsCol.appendChild(btn);
  }
  body.appendChild(tabsCol);

  const content = document.createElement('div');
  content.className = 'bot-content';

  if (ui.aba === 'cacada') {
    const selectWrap = document.createElement('div');
    selectWrap.className = 'bot-field';
    selectWrap.innerHTML = `<label for="bot-mapa-select">Configurar monstros do mapa (pode editar antes de entrar):</label>`;
    const select = document.createElement('select');
    select.id = 'bot-mapa-select';
    select.className = 'name-input';
    select.style.width = '100%';
    for (const m of MAPAS) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.nome} (Nv. ${m.nivelMinimo}+)`;
      opt.selected = m.id === ui.mapaEditandoId;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      ui.mapaEditandoId = select.value;
      aoAtualizar();
    });
    selectWrap.appendChild(select);
    content.appendChild(selectWrap);

    const mapaAlvo = buscarMapaPorId(ui.mapaEditandoId);
    const listaAtual =
      ui.rascunho.alvosPorMapa[mapaAlvo.id] ??
      mapaAlvo.monstros.map((m) => m.id);

    const list = document.createElement('div');
    list.className = 'bot-checklist';
    for (const monstro of mapaAlvo.monstros) {
      const label = document.createElement('label');
      label.className = 'check-row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = listaAtual.includes(monstro.id);
      cb.addEventListener('change', () => {
        const set = new Set(ui.rascunho.alvosPorMapa[mapaAlvo.id] ?? []);
        if (cb.checked) {
          set.add(monstro.id);
        } else {
          set.delete(monstro.id);
        }
        ui.rascunho.alvosPorMapa[mapaAlvo.id] = Array.from(set);
      });
      const txt = document.createElement('span');
      txt.textContent = `${monstro.nome} (Nv. ${monstro.nivel} · ${monstro.hpMaximo} HP)`;
      label.append(cb, txt);
      list.appendChild(label);
    }

    const labelChefe = document.createElement('label');
    labelChefe.className = 'check-row';
    const cbChefe = document.createElement('input');
    cbChefe.type = 'checkbox';
    cbChefe.checked = ui.rascunho.cacarChefe !== false;
    cbChefe.addEventListener('change', () => {
      ui.rascunho.cacarChefe = cbChefe.checked;
    });
    const txtChefe = document.createElement('span');
    txtChefe.textContent = `Caçar chefe (${mapaAlvo.chefe.nome} — Nv. ${mapaAlvo.chefe.nivel})`;
    labelChefe.append(cbChefe, txtChefe);
    list.appendChild(labelChefe);

    const labelZona = document.createElement('label');
    labelZona.className = 'check-row';
    const cbZona = document.createElement('input');
    cbZona.type = 'checkbox';
    cbZona.checked = Boolean(ui.rascunho.cacarNaZona);
    cbZona.addEventListener('change', () => {
      ui.rascunho.cacarNaZona = cbZona.checked;
    });
    const txtZona = document.createElement('span');
    txtZona.textContent = 'Caçar na zona (prioriza monstros em zonas de bônus)';
    labelZona.append(cbZona, txtZona);
    list.appendChild(labelZona);

    const labelRaide = document.createElement('label');
    labelRaide.className = 'bot-check-row';
    const cbRaide = document.createElement('input');
    cbRaide.type = 'checkbox';
    cbRaide.checked = ui.rascunho.modoRaide !== false;
    cbRaide.addEventListener('change', () => {
      ui.rascunho.modoRaide = cbRaide.checked;
    });
    const txtRaide = document.createElement('span');
    txtRaide.textContent = 'Modo raide (sai de áreas vermelhas e foca adds)';
    labelRaide.append(cbRaide, txtRaide);
    list.appendChild(labelRaide);

    content.appendChild(list);

    // Modo Farmar Item
    const farmBox = document.createElement('div');
    farmBox.className = 'tooltip-box';
    farmBox.style.marginTop = '10px';
    farmBox.innerHTML = `<div class="tooltip-title">Modo Farmar Item</div>`;

    const farmState =
      ui.rascunho.farmarItem ??
      (ui.rascunho.farmarItem = {
        ativo: false,
        itemId: '',
        quantidadeAlvo: 10,
      });

    const lblFarm = document.createElement('label');
    lblFarm.className = 'check-row';
    const cbFarm = document.createElement('input');
    cbFarm.type = 'checkbox';
    cbFarm.checked = farmState.ativo;
    cbFarm.addEventListener('change', () => {
      farmState.ativo = cbFarm.checked;
    });
    const txtFarm = document.createElement('span');
    txtFarm.textContent = 'Ativar farm automático do item escolhido (para ao atingir meta)';
    lblFarm.append(cbFarm, txtFarm);
    farmBox.appendChild(lblFarm);

    const itensDropaveis = Object.values(indiceFontes()).filter(
      (f) => f.drops.some((d) => !d.ehChefe)
    );
    const selFarm = document.createElement('select');
    selFarm.className = 'name-input';
    selFarm.style.width = '100%';
    selFarm.style.marginTop = '6px';
    const optNenhum = document.createElement('option');
    optNenhum.value = '';
    optNenhum.textContent = '(Escolha um item para farmar)';
    selFarm.appendChild(optNenhum);
    for (const f of itensDropaveis) {
      const defF = buscarDefinicaoItem(f.itemId);
      if (!defF) continue;
      const opt = document.createElement('option');
      opt.value = f.itemId;
      opt.textContent = `${defF.nome} (${f.drops[0].mapaNome})`;
      opt.selected = farmState.itemId === f.itemId;
      selFarm.appendChild(opt);
    }
    selFarm.addEventListener('change', () => {
      farmState.itemId = selFarm.value;
    });
    farmBox.appendChild(selFarm);

    farmBox.appendChild(
      criarCampoNumero(
        'Quantidade alvo na mochila',
        farmState.quantidadeAlvo,
        1,
        999,
        (v) => {
          farmState.quantidadeAlvo = v;
        }
      )
    );
    content.appendChild(farmBox);
  } else if (ui.aba === 'ataque') {
    const modos: Array<{ id: ModoAtaqueBot; label: string }> = [
      { id: 'so_basico', label: 'Só ataque básico' },
      { id: 'habilidades_e_basico', label: 'Habilidades + ataque básico' },
      { id: 'so_habilidades', label: 'Só habilidades' },
    ];

    const modoWrap = document.createElement('div');
    modoWrap.className = 'bot-field';
    modoWrap.innerHTML = `<label for="bot-modo-ataque">Modo de ataque</label>`;
    const selectModo = document.createElement('select');
    selectModo.id = 'bot-modo-ataque';
    selectModo.className = 'name-input';
    selectModo.style.width = '100%';
    for (const m of modos) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      opt.selected = ui.rascunho.ataque.modo === m.id;
      selectModo.appendChild(opt);
    }
    selectModo.addEventListener('change', () => {
      ui.rascunho.ataque.modo = selectModo.value as ModoAtaqueBot;
    });
    modoWrap.appendChild(selectModo);
    content.appendChild(modoWrap);

    const rotWrap = document.createElement('div');
    rotWrap.className = 'bot-field';
    rotWrap.innerHTML = `<strong>Rotação de até 5 habilidades</strong><span class="bot-hint">Escolha habilidades ativas aprendidas para a rotação.</span>`;
    const slotsRot = document.createElement('div');
    slotsRot.className = 'bot-checklist';

    const ativasAprendidas = obterTodasHabilidadesClasse(
      personagem.classe
    ).filter(
      (h) =>
        (h.tipo === 'ativa' || h.tipo === 'area' || h.tipo === 'cura') &&
        (personagem.habilidadesAprendidas[h.id] ?? 0) > 0
    );

    for (let i = 0; i < 5; i += 1) {
      const rowRot = document.createElement('div');
      rowRot.style.display = 'flex';
      rowRot.style.alignItems = 'center';
      rowRot.style.gap = '6px';

      const iconWrap = document.createElement('span');
      const atualId = ui.rascunho.ataque.rotacaoHabilidades[i];
      const atualHab = ativasAprendidas.find((h) => h.id === atualId);
      iconWrap.innerHTML = atualHab
        ? criarHtmlIconeSkill(atualHab.id, atualHab.tipo, atualHab.elemento, {
            tamanho: 32,
          })
        : '';

      const sel = document.createElement('select');
      sel.className = 'name-input';
      sel.style.width = '100%';

      const optVazio = document.createElement('option');
      optVazio.value = '';
      optVazio.textContent = `Slot ${i + 1}: (Vazio)`;
      sel.appendChild(optVazio);

      for (const hab of ativasAprendidas) {
        const opt = document.createElement('option');
        opt.value = hab.id;
        opt.textContent = `${hab.nome} (Nv. ${
          personagem.habilidadesAprendidas[hab.id]
        } · ${hab.custoSp} SP)`;
        opt.selected = ui.rascunho.ataque.rotacaoHabilidades[i] === hab.id;
        sel.appendChild(opt);
      }

      sel.addEventListener('change', () => {
        ui.rascunho.ataque.rotacaoHabilidades[i] = sel.value;
        const hSel = ativasAprendidas.find((h) => h.id === sel.value);
        iconWrap.innerHTML = hSel
          ? criarHtmlIconeSkill(hSel.id, hSel.tipo, hSel.elemento, {
              tamanho: 32,
            })
          : '';
      });
      rowRot.append(iconWrap, sel);
      slotsRot.appendChild(rowRot);
    }
    rotWrap.appendChild(slotsRot);
    content.appendChild(rotWrap);

    content.appendChild(
      criarCampoNumero(
        'Reserva de SP para buffs (%)',
        ui.rascunho.ataque.reservaSpBuffs,
        0,
        90,
        (v) => {
          ui.rascunho.ataque.reservaSpBuffs = v;
        }
      )
    );
  } else if (ui.aba === 'suporte') {
    const info = document.createElement('div');
    info.className = 'bot-hint';
    info.textContent =
      'Fila de buffs e curas automáticas por porcentagem de HP.';
    content.appendChild(info);

    for (const item of ui.rascunho.suporte.fila) {
      const row = document.createElement('div');
      row.className = 'slot-row';
      const left = document.createElement('label');
      left.className = 'check-row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.ativo;
      cb.addEventListener('change', () => {
        item.ativo = cb.checked;
      });
      const txt = document.createElement('span');
      txt.textContent = `${item.nome} (${item.tipo})`;
      left.append(cb, txt);

      const hpInput = document.createElement('input');
      hpInput.type = 'number';
      hpInput.min = '5';
      hpInput.max = '95';
      hpInput.className = 'name-input';
      hpInput.style.width = '84px';
      hpInput.value = String(item.hpAbaixoPercent);
      hpInput.addEventListener('input', () => {
        item.hpAbaixoPercent = clamp(Number(hpInput.value) || 40, 5, 95);
      });

      row.append(left, hpInput);
      content.appendChild(row);
    }
  } else if (ui.aba === 'sobrevivencia') {
    content.appendChild(
      criarCampoNumero(
        'Usar poção de HP abaixo de (%)',
        ui.rascunho.sobrevivencia.pocaoHpPercent,
        5,
        95,
        (v) => {
          ui.rascunho.sobrevivencia.pocaoHpPercent = v;
        }
      )
    );
    content.appendChild(
      criarCampoNumero(
        'Usar poção de SP abaixo de (%)',
        ui.rascunho.sobrevivencia.pocaoSpPercent,
        5,
        95,
        (v) => {
          ui.rascunho.sobrevivencia.pocaoSpPercent = v;
        }
      )
    );
    content.appendChild(
      criarCampoNumero(
        'Sentar para descansar com HP abaixo de (%)',
        ui.rascunho.sobrevivencia.sentarAbaixoHpPercent,
        0,
        90,
        (v) => {
          ui.rascunho.sobrevivencia.sentarAbaixoHpPercent = v;
        }
      )
    );
    content.appendChild(
      criarCampoNumero(
        'Sentar para descansar com SP abaixo de (%)',
        ui.rascunho.sobrevivencia.sentarAbaixoSpPercent,
        0,
        90,
        (v) => {
          ui.rascunho.sobrevivencia.sentarAbaixoSpPercent = v;
        }
      )
    );
  } else if (ui.aba === 'coleta') {
    const check = document.createElement('label');
    check.className = 'check-row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = ui.rascunho.coleta.coletarDoChao;
    cb.addEventListener('change', () => {
      ui.rascunho.coleta.coletarDoChao = cb.checked;
    });
    const span = document.createElement('span');
    span.textContent = 'Pegar itens do chão automaticamente';
    check.append(cb, span);
    content.appendChild(check);

    const checkComum = document.createElement('label');
    checkComum.className = 'check-row';
    const cbComum = document.createElement('input');
    cbComum.type = 'checkbox';
    cbComum.checked = Boolean(ui.rascunho.coleta.ignorarMateriaisComuns);
    cbComum.addEventListener('change', () => {
      ui.rascunho.coleta.ignorarMateriaisComuns = cbComum.checked;
    });
    const spanComum = document.createElement('span');
    spanComum.textContent = 'Ignorar materiais comuns';
    checkComum.append(cbComum, spanComum);
    content.appendChild(checkComum);

    content.appendChild(
      criarCampoNumero(
        'Raio de coleta no mapa (px)',
        ui.rascunho.coleta.raioColeta,
        40,
        600,
        (v) => {
          ui.rascunho.coleta.raioColeta = v;
        }
      )
    );

    const todosDrops = Array.from(
      new Map(
        MAPAS.flatMap((m) =>
          m.monstros.flatMap((mo) =>
            mo.tabelaDrops.map((d) => [d.itemId, d.nome] as const)
          )
        )
      ).entries()
    );

    const ignTitle = document.createElement('div');
    ignTitle.className = 'bot-hint';
    ignTitle.textContent = 'Itens ignorados na coleta:';
    content.appendChild(ignTitle);

    const ignList = document.createElement('div');
    ignList.className = 'bot-checklist';
    for (const [itemId, nome] of todosDrops) {
      const row = document.createElement('label');
      row.className = 'check-row';
      const icb = document.createElement('input');
      icb.type = 'checkbox';
      icb.checked = ui.rascunho.coleta.itensIgnorados.includes(itemId);
      icb.addEventListener('change', () => {
        const set = new Set(ui.rascunho.coleta.itensIgnorados);
        if (icb.checked) {
          set.add(itemId);
        } else {
          set.delete(itemId);
        }
        ui.rascunho.coleta.itensIgnorados = Array.from(set);
      });
      const itxt = document.createElement('span');
      itxt.textContent = nome;
      row.append(icb, itxt);
      ignList.appendChild(row);
    }
    content.appendChild(ignList);
  } else if (ui.aba === 'cidade') {
    const checkPeso = document.createElement('label');
    checkPeso.className = 'check-row';
    const cbPeso = document.createElement('input');
    cbPeso.type = 'checkbox';
    cbPeso.checked = ui.rascunho.cidade.voltarPorPeso;
    cbPeso.addEventListener('change', () => {
      ui.rascunho.cidade.voltarPorPeso = cbPeso.checked;
    });
    const spPeso = document.createElement('span');
    spPeso.textContent = 'Voltar à cidade quando o peso passar do limite';
    checkPeso.append(cbPeso, spPeso);
    content.appendChild(checkPeso);

    content.appendChild(
      criarCampoNumero(
        'Limite de peso para voltar (%)',
        ui.rascunho.cidade.pesoMaximoPercent,
        30,
        99,
        (v) => {
          ui.rascunho.cidade.pesoMaximoPercent = v;
        }
      )
    );

    const checkPocao = document.createElement('label');
    checkPocao.className = 'check-row';
    const cbPocao = document.createElement('input');
    cbPocao.type = 'checkbox';
    cbPocao.checked = ui.rascunho.cidade.voltarSemPocoes;
    cbPocao.addEventListener('change', () => {
      ui.rascunho.cidade.voltarSemPocoes = cbPocao.checked;
    });
    const spPocao = document.createElement('span');
    spPocao.textContent = 'Voltar à cidade quando acabarem as poções de HP';
    checkPocao.append(cbPocao, spPocao);
    content.appendChild(checkPocao);

    content.appendChild(
      criarCampoNumero(
        'Reabastecer poções de HP até',
        ui.rascunho.cidade.reabastecerPocoesHp,
        5,
        100,
        (v) => {
          ui.rascunho.cidade.reabastecerPocoesHp = v;
        }
      )
    );
    content.appendChild(
      criarCampoNumero(
        'Reabastecer poções de SP até',
        ui.rascunho.cidade.reabastecerPocoesSp,
        0,
        100,
        (v) => {
          ui.rascunho.cidade.reabastecerPocoesSp = v;
        }
      )
    );
  } else if (ui.aba === 'grupo') {
    const grupoAtual = ui.rascunho.grupo ?? {
      postura: 'dano' as PosturaGrupoBot,
      seguirLider: true,
    };
    ui.rascunho.grupo = grupoAtual;

    const selWrap = document.createElement('div');
    selWrap.className = 'bot-field';
    selWrap.innerHTML = `<label for="bot-postura-grupo">Postura do bot em grupo</label>`;
    const sel = document.createElement('select');
    sel.id = 'bot-postura-grupo';
    sel.className = 'name-input';
    sel.style.width = '100%';
    const posturas: Array<{ id: PosturaGrupoBot; label: string }> = [
      { id: 'tanque', label: 'Tanque (segurar monstros)' },
      { id: 'dano', label: 'Dano (focar eliminação)' },
      { id: 'suporte', label: 'Suporte (priorizar curas e buffs)' },
    ];
    for (const p of posturas) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      opt.selected = grupoAtual.postura === p.id;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => {
      grupoAtual.postura = sel.value as PosturaGrupoBot;
    });
    selWrap.appendChild(sel);
    content.appendChild(selWrap);

    const checkSeguir = document.createElement('label');
    checkSeguir.className = 'check-row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = grupoAtual.seguirLider;
    cb.addEventListener('change', () => {
      grupoAtual.seguirLider = cb.checked;
    });
    const sp = document.createElement('span');
    sp.textContent = 'Seguir o líder do grupo automaticamente';
    checkSeguir.append(cb, sp);
    content.appendChild(checkSeguir);
  } else if (ui.aba === 'perfis') {
    const saveRow = document.createElement('div');
    saveRow.className = 'actions-row';

    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'name-input';
    inp.style.flex = '1';
    inp.placeholder = 'Nome do perfil (ex.: Farm Seguro)';
    inp.value = ui.nomePerfilInput;
    inp.addEventListener('input', () => {
      ui.nomePerfilInput = inp.value;
    });

    const btnSalvarPerfil = document.createElement('button');
    btnSalvarPerfil.type = 'button';
    btnSalvarPerfil.className = 'btn';
    btnSalvarPerfil.textContent = 'Salvar perfil';
    btnSalvarPerfil.addEventListener('click', () => {
      aplicarRascunho(config, ui.rascunho);
      const res = salvarPerfilBot(config, ui.nomePerfilInput);
      ui.mensagem = res.mensagem;
      ui.erro = !res.sucesso;
      if (res.sucesso) {
        ui.nomePerfilInput = '';
      }
      aoAtualizar();
    });

    saveRow.append(inp, btnSalvarPerfil);
    content.appendChild(saveRow);

    const list = document.createElement('div');
    list.className = 'slots-list';
    if (config.perfis.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'bot-hint';
      empty.textContent = 'Nenhum perfil salvo ainda.';
      list.appendChild(empty);
    } else {
      for (const perfil of config.perfis) {
        const row = document.createElement('div');
        row.className = 'slot-row';
        row.innerHTML = `<div class="slot-meta"><strong>${perfil.nome}</strong><span>Salvo às ${perfil.salvoEm}</span></div>`;

        const btnCarregar = document.createElement('button');
        btnCarregar.type = 'button';
        btnCarregar.className = 'btn';
        btnCarregar.textContent = 'Carregar';
        btnCarregar.addEventListener('click', () => {
          const res = carregarPerfilBot(config, perfil.id);
          ui.rascunho = clonarDadosBot(config);
          ui.mensagem = res.mensagem;
          ui.erro = !res.sucesso;
          aoAtualizar();
        });
        row.appendChild(btnCarregar);
        list.appendChild(row);
      }
    }
    content.appendChild(list);
  } else if (ui.aba === 'avancado') {
    const live = document.createElement('div');
    live.className = 'tooltip-box';
    live.innerHTML = `
      <div class="tooltip-title">O que o bot está fazendo agora</div>
      <div id="bot-live-acao">${estadoCaca.acaoAtualBot}</div>
    `;
    content.appendChild(live);

    const stats = document.createElement('div');
    stats.className = 'stats-grid';
    stats.id = 'bot-live-contadores';
    stats.innerHTML = `
      <div class="stat-item"><span>Abates na sessão</span><strong>${estadoCaca.contadoresSessao.abates}</strong></div>
      <div class="stat-item"><span>Poções HP usadas</span><strong>${estadoCaca.contadoresSessao.pocoesHpUsadas}</strong></div>
      <div class="stat-item"><span>Poções SP usadas</span><strong>${estadoCaca.contadoresSessao.pocoesSpUsadas}</strong></div>
      <div class="stat-item"><span>Itens coletados</span><strong>${estadoCaca.contadoresSessao.itensColetados}</strong></div>
      <div class="stat-item"><span>Idas à cidade</span><strong>${estadoCaca.contadoresSessao.idasCidade}</strong></div>
      <div class="stat-item"><span>Poções atuais</span><strong>${estadoCaca.pocoesHp} HP · ${estadoCaca.pocoesSp} SP</strong></div>
    `;
    content.appendChild(stats);
  }

  body.appendChild(content);
  panel.appendChild(body);

  // Rodapé fixo: Descartar, Salvar, Salvar e iniciar
  const footer = document.createElement('div');
  footer.className = 'bot-footer';

  const msg = document.createElement('span');
  msg.className = ui.erro ? 'feedback error' : 'feedback';
  msg.textContent = ui.mensagem;

  const btns = document.createElement('div');
  btns.className = 'slot-buttons';

  const btnDescartar = document.createElement('button');
  btnDescartar.type = 'button';
  btnDescartar.className = 'btn';
  btnDescartar.textContent = 'Descartar';
  btnDescartar.addEventListener('click', () => {
    ui.rascunho = clonarDadosBot(config);
    ui.mensagem = 'Alterações descartadas.';
    ui.erro = false;
    aoAtualizar();
  });

  const btnSalvar = document.createElement('button');
  btnSalvar.type = 'button';
  btnSalvar.className = 'btn';
  btnSalvar.textContent = 'Salvar';
  btnSalvar.addEventListener('click', () => {
    aplicarRascunho(config, ui.rascunho);
    if (aoExecutarAcao) {
      aoExecutarAcao({ tipo: 'atualizar_bot', dados: clonarDadosBot(config) });
    }
    ui.mensagem = 'Configuração do bot salva.';
    ui.erro = false;
    aoAtualizar();
  });

  const btnSalvarIniciar = document.createElement('button');
  btnSalvarIniciar.type = 'button';
  btnSalvarIniciar.className = 'btn btn-tab active';
  btnSalvarIniciar.textContent = 'Salvar e iniciar';
  btnSalvarIniciar.addEventListener('click', () => {
    aplicarRascunho(config, ui.rascunho);
    if (aoExecutarAcao) {
      aoExecutarAcao({ tipo: 'atualizar_bot', dados: clonarDadosBot(config) });
    }
    const res = aoExecutarAcao
      ? aoExecutarAcao({ tipo: 'alternar_caca', ligar: true })
      : definirBotLigado(personagem, estadoCaca, config, true);
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    if (res.sucesso) {
      aoFecharParaCaca();
    } else {
      aoAtualizar();
    }
  });

  btns.append(btnDescartar, btnSalvar, btnSalvarIniciar);
  footer.append(msg, btns);
  panel.appendChild(footer);

  container.appendChild(panel);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function criarCampoNumero(
  rotulo: string,
  valorInicial: number,
  min: number,
  max: number,
  onChange: (valor: number) => void
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'slot-row';
  const label = document.createElement('span');
  label.textContent = rotulo;

  const inp = document.createElement('input');
  inp.type = 'number';
  inp.min = String(min);
  inp.max = String(max);
  inp.className = 'name-input';
  inp.style.width = '90px';
  inp.value = String(valorInicial);
  inp.addEventListener('input', () => {
    onChange(clamp(Number(inp.value) || min, min, max));
  });

  wrap.append(label, inp);
  return wrap;
}
