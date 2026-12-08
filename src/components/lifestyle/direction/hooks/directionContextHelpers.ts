import type {
  DirectionUrgentTodo,
  DirectionProjectSummary,
} from '../../../../lib/dailyPlanProposal';

interface TodoRow {
  id: string;
  title: string;
  priority: string | null;
  due_date: string | null;
  section_id: string | null;
  status: string;
}

interface ProjectRow {
  id: string;
  name: string;
  goal: string | null;
  primary_skill_id?: string | null;
}

interface KpiRow {
  id: string;
  project_id: string | null;
  name: string;
  target: number | null;
}

export function mapUrgentTodos(
  todos: TodoRow[],
  sectionProject: Map<string, string | null>,
  projectsData: ProjectRow[]
): DirectionUrgentTodo[] {
  return todos
    .filter((t) => t.priority === 'urgent' || t.priority === 'high')
    .map((t) => {
      const projectId = t.section_id ? sectionProject.get(t.section_id) ?? null : null;
      const project = projectsData.find((p) => p.id === projectId);
      return {
        id: t.id,
        title: t.title,
        priority: t.priority ?? 'normal',
        due_date: t.due_date,
        projectId: projectId ?? null,
        projectName: project?.name ?? null,
      };
    })
    .slice(0, 8);
}

export function mapActiveProjects(
  projectsData: ProjectRow[],
  allKpis: KpiRow[],
  latestKpiValues: Map<string, number | null>
): DirectionProjectSummary[] {
  return projectsData.map((p) => ({
    id: p.id,
    name: p.name,
    goal: p.goal,
    primarySkillId: p.primary_skill_id ?? null,
    kpis: allKpis
      .filter((k) => k.project_id === p.id)
      .map((k) => ({
        id: k.id,
        name: k.name ?? 'KPI',
        current: latestKpiValues.get(k.id) ?? null,
        target: k.target ?? null,
      })),
  }));
}
