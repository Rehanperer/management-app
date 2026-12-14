import AsyncStorage from '@react-native-async-storage/async-storage';
import { addHours, addDays } from 'date-fns';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { RealmId } from '../theme/tokens';
import type {
  EnergyLevel,
  NotificationPrefs,
  ParsedBrainDumpResult,
  RotaractItem,
  ShippedLog,
  TaskItem,
  VentureProject,
  VentureStage,
} from '../types/models';
import { clearTaskReminders, scheduleTaskReminders } from '../utils/notifications';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildSeedTasks(): TaskItem[] {
  const now = new Date();
  return [
    {
      id: 'seed-uni-1',
      title: 'Submit OS Process Scheduling Lab Report',
      realm: 'university',
      energy: 'deep',
      dueAt: addHours(now, 4).toISOString(),
      reminderOffsetsMin: [180, 30],
      completed: false,
      completedAt: null,
      createdAt: now.toISOString(),
      courseOrClient: 'CS301 · Operating Systems',
      subtasks: [
        { id: 'st-1', title: 'Export Gantt chart screenshots', done: true },
        { id: 'st-2', title: 'Write Round Robin vs SJF analysis', done: false },
        { id: 'st-3', title: 'Upload PDF to LMS before cutoff', done: false },
      ],
      xp: 60,
    },
    {
      id: 'seed-rac-1',
      title: 'Finalize Blood Donation Camp Sponsor Deck',
      realm: 'rotaract',
      energy: 'quick',
      dueAt: addHours(now, 19).toISOString(),
      reminderOffsetsMin: [1440, 180, 30],
      completed: false,
      completedAt: null,
      createdAt: now.toISOString(),
      courseOrClient: 'Community Service · Project Pulse',
      subtasks: [
        { id: 'st-4', title: 'Update budget tier slide', done: false },
        { id: 'st-5', title: 'Send PDF to President for sign-off', done: false },
      ],
      xp: 45,
    },
    {
      id: 'seed-dev-1',
      title: 'Ship Vercel preview & send invoice to Apex Studio',
      realm: 'venture',
      energy: 'deep',
      dueAt: addDays(now, 1).toISOString(),
      reminderOffsetsMin: [1440, 180, 30],
      completed: false,
      completedAt: null,
      createdAt: now.toISOString(),
      courseOrClient: 'Apex Studio',
      amountUsd: 350,
      subtasks: [
        { id: 'st-6', title: 'Fix mobile nav Safari overflow', done: false },
        { id: 'st-7', title: 'Run Lighthouse & deploy main', done: false },
      ],
      xp: 80,
    },
  ];
}

function buildSeedVentures(): VentureProject[] {
  const now = new Date();
  return [
    {
      id: 'ven-1',
      clientName: 'Apex Studio',
      projectName: 'Landing Page + Booking Flow',
      stage: 'building',
      valueUsd: 350,
      nextMilestone: 'Staging preview tomorrow',
      dueAt: addDays(now, 1).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: 'ven-2',
      clientName: 'Kandy Roasters',
      projectName: 'E-commerce Menu & Stripe',
      stage: 'invoiced',
      valueUsd: 480,
      nextMilestone: 'Awaiting transfer',
      dueAt: addDays(now, 3).toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: 'ven-3',
      clientName: 'Dr. Silva Clinic',
      projectName: 'Appointment Portal',
      stage: 'lead',
      valueUsd: 600,
      nextMilestone: 'Send proposal deck',
      dueAt: addDays(now, 4).toISOString(),
      updatedAt: now.toISOString(),
    },
  ];
}

function buildSeedRotaract(): RotaractItem[] {
  return [
    {
      id: 'rac-1',
      title: 'Blood Donation Camp — Venue & Red Cross Coordination',
      committee: 'Community',
      hoursLogged: 4.5,
      status: 'upcoming',
    },
    {
      id: 'rac-2',
      title: 'Installation Ceremony Aftermovie Reel',
      committee: 'PR & Media',
      hoursLogged: 3,
      status: 'done',
    },
    {
      id: 'rac-3',
      title: 'Club Quarterly Budget & Dues Audit',
      committee: 'Finance',
      hoursLogged: 2,
      status: 'upcoming',
    },
  ];
}

