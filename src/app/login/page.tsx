import { LoginForm } from "@/components/forms";
import { AuthAlternative, AuthShell } from "@/components/AuthShell";
import { GoogleButton } from "@/components/GoogleButton";

export const metadata = { title: "Entrar — Nautiwork" };

const avisos: Record<string, string> = {
  senha: "Senha alterada. Entre com a nova senha.",
  redefinida: "Senha redefinida. Entre com a nova senha.",
};
const erros: Record<string, string> = {
  "google-email": "O Google não confirmou esse e-mail. Use outra conta do Google ou entre com e-mail e senha.",
  desativada: "Esta conta está desativada. Fale com o suporte.",
};

export default async function Login(props: { searchParams: Promise<{ aviso?: string; erro?: string; error?: string }> }) {
  const { aviso, erro, error } = await props.searchParams;
  const msg = aviso ? avisos[aviso] : undefined;
  // erro=... vem das nossas regras; error=... vem do Auth.js (login com o Google cancelado ou falho)
  const fail = erro ? erros[erro] : error ? "Não foi possível entrar com o Google. Tente de novo." : undefined;
  return (
    <AuthShell title="Entre no Nautiwork" subtitle="Candidatos, empresas e equipe usam o mesmo acesso.">
      {msg && <p role="status" className="-mt-1 mb-4 rounded-control border border-reef/30 bg-reef/10 p-3 text-sm text-reef">{msg}</p>}
      {fail && <p role="alert" className="-mt-1 mb-4 rounded-control border border-coral/40 bg-coral/10 p-3 text-sm text-coral">{fail}</p>}
      <GoogleButton />
      <LoginForm />
      <AuthAlternative href="/register" label="Criar conta grátis" hint="Para quem procura vaga e para empresas que querem publicar." />
    </AuthShell>
  );
}
