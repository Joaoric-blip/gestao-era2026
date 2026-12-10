export interface Student {
  id: string;
  name: string;
  classGroupId: string;
  subGroup?: string; // For Fundamental 1 T1/T2
  birthDate: string;
  enrollmentDate: string;
  observations: string;
  active: boolean;
  inactivationDate?: string;
  inactivationReason?: string;
  monthsPaid: number;
  guardian: {
    name: string;
    
    whatsapp: string;
    address: string;
  };
}

export interface ClassGroup {
  id: string;
  name: string;
  schedule: string;
  colorHsl: string; // HSL values for CSS var
  defaultMeta: number;
  icon: string;
  tuition: number;
  courseMonths: number;
  subGroups?: { id: string; name: string; schedule: string }[];
}

export interface GoalConfig {
  [classGroupId: string]: number;
}

export interface ClassTuitionConfig {
  tuition: number;
  courseMonths: number;
}

export type TuitionConfig = Record<string, ClassTuitionConfig>;

export function getDefaultTuitionConfig(): TuitionConfig {
  return Object.fromEntries(CLASS_GROUPS.map(group => [group.id, {
    tuition: group.tuition,
    courseMonths: group.courseMonths,
  }]));
}

export function getClassTuitionKey(classGroupId: string, subGroup?: string): string {
  return subGroup ? `${classGroupId}-${subGroup}` : classGroupId;
}

export function getClassReference(entryId: string): { classGroupId: string; subGroup?: string } {
  const classGroup = CLASS_GROUPS.find(group => group.id === entryId);
  if (classGroup) return { classGroupId: classGroup.id };

  for (const group of CLASS_GROUPS) {
    const subGroup = group.subGroups?.find(sub => `${group.id}-${sub.id}` === entryId);
    if (subGroup) return { classGroupId: group.id, subGroup: subGroup.id };
  }

  return { classGroupId: entryId };
}

export interface MonthlySnapshot {
  month: string; // YYYY-MM
  totalActive: number;
  totalInactive: number;
  byClass: Record<string, number>;
}

export interface StudentStore {
  students: Student[];
  goals: GoalConfig;
  snapshots: MonthlySnapshot[];
}

export const CLASS_GROUPS: ClassGroup[] = [
  {
    id: 'turma-manha',
    name: 'Turma da Manhã',
    schedule: '08:00 às 12h',
    colorHsl: '45 93% 47%',
    defaultMeta: 10,
    icon: '☀️',
    tuition: 0,
    courseMonths: 12,
  },
  {
    id: 'maternal-pre1',
    name: 'Maternal/Pré 1',
    schedule: '13:30 às 17h',
    colorHsl: '283 39% 53%',
    defaultMeta: 10,
    icon: '🧒',
    tuition: 0,
    courseMonths: 12,
  },
  {
    id: 'pre2',
    name: 'Pré 2',
    schedule: '13:30 às 17h',
    colorHsl: '204 70% 53%',
    defaultMeta: 10,
    icon: '📚',
    tuition: 0,
    courseMonths: 12,
  },
  {
    id: 'alfabetizacao',
    name: 'Alfabetização',
    schedule: '15:30 às 17h',
    colorHsl: '145 63% 49%',
    defaultMeta: 10,
    icon: '✏️',
    tuition: 0,
    courseMonths: 12,
  },
  {
    id: 'fundamental1',
    name: 'Fundamental 1',
    schedule: '',
    colorHsl: '24 75% 52%',
    defaultMeta: 24,
    icon: '🎓',
    tuition: 0,
    courseMonths: 12,
    subGroups: [
      { id: 'turma1', name: 'Turma 1', schedule: '15:30 às 17h' },
      { id: 'turma2', name: 'Turma 2', schedule: '17h às 19h' },
    ],
  },
];

// For goals display, we split Fundamental into two entries
export interface GoalDisplayEntry {
  id: string;
  label: string;
  schedule: string;
  colorHsl: string;
  defaultMeta: number;
}

