const MENSAGEM_PADRAO =
  'Não foi possível concluir a operação. Verifique sua conexão e tente novamente.'

const MENSAGENS_POR_CODIGO: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha inválidos.',
  'auth/invalid-login-credentials': 'E-mail ou senha inválidos.',
  'auth/user-not-found': 'E-mail ou senha inválidos.',
  'auth/wrong-password': 'E-mail ou senha inválidos.',
  'auth/email-already-in-use': 'Este e-mail já está em uso. Tente entrar com ele.',
  'auth/weak-password': 'A senha é muito fraca. Use ao menos 6 caracteres.',
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/missing-password': 'Informe sua senha.',
  'auth/too-many-requests':
    'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.',
  'auth/network-request-failed': 'Falha de conexão. Verifique sua internet e tente novamente.',
  'auth/user-disabled': 'Esta conta foi desativada. Fale com o responsável pelo sistema.',
}

/**
 * Traduz o erro do Firebase Auth para uma mensagem em pt-BR. Usa o `code` do
 * `FirebaseError`; qualquer erro desconhecido cai numa mensagem genérica, sem
 * vazar detalhes técnicos para o atendente.
 */
export function mensagemErroAuth(erro: unknown): string {
  const codigo = codigoDoErro(erro)
  if (!codigo) return MENSAGEM_PADRAO
  return MENSAGENS_POR_CODIGO[codigo] ?? MENSAGEM_PADRAO
}

export function codigoDoErro(erro: unknown): string | undefined {
  if (typeof erro !== 'object' || erro === null) return undefined
  const { code } = erro as { code?: unknown }
  return typeof code === 'string' ? code : undefined
}
