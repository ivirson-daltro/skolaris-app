import { activeEntryOf, isNavGroup, NavEntry, navItemsFor } from './app-navigation';

const labels = (entries: NavEntry[]) =>
  entries.map((e) =>
    isNavGroup(e) ? `${e.label}[${e.children.map((c) => c.label).join(',')}]` : e.label,
  );

describe('app navigation', () => {
  it('groups the admin menu', () => {
    expect(labels(navItemsFor(['admin']))).toEqual([
      'Dashboard',
      'Comunicação[Eventos,Comunicados]',
      'Cadastros[Alunos,Responsáveis,Professores,Turmas,Turnos,Disciplinas]',
      'Pedagógico[Notas e frequência,Períodos de avaliação]',
      'Financeiro[Mensalidades,Fluxo de caixa,Contas a pagar,Professores,Relatório]',
      'Administração[Usuários,Auditoria,Configurações]',
    ]);
  });

  it('flattens groups with a single visible item', () => {
    expect(labels(navItemsFor(['teacher']))).toEqual([
      'Dashboard',
      'Minhas turmas',
      'Comunicação[Eventos,Comunicados]',
      'Alunos',
      'Pedagógico[Notas e frequência,Períodos de avaliação]',
      'Configurações',
    ]);
  });

  it('shows only consultation areas to a guardian', () => {
    expect(labels(navItemsFor(['guardian']))).toEqual([
      'Dashboard',
      'Meus filhos',
      'Comunicação[Eventos,Comunicados]',
      'Configurações',
    ]);
  });

  it('shows the union of areas for several roles', () => {
    const items = labels(navItemsFor(['teacher', 'finance']));
    expect(items).toContain('Minhas turmas');
    expect(items).toContain(
      'Financeiro[Mensalidades,Fluxo de caixa,Contas a pagar,Professores,Relatório]',
    );
  });

  it('picks the most specific route as active', () => {
    const entries = navItemsFor(['admin']);
    const active = activeEntryOf(entries, '/settings/academic-periods?x=1');
    expect(active?.item.label).toBe('Períodos de avaliação');
    expect(active?.group?.label).toBe('Pedagógico');

    expect(activeEntryOf(entries, '/settings')?.item.label).toBe('Configurações');
    expect(activeEntryOf(entries, '/students/1/edit')?.group?.label).toBe('Cadastros');
    expect(activeEntryOf(entries, '/finance/teachers')?.item.label).toBe('Professores');
    expect(activeEntryOf(entries, '/finance?from=x')?.item.label).toBe('Fluxo de caixa');
    expect(activeEntryOf(entries, '/dashboard')?.group).toBeNull();
    expect(activeEntryOf(entries, '/studentsx')).toBeNull();
  });
});
