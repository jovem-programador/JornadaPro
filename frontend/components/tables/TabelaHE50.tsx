"use client";
import type { RegistroHE } from "@/types/ponto";
import { TableWrap, Th, Td, WorkerChip, EmptyState } from "@/components/ui/TableWrap";
import { minutesToHHMM, formatDate } from "@/lib/utils";

interface Props {
  registros: RegistroHE[];
}

export function TabelaHE50({ registros }: Props) {
  const totalMin = registros.reduce((s, r) => s + r.minutos, 0);

  return (
    <TableWrap
      title="Horas Extras 50%"
      badge={<span className="tag-50">HE 50%</span>}
      count={`${registros.length} ocorrência(s) · Total: ${minutesToHHMM(totalMin)}`}
    >
      {registros.length === 0 ? (
        <EmptyState message="Nenhuma HE 50% neste ciclo" />
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <Th>Colaborador</Th>
              <Th>Data</Th>
              <Th>Dia</Th>
              <Th>Turno</Th>
              <Th>Início</Th>
              <Th>Saída</Th>
              <Th>HE 50%</Th>
              <Th>Observação</Th>
            </tr>
          </thead>
          <tbody>
            {registros.map((r, i) => (
              <tr key={i} className="hover:bg-[rgba(232,98,10,0.03)] transition-colors">
                <Td>
                  <WorkerChip nome={r.colaborador_nome} cargo={r.colaborador_cargo} />
                </Td>
                <Td><span className="font-mono">{formatDate(r.data)}</span></Td>
                <Td>
                  <span className="font-mono text-[10px] font-bold text-accent">
                    {r.dia_semana}
                  </span>
                </Td>
                <Td>
                  <span className={r.turno === "noturno" ? "tag-not" : "tag-50"}>
                    {r.turno}
                  </span>
                </Td>
                <Td><span className="font-mono">{r.hora_inicio ?? "—"}</span></Td>
                <Td><span className="font-mono">{r.hora_saida ?? "—"}</span></Td>
                <Td>
                  <span className="font-mono font-medium text-accent">
                    +{minutesToHHMM(r.minutos)}
                  </span>
                </Td>
                <Td>
                  <span className="text-ink-muted text-[11px]">{r.observacao ?? "Acima de 08:48"}</span>
                </Td>
              </tr>
            ))}

            {/* Linha de total */}
            <tr className="bg-[rgba(255,255,255,0.03)] border-t border-border-strong">
              <Td className="text-right font-mono text-[11px] text-ink-muted" colSpan={6}>
                TOTAL HE 50%
              </Td>
              <Td>
                <span className="font-mono font-bold text-[14px] text-accent">
                  {minutesToHHMM(totalMin)}
                </span>
              </Td>
              <Td />
            </tr>
          </tbody>
        </table>
      )}
    </TableWrap>
  );
}