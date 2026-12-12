let audioCtx: AudioContext | null = null;
let mudo = false;

function obterContexto(): AudioContext | null {
  if (mudo || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function tocarTom(
  freqInicio: number,
  freqFim: number,
  duracaoSeg: number,
  tipo: OscillatorType = 'triangle',
  volume = 0.05
): void {
  const ctx = obterContexto();
  if (!ctx) return;

  const agora = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(freqInicio, agora);
  osc.frequency.exponentialRampToValueAtTime(
    Math.max(40, freqFim),
    agora + duracaoSeg
  );

  gain.gain.setValueAtTime(volume, agora);
  gain.gain.exponentialRampToValueAtTime(0.001, agora + duracaoSeg);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(agora);
  osc.stop(agora + duracaoSeg);
}

export function definirMudo(valor: boolean): void {
  mudo = valor;
}

export function estaMudo(): boolean {
  return mudo;
}

export function tocarSomAtaque(): void {
  tocarTom(240, 110, 0.07, 'square', 0.03);
}

export function tocarSomCritico(): void {
  tocarTom(520, 180, 0.12, 'sawtooth', 0.05);
}

export function tocarSomLoot(): void {
  tocarTom(660, 990, 0.11, 'sine', 0.045);
}

export function tocarSomNivel(): void {
  tocarTom(440, 880, 0.22, 'triangle', 0.06);
}
