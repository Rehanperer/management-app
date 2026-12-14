import type { RealmId } from '../theme/tokens';

export type EnergyLevel = 'deep' | 'quick' | 'admin';

export type VentureStage = 'lead' | 'building' | 'review' | 'invoiced' | 'paid';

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
  courseOrClient?: string;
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

export interface RotaractItem {
  id: string;
  title: string;
  committee: 'Community' | 'Club Service' | 'PR & Media' | 'Finance' | 'Professional';
  hoursLogged: number;
  eventDate?: string | null;
  status: 'upcoming' | 'done';
}

export interface ParsedBrainDumpResult {
  items: Array<{
    kind: 'task' | 'shipped';
    title: string;
    realm: RealmId;
    energy: EnergyLevel;
    dueAt: string | null;
    courseOrClient?: string;
    amountUsd?: number;
    subtasks?: string[];
    reminderOffsetsMin?: number[];
  }>;
  summary: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  morningBriefingHour: number; // 8 = 8:00 AM
  eveningWrapHour: number; // 21 = 9:00 PM
  escalatingAlerts: boolean; // 24h, 3h, 30m
}
