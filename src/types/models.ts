import type { RealmId } from '../theme/tokens';

export type EnergyLevel = 'deep' | 'quick' | 'admin';

export type MoodEnergy = 'high' | 'steady' | 'drained';

export type HabitCategory = 'Gym' | 'Hobby' | 'Health' | 'Reading';

export interface PersonalHabit {
  id: string;
  title: string;
  category: HabitCategory;
  streak: number;
  sessionsThisWeek: number;
  lastCheckedDate: string | null; // YYYY-MM-DD
}

export type VentureStage = 'lead' | 'building' | 'review' | 'invoiced' | 'paid';

export type RotaractCommittee =
  | 'Community'
  | 'Club Service'
  | 'PR & Media'
  | 'Finance'
  | 'Professional';

export interface UniModule {
  id: string;
  code: string; // e.g. CS301
  name: string; // e.g. Operating Systems
  credits: number;
  createdAt: string;
}

export interface RotaractProject {
  id: string;
  name: string; // e.g. Project Pulse — Blood Camp
  committee: RotaractCommittee;
  role: string; // e.g. Project Chair, PR Lead
  hoursLogged: number;
  eventDate: string | null;
  status: 'active' | 'completed';
}

export interface VentureProject {
  id: string;
  clientName: string;
  projectName: string;
  stage: VentureStage;
  valueUsd: number;
  nextMilestone?: string;
  dueAt?: string | null;
  updatedAt: string;
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  realm: RealmId;
  energy: EnergyLevel;
  dueAt: string | null; // ISO timestamp
  reminderOffsetsMin: number[]; // e.g. [1440, 180, 30]
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  parentId?: string; // links to UniModule.id | RotaractProject.id | VentureProject.id
  taskType?: string; // Assignment | Lab | Exam | Deliverable | Milestone | Meeting
  weightPct?: number; // e.g. 15 (%) for uni assignments
  scorePct?: number; // e.g. 88 (%) earned grade
  courseOrClient?: string; // display label fallback
  amountUsd?: number;
  subtasks: SubTask[];
  notes?: string;
  xp: number;
}

export interface ShippedLog {
  id: string;
  title: string;
  realm: RealmId;
  shippedAt: string;
  xp: number;
  source: 'manual' | 'ai_brain_dump' | 'task_done' | 'focus_session';
  durationMin?: number;
}

export interface ParsedBrainDumpResult {
  items: Array<{
    kind: 'task' | 'shipped';
    title: string;
    realm: RealmId;
    energy: EnergyLevel;
    dueAt: string | null;
    courseOrClient?: string;
    taskType?: string;
    weightPct?: number;
    amountUsd?: number;
    subtasks?: string[];
    reminderOffsetsMin?: number[];
  }>;
  summary: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  morningBriefingHour: number;
  eveningWrapHour: number;
  escalatingAlerts: boolean;
}
