// Token do login: no celular, no cofre do sistema (Keychain no iPhone, Keystore no Android).
// Na versão web (só para testes), no localStorage.
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEY = "nautiwork.token";

export async function loadToken() {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}
export async function saveToken(token: string) {
  if (Platform.OS === "web") return globalThis.localStorage?.setItem(KEY, token);
  return SecureStore.setItemAsync(KEY, token);
}
export async function clearToken() {
  if (Platform.OS === "web") return globalThis.localStorage?.removeItem(KEY);
  return SecureStore.deleteItemAsync(KEY);
}
