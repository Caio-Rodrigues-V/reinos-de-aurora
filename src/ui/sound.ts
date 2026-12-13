let audioCtx: AudioContext | null = null;
let mudo = false;
let volumeMusica = 0.35;
let volumeEfeitos = 0.6;
let musicaAtualEl: HTMLAudioElement | null = null;
let musicaAtualUrl = '';

const AUDIO_STORAGE_KEY = 'reinos_aurora_audio';

function carregarPreferenciasAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      mudo?: boolean;
      volumeMusica?: number;
      volumeEfeitos?: number;
    };
    if (typeof parsed.mudo === 'boolean') mudo = parsed.mudo;
    if (typeof parsed.volumeMusica === 'number') {
      volumeMusica = Math.max(0, Math.min(1, parsed.volumeMusica));
    }
    if (typeof parsed.volumeEfeitos === 'number') {
      volumeEfeitos = Math.max(0, Math.min(1, parsed.volumeEfeitos));
    }
  } catch {
    // ignora
  }
}

function salvarPreferenciasAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      AUDIO_STORAGE_KEY,
      JSON.stringify({ mudo, volumeMusica, volumeEfeitos })
    );
  } catch {
    // ignora
  }
}

carregarPreferenciasAudio();

const MUSICA_POR_MAPA: Record<string, string> = {
  'campos-de-aurora': '/assets/ninja/Audio/Musics/11 - Clearing.ogg',
  'bosque-nebuloso': '/assets/ninja/Audio/Musics/37 - Dark Forest.ogg',
  'ruinas-de-solis': '/assets/ninja/Audio/Musics/30 - Ruins.ogg',
  'desfiladeiro-da-bruma': '/assets/ninja/Audio/Musics/16 - Melancholia.ogg',
  'pantano-de-cinza': '/assets/ninja/Audio/Musics/14 - Curse.ogg',
  'dunas-de-ambar': '/assets/ninja/Audio/Musics/23 - Road.ogg',
  'cidadela-de-vidro': '/assets/ninja/Audio/Musics/12 - Temple.ogg',
  'catacumbas-esquecidas': '/assets/ninja/Audio/Musics/40 - Crypt.ogg',
  'forja-vulcanica': '/assets/ninja/Audio/Musics/24 - Final Area.ogg',
  'pico-estelar': '/assets/ninja/Audio/Musics/19 - Ascension.ogg',
};

function obterContexto(): AudioContext | null {
  if (mudo || volumeEfeitos <= 0 || typeof window === 'undefined') return null;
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

  gain.gain.setValueAtTime(volume * volumeEfeitos, agora);
  gain.gain.exponentialRampToValueAtTime(0.001, agora + duracaoSeg);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(agora);
  osc.stop(agora + duracaoSeg);
}

function tocarArquivoSfx(url: string, fatorVol = 0.45): boolean {
  if (mudo || volumeEfeitos <= 0 || typeof Audio === 'undefined') return false;
  try {
    const a = new Audio(url);
    a.volume = Math.max(0, Math.min(1, volumeEfeitos * fatorVol));
    void a.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function tocarMusicaMapa(mapaId: string): void {
  if (typeof Audio === 'undefined') return;
  const url =
    MUSICA_POR_MAPA[mapaId] ?? '/assets/ninja/Audio/Musics/11 - Clearing.ogg';
  if (musicaAtualUrl === url && musicaAtualEl) {
    musicaAtualEl.volume = mudo ? 0 : volumeMusica;
    if (!mudo && volumeMusica > 0 && musicaAtualEl.paused) {
      void musicaAtualEl.play().catch(() => {});
    }
    return;
  }
  if (musicaAtualEl) {
    musicaAtualEl.pause();
  }
  musicaAtualUrl = url;
  musicaAtualEl = new Audio(url);
  musicaAtualEl.loop = true;
  musicaAtualEl.volume = mudo ? 0 : volumeMusica;
  if (!mudo && volumeMusica > 0) {
    void musicaAtualEl.play().catch(() => {});
  }
}

export function definirMudo(valor: boolean): void {
  mudo = valor;
  if (musicaAtualEl) {
    musicaAtualEl.volume = mudo ? 0 : volumeMusica;
  }
  salvarPreferenciasAudio();
}

export function estaMudo(): boolean {
  return mudo;
}

export function obterVolumeMusica(): number {
  return volumeMusica;
}

export function obterVolumeEfeitos(): number {
  return volumeEfeitos;
}

export function definirVolumeMusica(valor: number): void {
  volumeMusica = Math.max(0, Math.min(1, valor));
  if (musicaAtualEl) {
    musicaAtualEl.volume = mudo ? 0 : volumeMusica;
    if (!mudo && volumeMusica > 0 && musicaAtualEl.paused) {
      void musicaAtualEl.play().catch(() => {});
    }
  }
  salvarPreferenciasAudio();
}

export function definirVolumeEfeitos(valor: number): void {
  volumeEfeitos = Math.max(0, Math.min(1, valor));
  salvarPreferenciasAudio();
}

export function tocarSomAtaque(): void {
  tocarTom(240, 110, 0.07, 'square', 0.04);
}

export function tocarSomCritico(): void {
  if (!tocarArquivoSfx('/assets/ninja/Audio/Sounds/Hit & Impact/Hit1.wav', 0.35)) {
    tocarTom(520, 180, 0.12, 'sawtooth', 0.07);
  }
}

export function tocarSomLoot(): void {
  if (!tocarArquivoSfx('/assets/ninja/Audio/Jingles/Success1.wav', 0.5)) {
    tocarTom(660, 990, 0.14, 'sine', 0.06);
  }
}

export function tocarSomNivel(): void {
  if (!tocarArquivoSfx('/assets/ninja/Audio/Jingles/LevelUp1.wav', 0.55)) {
    tocarTom(440, 880, 0.22, 'triangle', 0.08);
  }
}

export function tocarSomCarta(): void {
  if (!tocarArquivoSfx('/assets/ninja/Audio/Jingles/Success3.wav', 0.65)) {
    tocarTom(523, 1046, 0.28, 'sine', 0.09);
  }
}

export function tocarSomUiAbrir(): void {
  tocarTom(420, 620, 0.06, 'sine', 0.04);
}

export function tocarSomUiFechar(): void {
  tocarTom(480, 300, 0.06, 'sine', 0.035);
}

export function tocarSomUiComprar(): void {
  if (!tocarArquivoSfx('/assets/ninja/Audio/Sounds/Menu/Accept.wav', 0.3)) {
    tocarTom(580, 860, 0.09, 'triangle', 0.05);
  }
}

export function tocarSomUiErro(): void {
  tocarTom(210, 140, 0.1, 'sawtooth', 0.045);
}

export function tocarSomRefinoSucesso(): void {
  tocarTom(520, 980, 0.14, 'triangle', 0.07);
  window.setTimeout(() => tocarTom(780, 1240, 0.16, 'sine', 0.06), 70);
}

export function tocarSomRefinoFalha(): void {
  tocarTom(240, 110, 0.22, 'sawtooth', 0.06);
}
