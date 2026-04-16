import axios from 'axios';
import type { Ciclo, DashboardResponse, TokenResponse, UploadResponse } from '@/types/ponto';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({ baseURL: BASE_URL });

// Injeta token JWT em toda requisição autenticada
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redireciona para /login em caso de 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Converte minutos em "XhYYmin" legível */
export function minToLabel(min: number): string {
  if (min === 0) return '0h';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/** Formata "HH:MM:SS" ou "HH:MM" para "HH:MM" */
export function fmtTime(t: string | null): string {
  if (!t) return '–';
  return t.substring(0, 5);
}

/** Formata "YYYY-MM-DD" para "DD/MM/YYYY" */
export function fmtDate(d: string): string {
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

// ── Auth ────────────────────────────────────────────────────────────────────────

export async function login(email: string, password: string): Promise<TokenResponse> {
  const form = new URLSearchParams();
  form.append('username', email);
  form.append('password', password);
  const res = await api.post<TokenResponse>('/api/v1/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return res.data;
}

// ── Upload ──────────────────────────────────────────────────────────────────────

export async function uploadPDFs(
  files: File[],
  onProgress?: (pct: number) => void,
): Promise<UploadResponse> {
  const form = new FormData();
  files.forEach((f) => form.append('arquivos', f));
  const res = await api.post<UploadResponse>('/api/v1/upload/pdf', form, {
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) onProgress(Math.round((evt.loaded * 100) / evt.total));
    },
  });
  return res.data;
}

// ── Fechamento ──────────────────────────────────────────────────────────────────

export async function getCiclos(): Promise<Ciclo[]> {
  const res = await api.get<Ciclo[]>('/api/v1/fechamento/ciclos');
  return res.data;
}

export async function getDashboard(
  cicloInicio: string,
  cicloFim: string,
): Promise<DashboardResponse> {
  const res = await api.get<DashboardResponse>('/api/v1/fechamento/dashboard', {
    params: { ciclo_inicio: cicloInicio, ciclo_fim: cicloFim },
  });
  return res.data;
}
