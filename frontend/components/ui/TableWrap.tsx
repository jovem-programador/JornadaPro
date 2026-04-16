import { cn } from "@/lib/utils";

interface TableWrapProps {
  title: React.ReactNode;
  badge?: React.ReactNode;
  count?: string;
  children: React.ReactNode;
  className?: string;
}

export function TableWrap({ title, badge, count, children, className }: TableWrapProps) {
  return (
    <div className={cn("card overflow-hidden mb-8", className)}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-[13px] text-ink-primary">{title}</span>
          {badge}
        </div>
        {count && (
          <span className="font-mono text-[11px] text-ink-muted bg-[rgba(255,255,255,0.04)] rounded-full px-3 py-0.5">
            {count}
          </span>
        )}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="bg-[rgba(255,255,255,0.03)] text-ink-muted font-mono text-[10px] uppercase tracking-[0.08em] px-4 py-2.5 text-left border-b border-border whitespace-nowrap">
      {children}
    </th>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={cn("px-4 py-2.5 border-b border-[rgba(255,255,255,0.04)] text-ink-secondary text-[12px] align-middle", className)}>
      {children}
    </td>
  );
}

export function WorkerChip({ nome, cargo }: { nome: string; cargo?: string }) {
  const initials = nome.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded-full bg-accent-muted flex items-center justify-center font-display text-[10px] font-bold text-accent shrink-0">
        {initials}
      </div>
      <div>
        <p className="text-[13px] text-ink-primary font-sans leading-tight">{nome}</p>
        {cargo && <p className="font-mono text-[10px] text-ink-muted leading-tight">{cargo}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-12 text-center font-mono text-[12px] text-ink-faint">
      {message}
    </div>
  );
}