interface AppState {
  tasks: TaskItem[];
  shippedLogs: ShippedLog[];
  ventures: VentureProject[];
  rotaractItems: RotaractItem[];
  notificationPrefs: NotificationPrefs;
  totalXp: number;
  streakDays: number;

  addTask: (input: {
    title: string;
    realm: RealmId;
    energy?: EnergyLevel;
    dueAt?: string | null;
    courseOrClient?: string;
    amountUsd?: number;
    subtasks?: string[];
    reminderOffsetsMin?: number[];
  }) => TaskItem;
  toggleTask: (taskId: string) => void;
  snoozeTask: (taskId: string, minutes: number) => void;
  deleteTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  addShippedLog: (input: {
    title: string;
    realm: RealmId;
    xp?: number;
    source?: ShippedLog['source'];
    durationMin?: number;
  }) => void;
  applyBrainDump: (result: ParsedBrainDumpResult) => { tasksAdded: number; logsAdded: number };
  addVentureProject: (input: Omit<VentureProject, 'id' | 'updatedAt'>) => void;
  advanceVentureStage: (projectId: string) => void;
  addRotaractItem: (input: Omit<RotaractItem, 'id'>) => void;
  toggleRotaractItem: (itemId: string) => void;
  setNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  rescheduleAllReminders: () => Promise<void>;
}

