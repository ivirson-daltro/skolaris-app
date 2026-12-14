/** Usuário da escola, como devolvido por GET /auth/users. */
export interface SchoolUserDto {
  id: string;
  name: string;
  email: string;
  /** Todos os papéis na escola (admin, finance, teacher, guardian). */
  roles: string[];
  /** Ativo nesta escola (vale para todos os papéis). */
  active: boolean;
  /**
   * Só professor e/ou responsável: o acesso é gerenciado nos cadastros
   * deles; aqui só dá para acrescentar perfis.
   */
  managedElsewhere: boolean;
  createdAt: string;
}

export interface RoleOption {
  value: string;
  label: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  /** Perfis desta tela: admin e/ou finance. */
  roles: string[];
  /** Sem senha, a pessoa recebe um convite por email. */
  password?: string;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  /** Substitui os perfis desta tela (admin, finance). Professor e responsável não mudam. */
  roles?: string[];
  active?: boolean;
}

export interface RemoveUserResult {
  message: string;
  /** Papéis que continuam (professor, responsável), se houver. */
  remainingRoles: string[];
}
