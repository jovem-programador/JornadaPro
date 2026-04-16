"use client";
import { useState, useMemo } from "react";
import type { RegistroJornada } from "@/types/ponto";
import { TableWrap, Th, Td, WorkerChip, EmptyState } from "@/components/ui/TableWrap";
import { formatDate, cn } from "@/lib/utils";

interface Props {
  registros: RegistroJornada[];
  colaboradorFiltro?: number;
}

export function TabelaGeral({ registros, colaboradorFiltro }: Props) {
  const dados = useMemo(
    () =>
      colaboradorFiltro
        ? registros.filter((r) => r.colaborador_id === colaboradorFiltro)
        : registros,
    [registros, colaboradorFiltro]
  );

  return (
    <TableWrap
      title="Jornada Realizada"
      count={`${dados.length} registros`}
    >
      {dados.length === 0 ? (
        <EmptyState message="Nenhum registro no ciclo" />
      ) : (
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr>
              <Th>Data</Th>
              <Th>Dia</Th>
              <Th>Colaborador</Th>
              <Th>Turno</Th>
              <Th>Presença</Th>
              <Th>Início</Th>
              <Th>Intervalo</Th>
              <Th>Saída</Th>
              <Th>Trabalhado</Th>
              <Th>Saldo</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {dados.map((r, i) => {
              const isSat = r.dia_semana === "SAB";
              const isSun = r.dia_semana === "DOM";
              const saldoPos = (r.saldo_min ?? 0) > 0;
              const saldoNeg = (r.saldo_min ?? 0) < 0;

              return (
                <tr
                  key={i}
                  className="hover:bg-[rgba(232,98,10,0.03)] transition-colors"
                >
                  <Td>
                    <span className="font-mono">{formatDate(r.data)}</span>
                  </Td>
                  <Td>
                    <span
                      className={cn(
                        "font-mono text-[10px] font-bold",
                        isSun && "text-feriado",
                        isSat && "text-accent",
                        !isSun && !isSat && "text-ink-muted"
                      )}
                    >
                      {r.dia_semana}
                    </span>
                  </Td>
                  <Td>
                    <WorkerChip nome={r.colaborador_nome} cargo={r.colaborador_cargo} />
                  </Td>
                  <Td>
                    <span className={r.turno === "noturno" ? "tag-not" : "tag-50"}>
                      {r.turno === "noturno" ? "NOTURNO" : "DIURNO"}
                    </span>
                  </Td>
                  <Td>
                    {r.presenca ? (
                      <span className="presence-x">✕</span>
                    ) : (
                      <span className="text-ink-faint">—</span>
                    )}
                  </Td>
                  <Td>
                    <span className="font-mono">{r.hora_inicio ?? "—"}</span>
                  </Td>
                  <Td>
                    <span className="font-mono text-ink-muted">{r.intervalo ?? "—"}</span>
                  </Td>
                  <Td>
                    <span className="font-mono">{r.hora_saida ?? "—"}</span>
                  </Td>
                  <Td>
                    {r.trabalhado_hhmm ? (
                      <span className="font-mono text-success">{r.trabalhado_hhmm}</span>
                    ) : (
                      <span className="font-mono text-ink-muted">—</span>
                    )}
                  </Td>
                  <Td>
                    {r.saldo_hhmm ? (
                      <span
                        className={cn(
                          "font-mono font-medium",
                          saldoPos && "text-accent",
                          saldoNeg && "text-ink-muted",
                          !saldoPos && !saldoNeg && "text-success"
                        )}
                      >
                        {saldoPos ? "+" : ""}
                        {r.saldo_hhmm}
                      </span>
                    ) : (
                      <span className="font-mono text-ink-muted">—</span>
                    )}
                  </Td>
                  <Td>
                    <div className="flex gap-1 flex-wrap">
                      {r.feriado && <span className="tag-fer">FERIADO</span>}
                      {r.observacao === "Atestado Médico" && (
                        <span className="tag-wrn">ATESTADO</span>
                      )}
                      {r.observacao?.includes("FOLGA") && (
                        <span className="tag-neu">FOLGA COMP.</span>
                      )}
                      {isSat && r.presenca && !r.feriado && (
                        <span className="tag-50">SÁBADO</span>
                      )}
                      {r.hora_noturna && (
                        <span className="tag-not">{r.hora_noturna} HN</span>
                      )}
                      {r.he_50_hhmm && (
                        <span className="tag-50">HE {r.he_50_hhmm}</span>
                      )}
                      {r.he_100_hhmm && (
                        <span className="tag-100">HE {r.he_100_hhmm}</span>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </TableWrap>
  );
}