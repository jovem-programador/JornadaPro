"use client";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const { signIn, loading, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <h1 className="font-display font-extrabold text-2xl uppercase tracking-widest text-accent">
            Salobo<span className="text-ink-primary"> · Horas</span>
          </h1>
          <p className="font-mono text-[11px] text-ink-muted mt-1 tracking-wider uppercase">
            Topografia Salobo — PROJETA CS
          </p>
        </div>

        {/* Card */}
        <div className="card p-8">
          <h2 className="font-display font-semibold text-[15px] text-ink-primary mb-6">
            Acesso ao sistema
          </h2>

          {error && (
            <div className="mb-4 rounded-lg border border-[rgba(240,96,112,0.25)] bg-[rgba(200,30,50,0.1)] px-4 py-3 font-mono text-[12px] text-feriado">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-bg-base border border-border rounded-lg px-3 py-2.5 text-[13px] text-ink-primary font-mono outline-none focus:border-accent transition-colors placeholder:text-ink-faint"
                placeholder="usuario@projeta.com.br"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && signIn(email, password)}
                className="w-full bg-bg-base border border-border rounded-lg px-3 py-2.5 text-[13px] text-ink-primary font-mono outline-none focus:border-accent transition-colors placeholder:text-ink-faint"
                placeholder="••••••••"
              />
            </div>

            <button
              onClick={() => signIn(email, password)}
              disabled={loading || !email || !password}
              className="w-full bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-semibold text-[13px] tracking-wide rounded-lg py-2.5 transition-colors mt-2"
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}