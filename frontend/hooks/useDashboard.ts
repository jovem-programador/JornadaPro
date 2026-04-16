"use client";
import { useQuery } from "@tanstack/react-query";
import { getDashboard, getCiclos } from "@/lib/api";

export function useCiclos() {
  return useQuery({
    queryKey: ["ciclos"],
    queryFn: getCiclos,
    staleTime: 30_000,
  });
}

export function useDashboard(cicloInicio?: string, cicloFim?: string) {
  return useQuery({
    queryKey: ["dashboard", cicloInicio, cicloFim],
    queryFn: () => getDashboard(cicloInicio!, cicloFim!),
    enabled: !!cicloInicio && !!cicloFim,
    staleTime: 60_000,
  });
}