const STAGE_ORDER: VentureStage[] = ['lead', 'building', 'review', 'invoiced', 'paid'];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      tasks: buildSeedTasks(),
      shippedLogs: [
        {
          id: 'log-seed-1',
          title: 'Pushed auth middleware fix for Apex Studio',
          realm: 'venture',
          shippedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
          xp: 40,
          source: 'manual',
        },
        {
          id: 'log-seed-2',
          title: 'Reviewed Rotaract PR captions for Installation Week',
          realm: 'rotaract',
          shippedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
          xp: 25,
          source: 'manual',
        },
      ],
      ventures: buildSeedVentures(),
      rotaractItems: buildSeedRotaract(),
      notificationPrefs: {
        enabled: true,
        morningBriefingHour: 8,
        eveningWrapHour: 21,
        escalatingAlerts: true,
      },
      totalXp: 345,
      streakDays: 4,

      addTask: (input) => {
        const energy = input.energy ?? 'quick';
        const xp = energy === 'deep' ? 60 : energy === 'quick' ? 30 : 25;
        const newTask: TaskItem = {
          id: uid(),
          title: input.title,
          realm: input.realm,
          energy,
          dueAt: input.dueAt ?? null,
          reminderOffsetsMin: input.reminderOffsetsMin ?? [1440, 180, 30],
          completed: false,
          completedAt: null,
          createdAt: new Date().toISOString(),
          courseOrClient: input.courseOrClient,
          amountUsd: input.amountUsd,
          subtasks: (input.subtasks ?? []).map((t) => ({ id: uid(), title: t, done: false })),
          xp,
        };
        set((state) => ({ tasks: [newTask, ...state.tasks] }));
        if (get().notificationPrefs.enabled) {
          scheduleTaskReminders(newTask);
        }
        return newTask;
      },

      toggleTask: (taskId) => {
        const existing = get().tasks.find((t) => t.id === taskId);
        if (!existing) return;
        const nowCompleted = !existing.completed;

        set((state) => {
          const updatedTasks = state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  completed: nowCompleted,
                  completedAt: nowCompleted ? new Date().toISOString() : null,
                }
              : t
          );

          if (nowCompleted) {
            clearTaskReminders(taskId);
            const newLog: ShippedLog = {
              id: uid(),
              title: existing.title,
              realm: existing.realm,
              shippedAt: new Date().toISOString(),
              xp: existing.xp,
              source: 'task_done',
            };
            return {
              tasks: updatedTasks,
              shippedLogs: [newLog, ...state.shippedLogs],
              totalXp: state.totalXp + existing.xp,
            };
          }
          return { tasks: updatedTasks };
        });
      },

      snoozeTask: (taskId, minutes) => {
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== taskId) return t;
            const base = t.dueAt ? Math.max(Date.now(), new Date(t.dueAt).getTime()) : Date.now();
            const nextDue = new Date(base + minutes * 60 * 1000).toISOString();
            const updated = { ...t, dueAt: nextDue };
            if (state.notificationPrefs.enabled) {
              scheduleTaskReminders(updated);
            }
            return updated;
          }),
        }));
      },

      deleteTask: (taskId) => {
        clearTaskReminders(taskId);
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== taskId),
        }));
      },

      toggleSubtask: (taskId, subtaskId) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: t.subtasks.map((s) =>
                    s.id === subtaskId ? { ...s, done: !s.done } : s
                  ),
                }
              : t
          ),
        }));
      },

      addShippedLog: ({ title, realm, xp = 35, source = 'manual', durationMin }) => {
        const log: ShippedLog = {
          id: uid(),
          title,
          realm,
          shippedAt: new Date().toISOString(),
          xp,
          source,
          durationMin,
        };
        set((state) => ({
          shippedLogs: [log, ...state.shippedLogs],
          totalXp: state.totalXp + xp,
        }));
      },

      applyBrainDump: (result) => {
        let tasksAdded = 0;
        let logsAdded = 0;
        for (const item of result.items) {
          if (item.kind === 'shipped') {
            get().addShippedLog({
              title: item.title,
              realm: item.realm,
              xp: item.energy === 'deep' ? 50 : 30,
              source: 'ai_brain_dump',
            });
            logsAdded += 1;
          } else {
            get().addTask({
              title: item.title,
              realm: item.realm,
              energy: item.energy,
              dueAt: item.dueAt,
              courseOrClient: item.courseOrClient,
              amountUsd: item.amountUsd,
              subtasks: item.subtasks,
              reminderOffsetsMin: item.reminderOffsetsMin,
            });
            tasksAdded += 1;
          }
        }
        return { tasksAdded, logsAdded };
      },

      addVentureProject: (input) => {
        const project: VentureProject = {
          ...input,
          id: uid(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ ventures: [project, ...state.ventures] }));
      },

      advanceVentureStage: (projectId) => {
        set((state) => ({
          ventures: state.ventures.map((v) => {
            if (v.id !== projectId) return v;
            const idx = STAGE_ORDER.indexOf(v.stage);
            const next = STAGE_ORDER[(idx + 1) % STAGE_ORDER.length];
            return { ...v, stage: next, updatedAt: new Date().toISOString() };
          }),
        }));
      },

      addRotaractItem: (input) => {
        const item: RotaractItem = { ...input, id: uid() };
        set((state) => ({ rotaractItems: [item, ...state.rotaractItems] }));
      },

      toggleRotaractItem: (itemId) => {
        set((state) => ({
          rotaractItems: state.rotaractItems.map((r) =>
            r.id === itemId ? { ...r, status: r.status === 'done' ? 'upcoming' : 'done' } : r
          ),
        }));
      },

      setNotificationPrefs: (patch) => {
        set((state) => ({
          notificationPrefs: { ...state.notificationPrefs, ...patch },
        }));
      },

      rescheduleAllReminders: async () => {
        const { tasks, notificationPrefs } = get();
        if (!notificationPrefs.enabled) return;
        for (const t of tasks) {
          if (!t.completed && t.dueAt) {
            await scheduleTaskReminders(t);
          }
        }
      },
    }),
    {
      name: 'pulseos-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        shippedLogs: state.shippedLogs,
        ventures: state.ventures,
        rotaractItems: state.rotaractItems,
        notificationPrefs: state.notificationPrefs,
        totalXp: state.totalXp,
        streakDays: state.streakDays,
      }),
    }
  )
);
