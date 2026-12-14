import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, addHours } from 'date-fns';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { RealmId } from '../theme/tokens';
import type {
  EnergyLevel,
  HabitCategory,
  MoodEnergy,
  NotificationPrefs,
  ParsedBrainDumpResult,
  PersonalHabit,
  RotaractCommittee,
  RotaractProject,
  ShippedLog,
  TaskItem,
  UniModule,
  VentureProject,
  VentureStage,
} from '../types/models';
import { clearTaskReminders, scheduleTaskReminders } from '../utils/notifications';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildSeedUniModules(): UniModule[] {
  const now = new Date().toISOString();
  return [
    { id: 'mod-cs301', code: 'CS301', name: 'Operating Systems', credits: 4, createdAt: now },
    { id: 'mod-se204', code: 'SE204', name: 'Software Architecture', credits: 3, createdAt: now },
    { id: 'mod-ai310', code: 'AI310', name: 'Machine Learning', credits: 4, createdAt: now },
  ];
}

function buildSeedRotaractProjects(): RotaractProject[] {
  const now = new Date();
  return [
    {
      id: 'rac-proj-1',
      name: 'Project Pulse — Blood Donation Camp',
      committee: 'Community',
      role: 'Project Chair',
      hoursLogged: 6.5,
      eventDate: addDays(now, 5).toISOString(),
      status: 'active',
    },
    {
      id: 'rac-proj-2',
      name: 'Installation Week & Aftermovie',
      committee: 'PR & Media',
      role: 'Media Lead',
      hoursLogged: 4,
      eventDate: addDays(now, 12).toISOString(),
      status: 'active',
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
      parentId: 'mod-cs301',
      taskType: 'Lab',
      weightPct: 15,
      courseOrClient: 'CS301 · Operating Systems',
      subtasks: [
        { id: 'st-1', title: 'Export Gantt chart screenshots', done: true },
        { id: 'st-2', title: 'Write Round Robin vs SJF analysis', done: false },
        { id: 'st-3', title: 'Upload PDF to LMS before cutoff', done: false },
      ],
      xp: 60,
    },
    {
      id: 'seed-uni-2',
      title: 'UML Microservices Diagram & ADR Doc',
      realm: 'university',
      energy: 'deep',
      dueAt: addDays(now, 2).toISOString(),
      reminderOffsetsMin: [1440, 180],
      completed: false,
      completedAt: null,
      createdAt: now.toISOString(),
      parentId: 'mod-se204',
      taskType: 'Assignment',
      weightPct: 20,
      courseOrClient: 'SE204 · Software Architecture',
      subtasks: [
        { id: 'st-2a', title: 'Draft C4 container diagram', done: false },
        { id: 'st-2b', title: 'Write 2 Architecture Decision Records', done: false },
      ],
      xp: 65,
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
      parentId: 'rac-proj-1',
      taskType: 'Deliverable',
      courseOrClient: 'Project Pulse — Blood Donation Camp',
      subtasks: [
        { id: 'st-4', title: 'Update budget tier slide', done: false },
        { id: 'st-5', title: 'Send PDF to President for sign-off', done: false },
      ],
      xp: 45,
    },
    {
      id: 'seed-dev-1',
      title: 'Ship Vercel preview & send invoice',
      realm: 'venture',
      energy: 'deep',
      dueAt: addDays(now, 1).toISOString(),
      reminderOffsetsMin: [1440, 180, 30],
      completed: false,
      completedAt: null,
      createdAt: now.toISOString(),
      parentId: 'ven-1',
      taskType: 'Milestone',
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

function buildSeedHabits(): PersonalHabit[] {
  return [
    {
      id: 'hab-gym',
      title: 'Gym — Push / Pull / Legs',
      category: 'Gym',
      streak: 3,
      sessionsThisWeek: 3,
      lastCheckedDate: null,
    },
    {
      id: 'hab-read',
      title: 'Read 20 mins before sleep',
      category: 'Reading',
      streak: 5,
      sessionsThisWeek: 4,
      lastCheckedDate: null,
    },
  ];
}

interface AppState {
  uniModules: UniModule[];
  rotaractProjects: RotaractProject[];
  ventures: VentureProject[];
  personalHabits: PersonalHabit[];
  moodEnergy: MoodEnergy;
  tasks: TaskItem[];
  shippedLogs: ShippedLog[];
  notificationPrefs: NotificationPrefs;
  totalXp: number;
  streakDays: number;

  addUniModule: (input: { code: string; name: string; credits?: number }) => UniModule;
  addRotaractProject: (input: {
    name: string;
    committee: RotaractCommittee;
    role: string;
    eventDate?: string | null;
  }) => RotaractProject;
  logRotaractHours: (projectId: string, hours: number) => void;
  toggleRotaractProject: (projectId: string) => void;
  addVentureProject: (input: Omit<VentureProject, 'id' | 'updatedAt'>) => VentureProject;
  advanceVentureStage: (projectId: string) => void;

  addTask: (input: {
    title: string;
    realm: RealmId;
    energy?: EnergyLevel;
    dueAt?: string | null;
    parentId?: string;
    taskType?: string;
    weightPct?: number;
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
  setNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  rescheduleAllReminders: () => Promise<void>;
  rollUnfinishedToTomorrow: () => number;
  setTaskScore: (taskId: string, scorePct: number) => void;
  addPersonalHabit: (input: { title: string; category: HabitCategory }) => PersonalHabit;
  checkInHabit: (habitId: string) => void;
  setMoodEnergy: (mood: MoodEnergy) => void;
  exportSnapshot: () => string;
  importSnapshot: (jsonStr: string) => boolean;
}

const STAGE_ORDER: VentureStage[] = ['lead', 'building', 'review', 'invoiced', 'paid'];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      uniModules: buildSeedUniModules(),
      rotaractProjects: buildSeedRotaractProjects(),
      ventures: buildSeedVentures(),
      personalHabits: buildSeedHabits(),
      moodEnergy: 'steady',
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
      notificationPrefs: {
        enabled: true,
        morningBriefingHour: 8,
        eveningWrapHour: 21,
        escalatingAlerts: true,
      },
      totalXp: 345,
      streakDays: 4,

      addUniModule: ({ code, name, credits = 3 }) => {
        const mod: UniModule = {
          id: uid(),
          code: code.toUpperCase().trim(),
          name: name.trim(),
          credits,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ uniModules: [mod, ...s.uniModules] }));
        return mod;
      },

      addRotaractProject: ({ name, committee, role, eventDate = null }) => {
        const proj: RotaractProject = {
          id: uid(),
          name: name.trim(),
          committee,
          role: role.trim() || 'Member',
          hoursLogged: 0,
          eventDate,
          status: 'active',
        };
        set((s) => ({ rotaractProjects: [proj, ...s.rotaractProjects] }));
        return proj;
      },

      logRotaractHours: (projectId, hours) => {
        set((s) => ({
          rotaractProjects: s.rotaractProjects.map((p) =>
            p.id === projectId
              ? { ...p, hoursLogged: Number((p.hoursLogged + hours).toFixed(1)) }
              : p
          ),
          totalXp: s.totalXp + Math.round(hours * 10),
        }));
      },

      toggleRotaractProject: (projectId) => {
        set((s) => ({
          rotaractProjects: s.rotaractProjects.map((p) =>
            p.id === projectId
              ? { ...p, status: p.status === 'active' ? 'completed' : 'active' }
              : p
          ),
        }));
      },

      addVentureProject: (input) => {
        const project: VentureProject = {
          ...input,
          id: uid(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ ventures: [project, ...state.ventures] }));
        return project;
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
          parentId: input.parentId,
          taskType: input.taskType,
          weightPct: input.weightPct,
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
        const { uniModules, rotaractProjects, ventures } = get();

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
            // Auto-link to existing Module / Project / Client if name matches
            const tag = (item.courseOrClient || item.title).toLowerCase();
            let parentId: string | undefined;
            if (item.realm === 'university') {
              parentId = uniModules.find(
                (m) => tag.includes(m.code.toLowerCase()) || tag.includes(m.name.toLowerCase())
              )?.id;
            } else if (item.realm === 'rotaract') {
              parentId = rotaractProjects.find((p) =>
                tag.includes(p.name.toLowerCase().split(' ')[0])
              )?.id;
            } else if (item.realm === 'venture') {
              parentId = ventures.find((v) =>
                tag.includes(v.clientName.toLowerCase().split(' ')[0])
              )?.id;
            }

            get().addTask({
              title: item.title,
              realm: item.realm,
              energy: item.energy,
              dueAt: item.dueAt,
              parentId,
              taskType: item.taskType,
              weightPct: item.weightPct,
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

      rollUnfinishedToTomorrow: () => {
        const now = new Date();
        const tomorrowNine = addDays(now, 1);
        tomorrowNine.setHours(9, 0, 0, 0);
        const endOfToday = new Date(now);
        endOfToday.setHours(23, 59, 59, 999);

        let rolled = 0;
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.completed || !t.dueAt) return t;
            const dueMs = new Date(t.dueAt).getTime();
            if (dueMs <= endOfToday.getTime()) {
              rolled += 1;
              const updated = { ...t, dueAt: tomorrowNine.toISOString() };
              if (state.notificationPrefs.enabled) {
                scheduleTaskReminders(updated);
              }
              return updated;
            }
            return t;
          }),
        }));
        return rolled;
      },

      setTaskScore: (taskId, scorePct) => {
        const clamped = Math.max(0, Math.min(100, scorePct));
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId ? { ...t, scorePct: clamped, completed: true, completedAt: t.completedAt ?? new Date().toISOString() } : t
          ),
        }));
      },

      addPersonalHabit: ({ title, category }) => {
        const hab: PersonalHabit = {
          id: uid(),
          title: title.trim(),
          category,
          streak: 0,
          sessionsThisWeek: 0,
          lastCheckedDate: null,
        };
        set((s) => ({ personalHabits: [hab, ...s.personalHabits] }));
        return hab;
      },

      checkInHabit: (habitId) => {
        const todayStr = new Date().toISOString().slice(0, 10);
        const existing = get().personalHabits.find((h) => h.id === habitId);
        if (!existing) return;
        const alreadyToday = existing.lastCheckedDate === todayStr;

        set((s) => ({
          personalHabits: s.personalHabits.map((h) =>
            h.id === habitId
              ? {
                  ...h,
                  streak: alreadyToday ? h.streak : h.streak + 1,
                  sessionsThisWeek: h.sessionsThisWeek + 1,
                  lastCheckedDate: todayStr,
                }
              : h
          ),
          shippedLogs: [
            {
              id: uid(),
              title: `${existing.category}: ${existing.title}`,
              realm: 'personal',
              shippedAt: new Date().toISOString(),
              xp: 30,
              source: 'manual',
            },
            ...s.shippedLogs,
          ],
          totalXp: s.totalXp + 30,
        }));
      },

      setMoodEnergy: (mood) => set({ moodEnergy: mood }),

      exportSnapshot: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 2,
            exportedAt: new Date().toISOString(),
            uniModules: s.uniModules,
            rotaractProjects: s.rotaractProjects,
            ventures: s.ventures,
            tasks: s.tasks,
            shippedLogs: s.shippedLogs,
            totalXp: s.totalXp,
            streakDays: s.streakDays,
          },
          null,
          2
        );
      },

      importSnapshot: (jsonStr) => {
        try {
          const data = JSON.parse(jsonStr);
          if (!Array.isArray(data.tasks)) return false;
          set({
            uniModules: data.uniModules ?? get().uniModules,
            rotaractProjects: data.rotaractProjects ?? get().rotaractProjects,
            ventures: data.ventures ?? get().ventures,
            tasks: data.tasks,
            shippedLogs: data.shippedLogs ?? get().shippedLogs,
            totalXp: typeof data.totalXp === 'number' ? data.totalXp : get().totalXp,
            streakDays: typeof data.streakDays === 'number' ? data.streakDays : get().streakDays,
          });
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'pulseos-storage-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        uniModules: state.uniModules,
        rotaractProjects: state.rotaractProjects,
        ventures: state.ventures,
        personalHabits: state.personalHabits,
        moodEnergy: state.moodEnergy,
        tasks: state.tasks,
        shippedLogs: state.shippedLogs,
        notificationPrefs: state.notificationPrefs,
        totalXp: state.totalXp,
        streakDays: state.streakDays,
      }),
    }
  )
);
