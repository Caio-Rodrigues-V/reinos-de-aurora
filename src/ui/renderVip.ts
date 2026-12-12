import type { SaveJogo } from '../game/save';
import type { EstadoNuvemUi } from './renderCloud';
import { consultarVipServidor, criarCheckoutVip } from './supabase';

export interface EstadoVipUi {
  carregando: boolean;
  mensagem: string;
  erro: boolean;
}

export function criarEstadoVipUi(): EstadoVipUi {
  return {
    carregando: false,
    mensagem: 'VIP de 30 dias por R$ 10,00 (PIX ou Cartão). Sem venda de poder direto.',
    erro: false,
  };
}

export function renderizarVip(
  container: HTMLElement,
  save: SaveJogo,
  nuvemUi: EstadoNuvemUi,
  ui: EstadoVipUi,
  aoAtualizar: () => void
): void {
  container.innerHTML = '';

  const panel = document.createElement('section');
  panel.className = 'panel';

  const expiraTexto =
    save.isVip && save.vipExpiresAtMs
      ? `Ativo até ${new Date(save.vipExpiresAtMs).toLocaleDateString('pt-BR')}`
      : save.isVip
        ? 'Ativo'
        : 'Inativo';

  panel.innerHTML = `
    <div class="panel-header">
      <h2>Assinatura VIP (30 dias — R$ 10,00)</h2>
      <span class="points-pill">${expiraTexto}</span>
    </div>
    <div class="tooltip-box">
      <div class="tooltip-title">Benefícios inclusos (conveniência e progresso justo)</div>
      <div class="tooltip-deltas">
        <span class="delta-chip">+30% XP Base e Classe</span>
        <span class="delta-chip">+20% Chance de Drop</span>
        <span class="delta-chip">Modo Dormir até 8 horas</span>
        <span class="delta-chip">Armazém Remoto</span>
        <span class="delta-chip">4º Slot de Atributos</span>
        <span class="delta-chip">Visual [VIP] no Chat</span>
      </div>
    </div>
  `;

  const btns = document.createElement('div');
  btns.className = 'slot-buttons';

  const btnAssinar = document.createElement('button');
  btnAssinar.type = 'button';
  btnAssinar.className = 'btn btn-tab active';
  btnAssinar.disabled = ui.carregando || !nuvemUi.usuario;
  btnAssinar.textContent = nuvemUi.usuario
    ? 'Assinar VIP 30 dias — R$ 10,00 (PIX / Cartão)'
    : 'Faça login na aba Conta para assinar';
  btnAssinar.addEventListener('click', async () => {
    ui.carregando = true;
    aoAtualizar();
    const res = await criarCheckoutVip();
    ui.carregando = false;
    ui.mensagem = res.mensagem;
    ui.erro = !res.sucesso;
    if (res.sucesso && res.checkoutUrl) {
      window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer');
    }
    aoAtualizar();
  });

  const btnVerificar = document.createElement('button');
  btnVerificar.type = 'button';
  btnVerificar.className = 'btn';
  btnVerificar.disabled = !nuvemUi.usuario;
  btnVerificar.textContent = 'Verificar pagamento';
  btnVerificar.addEventListener('click', async () => {
    const expMs = await consultarVipServidor();
    if (expMs && expMs > Date.now()) {
      save.isVip = true;
      save.vipExpiresAtMs = expMs;
      ui.mensagem = `VIP confirmado até ${new Date(expMs).toLocaleDateString('pt-BR')}!`;
      ui.erro = false;
    } else {
      ui.mensagem = 'Nenhum pagamento aprovado encontrado ainda.';
      ui.erro = true;
    }
    aoAtualizar();
  });

  btns.append(btnAssinar, btnVerificar);
  panel.appendChild(btns);

  const feedback = document.createElement('div');
  feedback.className = ui.erro ? 'feedback error' : 'feedback';
  feedback.textContent = ui.mensagem;
  panel.appendChild(feedback);

  container.appendChild(panel);
}
