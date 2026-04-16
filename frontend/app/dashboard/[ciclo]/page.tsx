import { redirect } from 'next/navigation';

// Esta rota redireciona para o dashboard principal.
// A lógica de ciclo é gerenciada diretamente em /dashboard via query param.
export default function CicloPage() {
  redirect('/dashboard');
}
