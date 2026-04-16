import type { RegistroHE } from '@/types/ponto';
import { fmtDate, fmtTime, minToLabel } from '@/lib/api';

interface Props {
  rows: RegistroHE[];
}

export default function TabelaHE50({ rows }: Props) {
  if (rows.length === 0) {
    return <EmptyState msg="Nenhuma hora extra 50% no ciclo." />;
  }

  const total = rows.reduce((acc, r) => acc + r.minutos, 0);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-800/70 text-left text-xs uppercase tracking-wider text-slate-400">
            <Th>Colaborador</Th>
            <Th>Cargo</Th>
            <Th>Data</Th>
            <Th>Dia</Th>
            <Th>Turno</Th>
            <Th>Início</Th>
            <Th>Saída</Th>
            <Th right>HE 50%</Th>
            <Th>Obs.</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-slate-800/40 transition-colors">
              <Td bold>{r.colaborador_nome}</Td>
              <Td muted>{r.colaborador_cargo ?? '–'}</Td>
              <Td>{fmtDate(r.data)}</Td>
              <Td>{r.dia_semana}</Td>
              <Td>
                <TurnoBadge turno={r.turno} />
              </Td>
              <Td>{fmtTime(r.hora_inicio)}</Td>
              <Td>{fmtTime(r.hora_saida)}</Td>
              <Td right>
                <span className="font-semibold text-amber-400">{minToLabel(r.minutos)}</span>
              </Td>
              <Td muted>{r.observacao ?? '–'}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-800/50 font-semibold">
            <td colSpan={7} className="px-4 py-2.5 text-slate-300 text-sm">
              Total HE 50%
            </td>
            <td className="px-4 py-2.5 text-right text-amber-400">{minToLabel(total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────────

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th className={`px-4 py-3 ${right ? 'text-right' : ''}`}>{children}</th>
  );
}

function Td({
  children, bold, muted, right,
}: {
  children: React.ReactNode;
  bold?: boolean;
  muted?: boolean;
  right?: boolean;
}) {
  return (
    <td
      className={`px-4 py-2.5 ${bold ? 'font-medium text-white' : ''} ${muted ? 'text-slate-400' : 'text-slate-200'} ${right ? 'text-right' : ''}`}
    >
      {children}
    </td>
  );
}

function TurnoBadge({ turno }: { turno: string }) {
  const isNoturno = turno === 'noturno';
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
        isNoturno ? 'bg-indigo-900/60 text-indigo-300' : 'bg-sky-900/60 text-sky-300'
      }`}
    >
      {isNoturno ? 'Noturno' : 'Diurno'}
    </span>
  );
}

function EmptyState({ msg }: { msg: string }) {
  return (
    <div className="rounded-xl border border-slate-800 py-16 text-center text-slate-500">
      {msg}
    </div>
  );
}
