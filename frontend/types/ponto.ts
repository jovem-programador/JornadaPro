// ── Enums ─────────────────────────────────────────────────────────────────────

export type Turno = 'diurno' | 'noturno';
export type TipoDia = 'TRAB' | 'DUNT' | 'FOLG' | 'FERIADO';

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardStats {
  total_colaboradores: number;
  total_he_50_minutos: number;
  total_he_100_minutos: number;
  total_adn_minutos: number;
  ciclo: string;
}

/** Linha da tabela "Jornada Geral" */
export interface JornadaGeral {
  colaborador_id: number;
  colaborador_nome: string;
  colaborador_cargo: string | null;
  data: string;           // "YYYY-MM-DD"
  dia_semana: string;     // "SEG" | "TER" ...
  turno: Turno;
  tipo_dia: TipoDia;
  presenca: boolean;
  hora_inicio: string | null;   // "HH:MM:SS"
  intervalo: string | null;     // "12:00–13:00" ou "22:00–23:00"
  hora_saida: string | null;
  trabalhado_hhmm: string | null;
  saldo_hhmm: string | null;
  saldo_min: number | null;
  hora_noturna: string | null;
  feriado: boolean;
  observacao: string | null;
  he_50_hhmm: string | null;
  he_100_hhmm: string | null;
}

/** Linha das tabelas HE 50% / HE 100% */
export interface RegistroHE {
  colaborador_nome: string;
  colaborador_cargo: string | null;
  data: string;
  dia_semana: string;
  turno: Turno;
  hora_inicio: string | null;
  hora_saida: string | null;
  minutos: number;
  observacao: string | null;
}

/** Linha da tabela Adicional Noturno */
export interface RegistroADN {
  data: string;
  dia_semana: string;
  colaborador_nome: string;
  colaborador_cargo: string | null;
  hora_inicio: string | null;
  hora_saida: string | null;
  hora_noturna: string;
  minutos: number;
}

export interface DashboardResponse {
  stats: DashboardStats;
  jornada_geral: JornadaGeral[];
  he_50: RegistroHE[];
  he_100: RegistroHE[];
  adicional_noturno: RegistroADN[];
}

// ── Ciclos ────────────────────────────────────────────────────────────────────

export interface Ciclo {
  ciclo_inicio: string;   // "YYYY-MM-DD"
  ciclo_fim: string;
  mes_referencia: string; // "Abril - 2026"
  label: string;          // "11/03/2026 → 10/04/2026"
}

// ── Upload ────────────────────────────────────────────────────────────────────

export interface UploadResponse {
  message: string;
  espelhos_criados: number;
  colaboradores: string[];
  erros: string[];
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface TokenResponse {
  access_token: string;
  token_type: string;
}
