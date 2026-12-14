/** Usuário logado, como devolvido por GET /auth/me. */
export interface UserData {
  id: string;
  name: string;
  email: string;
  /**
   * Papéis na escola em uso (admin, teacher, finance, guardian), ou só
   * super_admin. Uma pessoa pode ter vários; vazio = sem papel.
   */
  roles: string[];
  schoolId: string | null;
  schoolName: string | null;
  /** Mesmo valor de schoolId. */
  tenantId: string | null;
}
