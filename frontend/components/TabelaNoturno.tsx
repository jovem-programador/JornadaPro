import type { RegistroADN } from '@/types/ponto';
import { fmtDate, fmtTime, minToLabel } from '@/lib/api';

interface Props {
  rows: RegistroADN[];
}

export default function TabelaNoturno({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 py-16 text-center text-slate-500">
        Nenhum adicional noturno no ciclo.
      </div>
    );
  }

  const total = rows.reduce((acc, r) => acc + r.minutos, 0);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-800/70 text-left text-xs uppercase tracking-wider text-slate-400">
            <Th>Data</Th>
            <Th>Dia</Th>
            <Th>Colaborador</Th>
            <Th>Cargo</Th>
            <Th center>Marcação</Th>
            <Th>Início</Th>
            <Th>Saída</Th>
            <Th right>Hs. Noturnas</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-slate-800/40 transition-colors">
              <Td>{fmtDate(r.data)}</Td>
              <Td>{r.dia_semana}</Td>
              <Td bold>{r.colaborador_nome}</Td>
              <Td muted>{r.colaborador_cargo ?? '–'}</Td>
              <td className="px-4 py-2.5 text-center">
                <span className="inline-block w-6 h-6 rounded bg-indigo-800 text-indigo-200 text-xs font-bold leading-6">
                  X
                </span>
              </td>
              <Td>{fmtTime(r.hora_inicio)}</Td>
              <Td>{fmtTime(r.hora_saida)}</Td>
              <Td right>
                <span className="font-semibold text-indigo-400">{r.hora_noturna}</span>
                <span className="text-slate-500 text-xs ml-1">({minToLabel(r.minutos)})</span>
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-800/50 font-semibold">
            <td colSpan={7} className="px-4 py-2.5 text-slate-300 text-sm">
              Total Adicional Noturno
            </td>
            <td className="px-4 py-2.5 text-right text-indigo-400">{minToLabel(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Th({ children, right, center }: { children: React.ReactNode; right?: boolean; center?: boolean }) {
  return (
    <th className={`px-4 py-3 ${right ? 'text-right' : center ? 'text-center' : ''}`}>{children}</th>
  );
}

function Td({ children, bold, muted, right }: { children: React.ReactNode; bold?: boolean; muted?: boolean; right?: boolean }) {
  return (
    <td className={`px-4 py-2.5 ${bold ? 'font-medium text-white' : ''} ${muted ? 'text-slate-400' : 'text-slate-200'} ${right ? 'text-right' : ''}`}>
      {children}
    </td>
  );
}
