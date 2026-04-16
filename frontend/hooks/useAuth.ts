import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Converte minutos inteiros para string "HH:MM" */
export function minutesToHHMM(min: number): string {
  if (isNaN(min)) return "--:--";
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Retorna iniciais de até 2 palavras do nome */
export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Formata data ISO "YYYY-MM-DD" para "DD/MM/YYYY" */
export function formatDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Dia da semana em pt-BR abreviado */
export function diaSemana(iso: string): string {
  const dias = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];
  const d = new Date(iso + "T12:00:00");
  return dias[d.getDay()];
}

/** Exporta array de objetos para XLSX e dispara download */
export async function exportarXLSX(dados: object[], nomeArquivo: string) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(dados);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Dados");
  XLSX.writeFile(wb, `${nomeArquivo}.xlsx`);
}