export const GOAL_DISPLAY_ENTRIES: GoalDisplayEntry[] = [
  { id: 'turma-manha', label: 'Turma da Manhã', schedule: '08:00 às 12h', colorHsl: '45 93% 47%', defaultMeta: 10 },
  { id: 'maternal-pre1', label: 'Maternal/Pré 1', schedule: '13:30 às 17h', colorHsl: '283 39% 53%', defaultMeta: 10 },
  { id: 'pre2', label: 'Pré 2', schedule: '13:30 às 17h', colorHsl: '204 70% 53%', defaultMeta: 10 },
  { id: 'alfabetizacao', label: 'Alfabetização', schedule: '15:30 às 17h', colorHsl: '145 63% 49%', defaultMeta: 10 },
  { id: 'fundamental1-turma1', label: 'Fundamental 1 (15:30...)', schedule: '15:30 às 17h', colorHsl: '24 75% 52%', defaultMeta: 12 },
  { id: 'fundamental1-turma2', label: 'Fundamental 1 (17h à...)', schedule: '17h às 19h', colorHsl: '24 75% 52%', defaultMeta: 12 },
];

export function getDefaultGoals(): GoalConfig {
  const goals: GoalConfig = {};
  GOAL_DISPLAY_ENTRIES.forEach(e => { goals[e.id] = e.defaultMeta; });
  return goals;
}

function genId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

function makeStudent(
  name: string,
  classGroupId: string,
  guardianName: string,
  whatsapp: string,
  subGroup?: string,
): Student {
  return {
    id: genId(),
    name,
    classGroupId,
    subGroup,
    monthsPaid: 0,
    birthDate: '',
    enrollmentDate: '2026-02-01',
    observations: '',
    active: true,
    guardian: { name: guardianName, whatsapp, address: '' },
  };
}

export const INITIAL_STUDENTS: Student[] = [
  // Turma da Manhã
  makeStudent('Arthur Souza', 'turma-manha', 'Renata Souza', '(21) 98765-4401'),
  makeStudent('Isadora Lima', 'turma-manha', 'Fabio Lima', '(21) 98765-4402'),
  // Maternal/Pré 1
  makeStudent('Thiago Freitas', 'maternal-pre1', 'Maria Silva', '(21) 98765-4321'),
  makeStudent('Maité', 'maternal-pre1', 'João Santos', '(21) 98765-4322'),
  makeStudent('Laura', 'maternal-pre1', 'Ana Costa', '(21) 98765-4323'),
  makeStudent('Henry', 'maternal-pre1', 'Carlos Oliveira', '(21) 98765-4324'),
  makeStudent('Sophia Victoria', 'maternal-pre1', 'Paula Lima', '(21) 98765-4325'),
  makeStudent('Benjamim', 'maternal-pre1', 'Roberto Alves', '(21) 98765-4326'),
  makeStudent('Lorena', 'maternal-pre1', 'Juliana Rocha', '(21) 98765-4327'),
  makeStudent('Rhaví Junio', 'maternal-pre1', 'Marcos Dias', '(21) 98765-4328'),
  makeStudent('Eloah Freitas', 'maternal-pre1', 'Sandra Mendes', '(21) 98765-4329'),
  makeStudent('Samuel', 'maternal-pre1', 'Luciana Ferreira', '(21) 98765-4330'),
  // Pré 2
  makeStudent('Valentina Rangel', 'pre2', 'Lucas Pereira', '(21) 98765-5001'),
  makeStudent('Maria Alice', 'pre2', 'Carla Souza', '(21) 98765-5002'),
  makeStudent('Helena', 'pre2', 'Felipe Gomes', '(21) 98765-5003'),
  makeStudent('Mylla', 'pre2', 'Beatriz Martins', '(21) 98765-5004'),
  makeStudent('Lavínia Gerônimo', 'pre2', 'Ricardo Ferreira', '(21) 98765-5005'),
  makeStudent('Eloah Antunes', 'pre2', 'Fernanda Castro', '(21) 98765-5006'),
  makeStudent('Heitor', 'pre2', 'André Barbosa', '(21) 98765-5007'),
  makeStudent('Lavínia', 'pre2', 'Patrícia Ramos', '(21) 98765-5008'),
  // Alfabetização
  makeStudent('Júlia', 'alfabetizacao', 'Rodrigo Cardoso', '(21) 98765-6001'),
  // Fundamental 1 T1 (15:30 às 17h)
  makeStudent('Kamilly', 'fundamental1', 'Tatiana Correia', '(21) 98765-7001', 'turma1'),
  makeStudent('Pietro', 'fundamental1', 'Eduardo Moreira', '(21) 98765-7002', 'turma1'),
  makeStudent('Pedro', 'fundamental1', 'Vanessa Cunha', '(21) 98765-7003', 'turma1'),
  makeStudent('Daniel', 'fundamental1', 'Paulo Ribeiro', '(21) 98765-7004', 'turma1'),
  makeStudent('Eloah', 'fundamental1', 'Amanda Teixeira', '(21) 98765-7005', 'turma1'),
  makeStudent('Maria Luiza', 'fundamental1', 'Gabriel Monteiro', '(21) 98765-7006', 'turma1'),
  makeStudent('Anthonny', 'fundamental1', 'Renata Vieira', '(21) 98765-7007', 'turma1'),
  makeStudent('Davi', 'fundamental1', 'Bruno Azevedo', '(21) 98765-7008', 'turma1'),
  // Fundamental 1 T2 (17h às 19h)
  makeStudent('Isabela Silva', 'fundamental1', 'Larissa Campos', '(21) 98765-8001', 'turma2'),
  makeStudent('Sofia Gabriele', 'fundamental1', 'Carlos Melo', '(21) 98765-8002', 'turma2'),
  makeStudent('Nicolly', 'fundamental1', 'Paula Nunes', '(21) 98765-8003', 'turma2'),
  makeStudent('Miguel Lamas', 'fundamental1', 'Roberto Santos', '(21) 98765-8004', 'turma2'),
  makeStudent('Isabelly Cristina', 'fundamental1', 'Ana Oliveira', '(21) 98765-8005', 'turma2'),
  makeStudent('Isaac Ramos', 'fundamental1', 'Marcos Lima', '(21) 98765-8006', 'turma2'),
  makeStudent('Luany', 'fundamental1', 'Juliana Costa', '(21) 98765-8007', 'turma2'),
  makeStudent('Nathan', 'fundamental1', 'Felipe Alves', '(21) 98765-8008', 'turma2'),
  makeStudent('Ana Júlia', 'fundamental1', 'Sandra Rocha', '(21) 98765-8009', 'turma2'),
];

