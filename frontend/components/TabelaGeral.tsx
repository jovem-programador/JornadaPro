import { Fragment } from 'react';
import type { JornadaGeral } from '@/types/ponto';
import { fmtDate, fmtTime } from '@/lib/api';

interface Props {
  rows: JornadaGeral[];
}

export default function TabelaGeral({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 py-16 text-center text-slate-500">
        Nenhum registro no ciclo.
      </div>
    );
  }

  // Agrupa por colaborador para exibir separadores
  const grupos = rows.reduce<Record<string, JornadaGeral[]>>((acc, r) => {
    const key = r.colaborador_nome;
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-800/70 text-left text-xs uppercase tracking-wider text-slate-400">
            <Th>Data</Th>
            <Th>Dia</Th>
            <Th center>Presença</Th>
            <Th>Tipo</Th>
            <Th>Início</Th>
            <Th>Intervalo</Th>
            <Th>Saída</Th>
            <Th right>Trabalhado</Th>
            <Th right>Saldo</Th>
            <Th right>HE 50%</Th>
            <Th right>HE 100%</Th>
            <Th>Obs.</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {Object.entries(grupos).map(([nome, registros]) => (
            <Fragment key={nome}>
              {/* Cabeçalho do colaborador */}
              <tr className="bg-slate-800/80">
                <td
                  colSpan={12}
                  className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-sky-400"
                >
                  {nome}
                  {registros[0].colaborador_cargo && (
                    <span className="ml-2 font-normal text-slate-400 normal-case tracking-normal">
                      — {registros[0].colaborador_cargo}
                    </span>
                  )}
                </td>
              </tr>

              {registros.map((r, i) => {
                const saldoPos = r.saldo_min !== null && r.saldo_min > 0;
                const saldoNeg = r.saldo_min !== null && r.saldo_min < 0;

                return (
                  <tr key={`${nome}-${i}`} className="hover:bg-slate-800/30 transition-colors">
                    <Td>{fmtDate(r.data)}</Td>
                    <Td muted>{r.dia_semana}</Td>

                    {/* Presença */}
                    <td className="px-4 py-2.5 text-center">
                      {r.presenca ? (
                        <span className="inline-block w-5 h-5 rounded bg-emerald-800/70 text-emerald-300 text-xs font-bold leading-5">
                          X
                        </span>
                      ) : null}
                    </td>

                    {/* Tipo dia */}
                    <td className="px-4 py-2.5">
                      <TipoBadge tipo={r.tipo_dia} feriado={r.feriado} />
                    </td>

                    <Td>{fmtTime(r.hora_inicio)}</Td>
                    <Td muted>{r.presenca ? (r.intervalo ?? '–') : ''}</Td>
                    <Td>{fmtTime(r.hora_saida)}</Td>
                    <Td right>{r.trabalhado_hhmm ?? '–'}</Td>

                    {/* Saldo */}
                    <td className={`px-4 py-2.5 text-right font-mono text-xs ${saldoPos ? 'text-emerald-400' : saldoNeg ? 'text-rose-400' : 'text-slate-400'}`}>
                      {r.saldo_hhmm ?? '–'}
                    </td>

                    <Td right>
                      {r.he_50_hhmm ? (
                        <span className="text-amber-400 font-medium">{r.he_50_hhmm}</span>
                      ) : '–'}
                    </Td>
                    <Td right>
                      {r.he_100_hhmm ? (
                        <span className="text-rose-400 font-medium">{r.he_100_hhmm}</span>
                      ) : '–'}
                    </Td>
                    <Td muted>{r.observacao ?? ''}</Td>
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────────

function Th({ children, right, center }: { children: React.ReactNode; right?: boolean; center?: boolean }) {
  return (
    <th className={`px-4 py-3 whitespace-nowrap ${right ? 'text-right' : center ? 'text-center' : ''}`}>
      {children}
    </th>
  );
}

function Td({ children, muted, right }: { children: React.ReactNode; muted?: boolean; right?: boolean }) {
  return (
    <td className={`px-4 py-2.5 whitespace-nowrap ${muted ? 'text-slate-400' : 'text-slate-200'} ${right ? 'text-right font-mono text-xs' : ''}`}>
      {children}
    </td>
  );
}

const tipoCfg: Record<string, string> = {
  TRAB:    'bg-slate-700/50 text-slate-300',
  DUNT:    'bg-yellow-900/40 text-yellow-300',
  FOLG:    'bg-slate-700/30 text-slate-400',
  FERIADO: 'bg-red-900/40 text-red-300',
};

function TipoBadge({ tipo, feriado }: { tipo: string; feriado: boolean }) {
  const label = feriado ? 'FERIADO' : tipo;
  const cls = feriado ? tipoCfg.FERIADO : (tipoCfg[tipo] ?? 'bg-slate-700/50 text-slate-300');
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}
