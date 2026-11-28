import Constants from "expo-constants";

/** Endereço do site (a mesma API). Troque em app.json → expo.extra.apiUrl. */
export const API_URL: string = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://nautiwork.vercel.app";
export const SITE_URL = API_URL;
