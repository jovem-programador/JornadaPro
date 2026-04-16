'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import UploadZone from '@/components/UploadZone';

export default function UploadPage() {
  const router = useRouter();

  useEffect(() => {
    if (!localStorage.getItem('token')) router.push('/login');
  }, [router]);

  function logout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-none">Gestão de Horas</p>
              <p className="text-xs text-slate-400 leading-none mt-0.5">Topografia Salobo</p>
            </div>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/upload" className="text-sm text-white font-medium">
              Upload
            </Link>
            <button
              onClick={logout}
              className="text-sm text-slate-400 hover:text-red-400 transition-colors"
            >
              Sair
            </button>
          </nav>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Upload de Espelhos de Ponto</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Envie os PDFs dos espelhos de ponto. O sistema extrai os dados automaticamente via IA
            e aplica todas as regras de fechamento.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <UploadZone onSuccess={() => {}} />
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <h2 className="text-sm font-semibold text-slate-300 mb-3">Regras aplicadas automaticamente</h2>
          <ul className="space-y-1.5 text-sm text-slate-400">
            <li>• Ciclo de fechamento: dia <strong className="text-slate-300">11 do mês anterior</strong> ao dia <strong className="text-slate-300">10 do mês atual</strong></li>
            <li>• Jornada base: <strong className="text-slate-300">08:48</strong> — Intervalo automático: Diurno 12h–13h / Noturno 22h–23h</li>
            <li>• HE 50%: dias úteis acima de 08:48 · Sábado diurno integral · Sábado noturno até 00:00</li>
            <li>• HE 100%: feriados integrais · Jornada sáb→dom após 00:00</li>
            <li>• Adicional Noturno: conforme coluna "Hora Noturna" do espelho</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
