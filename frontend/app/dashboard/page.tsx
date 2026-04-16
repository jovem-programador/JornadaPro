'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { getCiclos, getDashboard, minToLabel } from '@/lib/api';
import type { Ciclo } from '@/types/ponto';
import StatCard from '@/components/StatCard';
import TabelaGeral from '@/components/TabelaGeral';
import TabelaHE50 from '@/components/TabelaHE50';
import TabelaHE100 from '@/components/TabelaHE100';
import TabelaNoturno from '@/components/TabelaNoturno';

type Tab = 'geral' | 'he50' | 'he100' | 'noturno';

export default function DashboardPage() {
  const router = useRouter();
  const [cicloSelecionado, setCicloSelecionado] = useState<Ciclo | null>(null);
  const [tab, setTab] = useState<Tab>('geral');

  useEffect(() => {
    if (!localStorage.getItem('token')) router.push('/login');
  }, [router]);

  function logout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  // Busca lista de ciclos disponíveis
  const { data: ciclos, isLoading: loadingCiclos } = useQuery({
    queryKey: ['ciclos'],
    queryFn: getCiclos,
  });

  // Quando os ciclos carregam, seleciona o mais recente automaticamente
  useEffect(() => {
    if (ciclos && ciclos.length > 0 && !cicloSelecionado) {
      setCicloSelecionado(ciclos[0]);
    }
  }, [ciclos, cicloSelecionado]);

  // Busca dados do dashboard para o ciclo selecionado
  const {
    data: dashboard,
    isLoading: loadingDash,
    error,
  } = useQuery({
    queryKey: ['dashboard', cicloSelecionado?.ciclo_inicio, cicloSelecionado?.ciclo_fim],
    queryFn: () => getDashboard(cicloSelecionado!.ciclo_inicio, cicloSelecionado!.ciclo_fim),
    enabled: !!cicloSelecionado,
  });

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'geral', label: 'Jornada Geral', count: dashboard?.jornada_geral.length },
    { id: 'he50', label: 'HE 50%', count: dashboard?.he_50.length },
    { id: 'he100', label: 'HE 100%', count: dashboard?.he_100.length },
    { id: 'noturno', label: 'Adicional Noturno', count: dashboard?.adicional_noturno.length },
  ];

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
            <Link href="/dashboard" className="text-sm text-white font-medium">Dashboard</Link>
            <Link href="/upload" className="text-sm text-slate-400 hover:text-white transition-colors">Upload</Link>
            <button onClick={logout} className="text-sm text-slate-400 hover:text-red-400 transition-colors">Sair</button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">

        {/* Seletor de ciclo */}
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard de Fechamento</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {cicloSelecionado ? `Ciclo: ${cicloSelecionado.label}` : 'Selecione um ciclo'}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {loadingCiclos ? (
              <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-800" />
            ) : (
              <select
                value={cicloSelecionado ? `${cicloSelecionado.ciclo_inicio}|${cicloSelecionado.ciclo_fim}` : ''}
                onChange={(e) => {
                  const [inicio, fim] = e.target.value.split('|');
                  const c = ciclos?.find((x) => x.ciclo_inicio === inicio && x.ciclo_fim === fim);
                  if (c) { setCicloSelecionado(c); setTab('geral'); }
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
            <Link
              href="/upload"
              className="flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              Upload
            </Link>
          </div>
        </div>

        {/* Cards de resumo */}
        {loadingDash ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-800" />
            ))}
          </div>
        ) : dashboard ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Colaboradores no Ciclo"
              value={String(dashboard.stats.total_colaboradores)}
              subtitle={dashboard.stats.ciclo}
              color="sky"
              icon={<PeopleIcon />}
            />
            <StatCard
              title="Total HE 50%"
              value={minToLabel(dashboard.stats.total_he_50_minutos)}
              subtitle={`${dashboard.he_50.length} registro(s)`}
              color="amber"
              icon={<ClockIcon />}
            />
            <StatCard
              title="Total HE 100%"
              value={minToLabel(dashboard.stats.total_he_100_minutos)}
              subtitle={`${dashboard.he_100.length} registro(s)`}
              color="rose"
              icon={<StarIcon />}
            />
          </div>
        ) : null}

        {/* Mensagem de erro */}
        {error && (
          <div className="rounded-xl border border-red-800 bg-red-900/20 px-4 py-3 text-sm text-red-300">
            {(error as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Nenhum dado encontrado para este ciclo.'}
          </div>
        )}

        {/* Tabs + Tabelas */}
        {dashboard && (
          <div>
            {/* Tab bar */}
            <div className="flex gap-1 border-b border-slate-800 mb-6">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2.5 text-sm font-medium transition-colors rounded-t-lg -mb-px ${
                    tab === t.id
                      ? 'text-sky-400 border-b-2 border-sky-500 bg-slate-900'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                  {t.count !== undefined && (
                    <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs ${tab === t.id ? 'bg-sky-900 text-sky-300' : 'bg-slate-800 text-slate-500'}`}>
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Conteúdo da tab */}
            {tab === 'geral' && <TabelaGeral rows={dashboard.jornada_geral} />}
            {tab === 'he50' && <TabelaHE50 rows={dashboard.he_50} />}
            {tab === 'he100' && <TabelaHE100 rows={dashboard.he_100} />}
            {tab === 'noturno' && <TabelaNoturno rows={dashboard.adicional_noturno} />}
          </div>
        )}

        {/* Estado vazio inicial */}
        {!cicloSelecionado && !loadingCiclos && (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <svg className="h-16 w-16 mb-4 opacity-30" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
            <p className="text-lg font-medium">Nenhum espelho processado</p>
            <p className="text-sm mt-1">Faça upload dos PDFs para começar.</p>
            <Link href="/upload" className="mt-6 rounded-lg bg-sky-600 hover:bg-sky-500 px-6 py-2.5 text-sm font-medium text-white transition-colors">
              Ir para Upload
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Ícones inline ─────────────────────────────────────────────────────────────

function PeopleIcon() {
  return (
    <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
    </svg>
  );
}
