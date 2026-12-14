export enum UserRoles {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  TEACHER = 'teacher',
  FINANCE = 'finance',
  GUARDIAN = 'guardian',
}

export enum UserRolesDescription {
  SUPER_ADMIN = 'Super administrador',
  ADMIN = 'Administração',
  TEACHER = 'Professor',
  FINANCE = 'Financeiro',
  GUARDIAN = 'Responsável',
}

/** Nome de cada papel, pelo valor que vem da API ('admin', 'teacher'…). */
export const ROLE_LABELS: Partial<Record<string, string>> = {
  [UserRoles.SUPER_ADMIN]: UserRolesDescription.SUPER_ADMIN,
  [UserRoles.ADMIN]: UserRolesDescription.ADMIN,
  [UserRoles.TEACHER]: UserRolesDescription.TEACHER,
  [UserRoles.FINANCE]: UserRolesDescription.FINANCE,
  [UserRoles.GUARDIAN]: UserRolesDescription.GUARDIAN,
};
