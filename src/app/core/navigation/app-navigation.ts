import { UserRoles } from '../../common/constants/user-roles.enum';

const { SUPER_ADMIN, ADMIN, TEACHER, FINANCE, GUARDIAN } = UserRoles;

/** Todos os papéis que pertencem a uma escola. */
export const SCHOOL_ROLES = [ADMIN, TEACHER, FINANCE, GUARDIAN];

/**
 * Quem acessa cada área. Fonte única para o menu e para as rotas
 * (data.roles), para os dois nunca divergirem. A API confere de novo.
 */
export const AREA_ROLES = {
  dashboard: SCHOOL_ROLES,
  students: [ADMIN, TEACHER],
  /** Cadastrar e editar alunos (os outros papéis só consultam). */
  studentsManage: [ADMIN],
  guardians: [ADMIN],
  /** Notas e frequência (o professor só nas turmas dele; a API confere). */
  reportCards: [ADMIN, TEACHER],
  /** Períodos de avaliação: administrador gerencia, professor consulta. */
  academicPeriods: [ADMIN, TEACHER],
  /** Painel do professor: turmas em que é regente ou leciona. */
  myClasses: [TEACHER],
  /** Painel do responsável: só consulta dos alunos vinculados. */
  myChildren: [GUARDIAN],
  /** Eventos: todos consultam (responsável: gerais e das turmas dos filhos). */
  events: SCHOOL_ROLES,
  eventsManage: [ADMIN],
  /** Comunicados: todos leem os recebidos; administrador e financeiro escrevem. */
  announcements: SCHOOL_ROLES,
  announcementsManage: [ADMIN, FINANCE],
  classes: [ADMIN],
  shifts: [ADMIN],
  teachers: [ADMIN],
  subjects: [ADMIN],
  finance: [ADMIN, FINANCE],
  tuition: [ADMIN, FINANCE],
  users: [ADMIN],
  audit: [ADMIN],
  settings: SCHOOL_ROLES,
  platform: [SUPER_ADMIN],
} satisfies Record<string, UserRoles[]>;

export interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles: UserRoles[];
}

/** Grupo do menu: abre e fecha, e só mostra os itens que o usuário pode abrir. */
export interface NavGroup {
  label: string;
  icon: string;
  children: NavItem[];
}

export type NavEntry = NavItem | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return 'children' in entry;
}

