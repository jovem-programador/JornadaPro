'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { getCiclos, getDashboard, minToLabel } from '@/lib/api';
import type { Ciclo, DashboardResponse } from '@/types/ponto';

export default function RelatoriosPage() {
  const router = useRouter();
  const [cicloSelecionado, setCicloSelecionado] = useState<Ciclo | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) router.push('/login');
  }, [router]);

  function logout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  const { data: ciclos, isLoading: loadingCiclos } = useQuery({
    queryKey: ['ciclos'],
    queryFn: getCiclos,
  });

  useEffect(() => {
    if (ciclos && ciclos.length > 0 && !cicloSelecionado) {
      setCicloSelecionado(ciclos[0]);
    }
  }, [ciclos, cicloSelecionado]);

  const { data: dashboard, isLoading: loadingDash } = useQuery({
    queryKey: ['dashboard', cicloSelecionado?.ciclo_inicio, cicloSelecionado?.ciclo_fim],
    queryFn: () => getDashboard(cicloSelecionado!.ciclo_inicio, cicloSelecionado!.ciclo_fim),
    enabled: !!cicloSelecionado,
  });

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-none">Gestão de Horas</p>
              <p className="text-xs text-slate-400 leading-none mt-0.5">Topografia Salobo – PROJETA CS</p>
            </div>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white transition-colors">Dashboard</Link>
            <Link href="/upload" className="text-sm text-slate-400 hover:text-white transition-colors">Upload</Link>
            <Link href="/relatorios" className="text-sm text-white font-medium">Relatórios</Link>
            <button onClick={logout} className="text-sm text-slate-400 hover:text-red-400 transition-colors">Sair</button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Relatório de Fechamento</h1>
            <p className="text-slate-400 text-sm mt-0.5">Resumo consolidado por ciclo</p>
          </div>
          <div className="flex items-center gap-3">
            {loadingCiclos ? (
              <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-800" />
            ) : (
              <select
                value={cicloSelecionado ? `${cicloSelecionado.ciclo_inicio}|${cicloSelecionado.ciclo_fim}` : ''}
                onChange={(e) => {
                  const [inicio, fim] = e.target.value.split('|');
                  const c = ciclos?.find((x) => x.ciclo_inicio === inicio && x.ciclo_fim === fim);
                  if (c) setCicloSelecionado(c);
                }}
                className="rounded-lg bg-slate-800 border border-slate-700 px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                {!cicloSelecionado && <option value="">Selecione o ciclo…</option>}
                {ciclos?.map((c) => (
                  <option key={c.label} value={`${c.ciclo_inicio}|${c.ciclo_fim}`}>
                    {c.mes_referencia} — {c.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Resumo por colaborador */}
        {loadingDash && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-800" />
            ))}
          </div>
        )}

        {dashboard && <TabelaResumo dashboard={dashboard} />}

        {!cicloSelecionado && !loadingCiclos && (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <p className="text-lg font-medium">Nenhum ciclo disponível</p>
            <p className="text-sm mt-1">Faça upload dos espelhos de ponto primeiro.</p>
            <Link href="/upload" className="mt-6 rounded-lg bg-sky-600 hover:bg-sky-500 px-6 py-2.5 text-sm font-medium text-white transition-colors">
              Ir para Upload
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Tabela de resumo por colaborador ────────────────────────────────────────

function TabelaResumo({ dashboard }: { dashboard: DashboardResponse }) {
  // Agrega totais por colaborador a partir da jornada_geral
  const colaboradores = Object.values(
    dashboard.jornada_geral.reduce<Record<string, {
      nome: string; cargo: string | null;
      he50: number; he100: number; adn: number;
      diasTrab: number; diasFalta: number;
    }>>((acc, r) => {
      if (!acc[r.colaborador_nome]) {
        acc[r.colaborador_nome] = { nome: r.colaborador_nome, cargo: r.colaborador_cargo, he50: 0, he100: 0, adn: 0, diasTrab: 0, diasFalta: 0 };
      }
      const entry = acc[r.colaborador_nome];
      // Converte hhmm para minutos
      const toMin = (hhmm: string | null) => {
        if (!hhmm) return 0;
        const [h, m] = hhmm.split(':').map(Number);
        return h * 60 + (m || 0);
      };
      entry.he50 += toMin(r.he_50_hhmm);
      entry.he100 += toMin(r.he_100_hhmm);
      if (r.presenca && r.hora_inicio) entry.diasTrab++;
      else if (!r.presenca && r.tipo_dia === 'TRAB') entry.diasFalta++;
      return acc;
    }, {})
  );

  // ADN por colaborador
  dashboard.adicional_noturno.forEach((r) => {
    const entry = colaboradores.find((c) => c.nome === r.colaborador_nome);
    if (entry) entry.adn += r.minutos;
  });

  const totalHE50 = colaboradores.reduce((s, c) => s + c.he50, 0);
  const totalHE100 = colaboradores.reduce((s, c) => s + c.he100, 0);
  const totalADN = colaboradores.reduce((s, c) => s + c.adn, 0);

  return (
    <div className="space-y-4">
      {/* Cards totais */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-900/10 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total HE 50%</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{minToLabel(totalHE50)}</p>
        </div>
        <div className="rounded-xl border border-rose-500/30 bg-rose-900/10 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total HE 100%</p>
          <p className="text-2xl font-bold text-rose-400 mt-1">{minToLabel(totalHE100)}</p>
        </div>
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-900/10 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total Adicional Noturno</p>
          <p className="text-2xl font-bold text-indigo-400 mt-1">{minToLabel(totalADN)}</p>
        </div>
      </div>

      {/* Tabela por colaborador */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-800/70 text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Colaborador</th>
              <th className="px-4 py-3">Cargo</th>
              <th className="px-4 py-3 text-center">Dias Trab.</th>
              <th className="px-4 py-3 text-center">Faltas</th>
              <th className="px-4 py-3 text-right">HE 50%</th>
              <th className="px-4 py-3 text-right">HE 100%</th>
              <th className="px-4 py-3 text-right">Ad. Noturno</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {colaboradores.map((c) => (
              <tr key={c.nome} className="hover:bg-slate-800/30 transition-colors">
                <td className="px-4 py-3 font-medium text-white">{c.nome}</td>
                <td className="px-4 py-3 text-slate-400">{c.cargo ?? '–'}</td>
                <td className="px-4 py-3 text-center text-slate-200">{c.diasTrab}</td>
                <td className="px-4 py-3 text-center">
                  <span className={c.diasFalta > 0 ? 'text-rose-400 font-medium' : 'text-slate-400'}>
                    {c.diasFalta}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={c.he50 > 0 ? 'text-amber-400 font-semibold' : 'text-slate-500'}>
                    {c.he50 > 0 ? minToLabel(c.he50) : '–'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={c.he100 > 0 ? 'text-rose-400 font-semibold' : 'text-slate-500'}>
                    {c.he100 > 0 ? minToLabel(c.he100) : '–'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={c.adn > 0 ? 'text-indigo-400 font-semibold' : 'text-slate-500'}>
                    {c.adn > 0 ? minToLabel(c.adn) : '–'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-800/50 font-semibold text-sm">
              <td colSpan={4} className="px-4 py-3 text-slate-300">Totais</td>
              <td className="px-4 py-3 text-right text-amber-400">{minToLabel(totalHE50)}</td>
              <td className="px-4 py-3 text-right text-rose-400">{minToLabel(totalHE100)}</td>
              <td className="px-4 py-3 text-right text-indigo-400">{minToLabel(totalADN)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
