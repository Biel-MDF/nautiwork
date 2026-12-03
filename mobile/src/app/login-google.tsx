import { Redirect } from "expo-router";

/** Volta do "Entrar com o Google" no Android: o login já foi tratado; só segue para o início. */
export default function LoginGoogle() {
  return <Redirect href="/" />;
}
