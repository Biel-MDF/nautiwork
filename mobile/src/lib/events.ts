// Avisos entre telas: quando a pessoa salva uma vaga ou se candidata na tela da vaga, a lista
// atualiza só aquele cartão, sem recarregar tudo (e sem perder a posição da rolagem).
export type JobChange = { id: string; saved?: boolean; applied?: boolean };
const subs = new Set<(c: JobChange) => void>();
export const onJobChange = (fn: (c: JobChange) => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const emitJobChange = (c: JobChange) => subs.forEach((fn) => fn(c));
