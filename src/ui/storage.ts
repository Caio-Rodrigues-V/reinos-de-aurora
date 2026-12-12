import {
  criarSavePadrao,
  migrarSave,
  type SaveJogo,
} from '../game/save';

const STORAGE_KEY = 'reinos_de_aurora_save';

export function existeSaveLocal(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function carregarSaveLocal(): SaveJogo {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return criarSavePadrao();
    const parsed = JSON.parse(raw) as unknown;
    return migrarSave(parsed) ?? criarSavePadrao();
  } catch {
    return criarSavePadrao();
  }
}

export function salvarJogoLocal(save: SaveJogo): void {
  try {
    save.salvoEmMs = Date.now();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignora falhas de cota do navegador
  }
}

export function apagarSaveLocal(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignora erros de acesso ao localStorage
  }
}