export function countActiveByGoalEntry(students: Student[], entryId: string): number {
  const active = students.filter(s => s.active);
  if (entryId === 'fundamental1-turma1') return active.filter(s => s.classGroupId === 'fundamental1' && s.subGroup === 'turma1').length;
  if (entryId === 'fundamental1-turma2') return active.filter(s => s.classGroupId === 'fundamental1' && s.subGroup === 'turma2').length;
  return active.filter(s => s.classGroupId === entryId).length;
}

export function countActiveByClass(students: Student[], classGroupId: string, subGroup?: string): number {
  return students.filter(s => s.active && s.classGroupId === classGroupId && (!subGroup || s.subGroup === subGroup)).length;
}

export function getOccupancyStatus(current: number, meta: number): { icon: string; color: string } {
  const pct = meta > 0 ? (current / meta) * 100 : 0;
  if (pct >= 90) return { icon: '🟢', color: 'text-success' };
  if (pct >= 50) return { icon: '🟡', color: 'text-warning' };
  return { icon: '🔴', color: 'text-destructive' };
}

export function getBirthdayStudents(students: Student[], month: number): Student[] {
  return students.filter(s => {
    if (!s.birthDate || !s.active) return false;
    const d = new Date(s.birthDate);
    return d.getMonth() === month;
  }).sort((a, b) => new Date(a.birthDate).getDate() - new Date(b.birthDate).getDate());
}

export function getClassGroupLabel(classGroupId: string, subGroup?: string): string {
  const cg = CLASS_GROUPS.find(c => c.id === classGroupId);
  if (!cg) return classGroupId;
  if (subGroup && cg.subGroups) {
    const sg = cg.subGroups.find(s => s.id === subGroup);
    return sg ? `${cg.name} - ${sg.name}` : cg.name;
  }
  return cg.name;
}


export function formatPhone(value: string): string {
  const clean = value.replace(/\D/g, '').slice(0, 11);
  if (clean.length <= 2) return clean.length ? `(${clean}` : '';
  if (clean.length <= 7) return `(${clean.slice(0, 2)}) ${clean.slice(2)}`;
  return `(${clean.slice(0, 2)}) ${clean.slice(2, 7)}-${clean.slice(7)}`;
}

