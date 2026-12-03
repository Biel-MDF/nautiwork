// O que cada nível de administração pode fazer. Fonte única: o painel mostra esta lista e as
// rotas conferem as mesmas regras (admin-users.service, temas).
export const ADMIN_CAN = [
  "Ver o painel com os números da plataforma",
  "Ver a lista de usuários e de empresas",
  "Moderar vagas: reter ou liberar vagas denunciadas ou suspeitas",
  "Responder e encerrar pedidos de suporte",
  "Navegar no modo \"ver como\" (visitante, candidato ou empresa)",
] as const;

export const ADMIN_CANNOT = [
  "Desativar ou reativar contas de candidatos, empresas e administradores",
  "Usar as paletas de cores e o tema personalizado",
] as const;

export const EMPEROR_NOTE = "O Imperador pode tudo: o que os administradores podem e o que só ele pode. A conta dele não pode ser desativada por ninguém.";
