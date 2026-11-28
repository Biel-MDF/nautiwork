import * as WebBrowser from "expo-web-browser";
import { SITE_URL } from "./config";
import { c } from "@/theme";

/** Abre uma página do site dentro do app. "origem=app" avisa o site para não oferecer a instalação do app. */
export function openSite(path: string) {
  const url = new URL(path, SITE_URL);
  url.searchParams.set("origem", "app");
  return WebBrowser.openBrowserAsync(url.toString(), { controlsColor: c.tide, toolbarColor: c.surface }).catch(() => undefined);
}