export const NAV_ITEMS: NavEntry[] = [
  // Escola
  { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', roles: AREA_ROLES.dashboard },
  { label: 'Minhas turmas', icon: 'co_present', route: '/my-classes', roles: AREA_ROLES.myClasses },
  { label: 'Meus filhos', icon: 'child_care', route: '/my-children', roles: AREA_ROLES.myChildren },
  {
    label: 'Comunicação',
    icon: 'forum',
    children: [
      { label: 'Eventos', icon: 'event', route: '/events', roles: AREA_ROLES.events },
      {
        label: 'Comunicados',
        icon: 'campaign',
        route: '/announcements',
        roles: AREA_ROLES.announcements,
      },
    ],
  },
  {
    label: 'Cadastros',
    icon: 'folder_shared',
    children: [
      { label: 'Alunos', icon: 'groups', route: '/students', roles: AREA_ROLES.students },
      {
        label: 'Responsáveis',
        icon: 'family_restroom',
        route: '/guardians',
        roles: AREA_ROLES.guardians,
      },
      { label: 'Professores', icon: 'school', route: '/teachers', roles: AREA_ROLES.teachers },
      { label: 'Turmas', icon: 'class', route: '/classes', roles: AREA_ROLES.classes },
      { label: 'Turnos', icon: 'schedule', route: '/shifts', roles: AREA_ROLES.shifts },
      { label: 'Disciplinas', icon: 'menu_book', route: '/subjects', roles: AREA_ROLES.subjects },
    ],
  },
  {
    label: 'Pedagógico',
    icon: 'auto_stories',
    children: [
      {
        label: 'Notas e frequência',
        icon: 'grading',
        route: '/report-cards',
        roles: AREA_ROLES.reportCards,
      },
      {
        label: 'Períodos de avaliação',
        icon: 'date_range',
        route: '/settings/academic-periods',
        roles: AREA_ROLES.academicPeriods,
      },
    ],
  },
  {
    label: 'Financeiro',
    icon: 'attach_money',
    children: [
      {
        label: 'Mensalidades',
        icon: 'receipt_long',
        route: '/tuition',
        roles: AREA_ROLES.tuition,
      },
      {
        label: 'Fluxo de caixa',
        icon: 'account_balance_wallet',
        route: '/finance',
        roles: AREA_ROLES.finance,
      },
      {
        label: 'Contas a pagar',
        icon: 'request_quote',
        route: '/finance/payables',
        roles: AREA_ROLES.finance,
      },
      {
        label: 'Professores',
        icon: 'badge',
        route: '/finance/teachers',
        roles: AREA_ROLES.finance,
      },
      {
        label: 'Relatório',
        icon: 'bar_chart',
        route: '/finance/report',
        roles: AREA_ROLES.finance,
      },
    ],
  },
  {
    label: 'Administração',
    icon: 'admin_panel_settings',
    children: [
      { label: 'Usuários', icon: 'manage_accounts', route: '/users', roles: AREA_ROLES.users },
      { label: 'Auditoria', icon: 'history', route: '/audit', roles: AREA_ROLES.audit },
      { label: 'Configurações', icon: 'settings', route: '/settings', roles: AREA_ROLES.settings },
    ],
  },
  // Plataforma (super administrador)
  {
    label: 'Plataforma',
    icon: 'hub',
    children: [
      { label: 'Escolas', icon: 'domain', route: '/admin/schools', roles: AREA_ROLES.platform },
      {
        label: 'Convites',
        icon: 'forward_to_inbox',
        route: '/admin/invitations',
        roles: AREA_ROLES.platform,
      },
    ],
  },
];

/** Página inicial conforme os papéis. Sem papel, a página de sem acesso. */
export function homeFor(roles: string[] | null | undefined): string {
  const current = (roles ?? []).map((r) => r.toLowerCase());
  if (current.includes(SUPER_ADMIN)) return '/admin/schools';
  if (current.some((r) => (SCHOOL_ROLES as string[]).includes(r))) return '/dashboard';
  return '/no-access';
}

/**
 * Menu que os papéis podem abrir. Com mais de um papel (ex.: professor e
 * responsável), aparecem as áreas de todos. Grupo sem item visível some;
 * grupo com um só item vira item solto (não vale a pena abrir um grupo
 * para um item).
 */
export function navItemsFor(roles: string[] | null | undefined): NavEntry[] {
  const current = (roles ?? []).map((r) => r.toLowerCase());
  const allowed = (item: NavItem) => item.roles.some((r) => current.includes(r));

  const entries: NavEntry[] = [];
  for (const entry of NAV_ITEMS) {
    if (!isNavGroup(entry)) {
      if (allowed(entry)) entries.push(entry);
      continue;
    }
    const children = entry.children.filter(allowed);
    if (children.length === 1) entries.push(children[0]);
    else if (children.length > 1) entries.push({ ...entry, children });
  }
  return entries;
}

/**
 * Item do menu que corresponde à URL, e o grupo dele (null se for item
 * solto). Vence a rota mais específica: /settings/academic-periods antes
 * de /settings.
 */
export function activeEntryOf(
  entries: NavEntry[],
  url: string,
): { item: NavItem; group: NavGroup | null } | null {
  const path = url.split(/[?#]/)[0];
  let best: { item: NavItem; group: NavGroup | null } | null = null;
  const check = (item: NavItem, group: NavGroup | null) => {
    if (matches(path, item.route) && item.route.length > (best?.item.route.length ?? 0)) {
      best = { item, group };
    }
  };
  for (const entry of entries) {
    if (isNavGroup(entry)) entry.children.forEach((child) => check(child, entry));
    else check(entry, null);
  }
  return best;
}

function matches(path: string, route: string): boolean {
  return path === route || path.startsWith(route + '/');
}
