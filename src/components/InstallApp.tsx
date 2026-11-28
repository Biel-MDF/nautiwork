"use client";
// App instalável: registra o service worker e oferece "Instalar app".
// Android/Chrome/Edge: usa o pedido nativo do navegador. iPhone/iPad (Safari): explica o caminho,
// porque o Safari não tem pedido automático.
import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let deferred: InstallEvent | null = null;
const subs = new Set<() => void>();
const ping = () => subs.forEach((f) => f());

/** Liga o service worker (só em produção), guarda o pedido de instalação e avisa quando há
 * versão nova: a atualização só entra quando a pessoa toca em "Atualizar", nunca no meio de um formulário. */
export function PwaRegister() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as InstallEvent; ping(); };
    const onInstalled = () => { deferred = null; ping(); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    let reg: ServiceWorkerRegistration | undefined;
    const onVisible = () => { if (document.visibilityState === "visible") reg?.update().catch(() => {}); };
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloading) { reloading = true; location.reload(); } });
      navigator.serviceWorker.register("/sw.js").then((r) => {
        reg = r;
        // só avisa se já havia uma versão controlando a página (na primeira instalação não há o que atualizar)
        const track = (w: ServiceWorker | null) => w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) setWaiting(w); });
        if (r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting);
        r.addEventListener("updatefound", () => track(r.installing));
      }).catch(() => { /* sem service worker o site funciona igual */ });
      document.addEventListener("visibilitychange", onVisible);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  if (!waiting) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-panel border border-mist bg-casco p-3 shadow-[0_16px_40px_rgb(0_0_0/var(--shade-a))] sm:bottom-6 motion-safe:animate-menu">
      <p className="flex-1 text-sm">Há uma versão nova do Nautiwork.</p>
      <button type="button" className="btn-ghost px-3" onClick={() => setWaiting(null)}>Depois</button>
      <button type="button" className="btn-primary px-3" onClick={() => waiting.postMessage("atualizar")}>Atualizar</button>
    </div>
  );
}

type Env = "installed" | "prompt" | "ios" | "other";
function env(): Env {
  if (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone) return "installed";
  if (deferred) return "prompt";
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  return "other";
}

export function useInstall() {
  const state = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, env, () => "other" as Env);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null; ping();
    return outcome === "accepted";
  };
  return { state, install };
}

/** Botão + instruções. variant "full" mostra os passos de cada sistema. */
export function InstallApp({ variant = "button" }: { variant?: "button" | "full" }) {
  const { state, install } = useInstall();
  const [help, setHelp] = useState(false);
  if (state === "installed") return variant === "full" ? <p className="card text-sm">O Nautiwork já está instalado neste aparelho. Abra pelo ícone na tela inicial.</p> : null;
  const steps = state === "ios"
    ? ["Toque no botão Compartilhar do Safari (o quadrado com a seta para cima).", "Escolha \"Adicionar à Tela de Início\".", "Toque em Adicionar. O ícone do Nautiwork aparece na tela."]
    : ["Abra o menu do navegador (os três pontos).", "Escolha \"Instalar app\" ou \"Adicionar à tela inicial\".", "Confirme. O ícone do Nautiwork aparece na tela."];
  return (
    <div className={variant === "full" ? "space-y-4" : ""}>
      <button type="button" className={variant === "full" ? "btn-primary" : "btn-ghost"}
        onClick={async () => { if (state === "prompt") await install(); else setHelp((h) => !h); }}
        aria-expanded={state === "prompt" ? undefined : help || variant === "full"}>
        Instalar o app
      </button>
      {(help || (variant === "full" && state !== "prompt")) && (
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-abyss/85">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      )}
    </div>
  );
}
