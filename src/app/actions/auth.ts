"use server";
import { signIn, signOut } from "@/lib/auth";

/** Sair da conta (usado pelo menu da conta, que agora é montado no navegador). */
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

/** Entrar com o Google (o botão só aparece quando o login do Google está configurado). */
export async function googleSignInAction() {
  await signIn("google", { redirectTo: "/" });
}
