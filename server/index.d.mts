import type http from 'node:http';
import type { WebSocketServer } from 'ws';

export const MAX_MSG_BYTES: number;
export const RATE_LIMIT_MSGS_POR_SEG: number;

export function criarServidorAurora(opcoes?: {
  adminSupabase?: unknown;
  exigirAuth?: boolean;
  verificarToken?: (token: string) => Promise<{ userId: string } | null>;
  verificarDonoPersonagem?: (charId: string, userId: string) => Promise<boolean>;
  registrarSessaoAtiva?: (
    charId: string,
    userId: string,
    tokenSessao: string
  ) => Promise<void>;
}): {
  server: http.Server;
  wss: WebSocketServer;
  salas: Map<string, unknown>;
  conexoesPorPersonagem: Map<string, unknown>;
};
