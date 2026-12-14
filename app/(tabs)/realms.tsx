import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addDays } from 'date-fns';
import { ArrowRight, Check, Clock, Copy, FileText, Plus, Sparkles, X } from 'lucide-react-native';
import { COLORS, FONTS, REALMS, type RealmId } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import type {
  HabitCategory,
  RotaractCommittee,
  TaskItem,
  VentureProject,
} from '../../src/types/models';
import { runAIBriefing } from '../../src/utils/aiClient';
import { formatCountdown } from '../../src/utils/time';
import { FadeSlideIn, ScreenTransition, SpringPressable } from '../../src/components/AnimatedPrimitives';
import { ApplePaySuccess } from '../../src/components/ApplePaySuccess';

type WorkspaceTab = 'university' | 'rotaract' | 'venture' | 'personal';

export default function RealmsScreen() {
  const [tab, setTab] = useState<WorkspaceTab>('university');
  const [toast, setToast] = useState<{ label: string; xp?: number; accent?: string } | null>(null);

  const uniModules = useAppStore((s) => s.uniModules);
  const rotaractProjects = useAppStore((s) => s.rotaractProjects);
  const ventures = useAppStore((s) => s.ventures);
  const personalHabits = useAppStore((s) => s.personalHabits);
  const tasks = useAppStore((s) => s.tasks);

  const addUniModule = useAppStore((s) => s.addUniModule);
  const addRotaractProject = useAppStore((s) => s.addRotaractProject);
  const logRotaractHours = useAppStore((s) => s.logRotaractHours);
  const addVentureProject = useAppStore((s) => s.addVentureProject);
  const advanceVentureStage = useAppStore((s) => s.advanceVentureStage);
  const addPersonalHabit = useAppStore((s) => s.addPersonalHabit);
  const checkInHabit = useAppStore((s) => s.checkInHabit);
  const addTask = useAppStore((s) => s.addTask);
  const toggleTask = useAppStore((s) => s.toggleTask);
  const setTaskScore = useAppStore((s) => s.setTaskScore);

  const [pHabitCat, setPHabitCat] = useState<HabitCategory>('Gym');

  // Score modal & Invoice modal
  const [scoreTarget, setScoreTarget] = useState<TaskItem | null>(null);
  const [scoreInput, setScoreInput] = useState('85');
  const [invoiceProject, setInvoiceProject] = useState<VentureProject | null>(null);

  // AI Tool States
  const [aiInput, setAiInput] = useState('');
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Modal: New Parent Container (Module / Rotaract Project / Venture Client)
  const [parentModalOpen, setParentModalOpen] = useState(false);
  const [pField1, setPField1] = useState(''); // Code | Project Name | Client Name
  const [pField2, setPField2] = useState(''); // Name | Role | Project Name
  const [pField3, setPField3] = useState(''); // Credits | _ | Value USD
  const [pCommittee, setPCommittee] = useState<RotaractCommittee>('Community');

  // Modal: New Child Task under a specific Module / Project / Client
  const [childTarget, setChildTarget] = useState<{
    realm: RealmId;
    parentId: string;
    parentLabel: string;
  } | null>(null);
  const [cTitle, setCTitle] = useState('');
  const [cType, setCType] = useState('Assignment');
  const [cWeight, setCWeight] = useState('15');
  const [cDays, setCDays] = useState('3');

  const handleRunTool = async () => {
    if (!aiInput.trim() || aiLoading) return;
    setAiLoading(true);
    setAiOutput(null);
    try {
      const mode =
        tab === 'university'
          ? 'syllabus_split'
          : tab === 'rotaract'
            ? 'rotaract_notes'
            : 'client_update';
      const reply = await runAIBriefing(mode, aiInput.trim());
      setAiOutput(reply);
    } catch (err) {
      setAiOutput(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateParent = () => {
    if (!pField1.trim()) return;
    if (tab === 'university') {
      addUniModule({
        code: pField1,
        name: pField2 || 'Course Module',
        credits: Number(pField3) || 3,
      });
    } else if (tab === 'rotaract') {
      addRotaractProject({
        name: pField1,
        committee: pCommittee,
        role: pField2 || 'Coordinator',
        eventDate: addDays(new Date(), 7).toISOString(),
      });
    } else if (tab === 'venture') {
      addVentureProject({
        clientName: pField1,
        projectName: pField2 || 'Web Build',
        stage: 'lead',
        valueUsd: Number(pField3) || 300,
        nextMilestone: 'Kickoff',
      });
    } else {
      addPersonalHabit({
        title: pField1,
        category: pHabitCat,
      });
    }
    setPField1('');
    setPField2('');
    setPField3('');
    setParentModalOpen(false);
  };

  const handleCreateChildTask = () => {
    if (!childTarget || !cTitle.trim()) return;
    const daysNum = Number(cDays);
    const dueAt = !Number.isNaN(daysNum) && daysNum > 0
      ? addDays(new Date(), daysNum).toISOString()
      : null;

    addTask({
      title: cTitle.trim(),
      realm: childTarget.realm,
      energy: 'deep',
      parentId: childTarget.parentId,
      courseOrClient: childTarget.parentLabel,
      taskType: cType,
      weightPct: childTarget.realm === 'university' ? Number(cWeight) || undefined : undefined,
      dueAt,
    });
    setCTitle('');
    setChildTarget(null);
  };

  const activeMeta = REALMS[tab];
  const totalRacHours = rotaractProjects.reduce((acc, r) => acc + r.hoursLogged, 0);
  const pipelineUsd = ventures
    .filter((v) => v.stage !== 'paid')
    .reduce((acc, v) => acc + v.valueUsd, 0);
  const paidUsd = ventures
    .filter((v) => v.stage === 'paid')
    .reduce((acc, v) => acc + v.valueUsd, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenTransition>
        <ApplePaySuccess
        visible={Boolean(toast)}
        label={toast?.label ?? ''}
        xp={toast?.xp}
        accent={toast?.accent}
        onDone={() => setToast(null)}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <FadeSlideIn delay={0}>
            <View style={styles.topHeader}>
              <Text style={styles.pageTitle}>Realms</Text>
              <SpringPressable
                onPress={() => setParentModalOpen(true)}
                style={[styles.newParentBtn, { backgroundColor: activeMeta.accent }]}
              >
                <Plus size={14} color={COLORS.bg} />
                <Text style={styles.newParentText}>
                  {tab === 'university'
                    ? 'MODULE'
                    : tab === 'rotaract'
                      ? 'PROJECT'
                      : tab === 'venture'
                        ? 'CLIENT'
                        : 'HABIT'}
                </Text>
              </SpringPressable>
            </View>
          </FadeSlideIn>

          {/* Segmented Switcher */}
          <View style={styles.tabRow}>
            {(['university', 'rotaract', 'venture', 'personal'] as WorkspaceTab[]).map((id) => {
              const meta = REALMS[id];
              const active = tab === id;
              return (
                <SpringPressable
                  key={id}
                  onPress={() => {
                    setTab(id);
                    setAiOutput(null);
                    setAiInput('');
                  }}
                  style={[
                    styles.tabBtn,
                    active && { backgroundColor: meta.softBg, borderColor: meta.border },
                  ]}
                >
                  <View style={[styles.tabDot, { backgroundColor: meta.accent }]} />
                  <Text style={[styles.tabLabel, active && { color: meta.accent }]} numberOfLines={1}>
                    {meta.shortLabel}
                  </Text>
                </SpringPressable>
              );
            })}
          </View>

          {/* UNIVERSITY: MODULES -> ASSIGNMENTS */}
          {tab === 'university' && (
            <FadeSlideIn delay={40} style={styles.section}>
              {uniModules.map((mod) => {
                const modTasks = tasks.filter(
                  (t) =>
                    t.realm === 'university' &&
                    (t.parentId === mod.id ||
                      t.courseOrClient?.toLowerCase().includes(mod.code.toLowerCase()))
                );
                const doneCount = modTasks.filter((t) => t.completed).length;

                return (
                  <View key={mod.id} style={styles.hierarchyCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.codeRow}>
                          <Text style={[styles.codeBadge, { color: activeMeta.accent, borderColor: activeMeta.border }]}>
                            {mod.code}
                          </Text>
                          <Text style={styles.creditText}>{mod.credits} CREDITS</Text>
                        </View>
                        <Text style={styles.cardTitle}>{mod.name}</Text>
                      </View>
                      <SpringPressable
                        onPress={() => {
                          setCType('Assignment');
                          setChildTarget({
                            realm: 'university',
                            parentId: mod.id,
                            parentLabel: `${mod.code} · ${mod.name}`,
                          });
                        }}
                        style={styles.addChildBtn}
                      >
                        <Plus size={13} color={activeMeta.accent} />
                        <Text style={[styles.addChildText, { color: activeMeta.accent }]}>Task</Text>
                      </SpringPressable>
                    </View>

                    {modTasks.length === 0 ? (
                      <Text style={styles.emptyChild}>No assignments logged under {mod.code} yet.</Text>
                    ) : (
                      <View style={styles.childList}>
                        {modTasks.map((t) => {
                          const cd = formatCountdown(t.dueAt);
                          return (
                            <SpringPressable
                              key={t.id}
                              onPress={() => toggleTask(t.id)}
                              style={styles.childRow}
                            >
                              <View
                                style={[
                                  styles.checkBox,
                                  t.completed && {
                                    backgroundColor: activeMeta.accent,
                                    borderColor: activeMeta.accent,
                                  },
                                ]}
                              >
                                {t.completed && <Check size={11} color={COLORS.bg} strokeWidth={3} />}
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.childTitle,
                                    t.completed && styles.strikethrough,
                                  ]}
                                >
                                  {t.title}
                                </Text>
                                <Text style={styles.childMeta}>
                                  {t.taskType ?? 'Task'}
                                  {t.weightPct ? ` · ${t.weightPct}% weight` : ''} · {cd.label}
                                </Text>
                              </View>
                              <SpringPressable
                                onPress={() => {
                                  setScoreInput(t.scorePct != null ? String(t.scorePct) : '85');
                                  setScoreTarget(t);
                                }}
                                style={styles.scorePill}
                              >
                                <Text style={styles.scorePillText}>
                                  {t.scorePct != null ? `${t.scorePct}%` : '+ Score'}
                                </Text>
                              </SpringPressable>
                            </SpringPressable>
                          );
                        })}
                      </View>
                    )}

                    {(() => {
                      const graded = modTasks.filter(
                        (t) => t.scorePct != null && (t.weightPct ?? 0) > 0
                      );
                      const completedWeight = graded.reduce((a, t) => a + (t.weightPct ?? 0), 0);
                      const weightedSum = graded.reduce(
                        (a, t) => a + ((t.scorePct ?? 0) * (t.weightPct ?? 0)) / 100,
                        0
                      );
                      const remaining = Math.max(0, 100 - completedWeight);
                      const neededForA =
                        remaining > 0 ? Math.round(((85 - weightedSum) / remaining) * 100) : null;

                      return (
                        <View style={styles.moduleFootRow}>
                          <Text style={styles.gradePredict}>
                            {completedWeight > 0
                              ? `Earned ${weightedSum.toFixed(1)}/${completedWeight}%${
                                  neededForA !== null
                                    ? ` · Need ${Math.max(0, neededForA)}% on rest for A`
                                    : ''
                                }`
                              : 'Tap + Score on graded work to predict GPA'}
                          </Text>
                          <Text style={styles.progressFoot}>
                            {doneCount}/{modTasks.length}
                          </Text>
                        </View>
                      );
                    })()}
                  </View>
                );
              })}
            </FadeSlideIn>
          )}

          {/* ROTARACT: PROJECTS -> DELIVERABLES & HOURS */}
          {tab === 'rotaract' && (
            <FadeSlideIn delay={40} style={styles.section}>
              <View style={styles.statBanner}>
                <Text style={[styles.statBig, { color: activeMeta.accent }]}>
                  {totalRacHours.toFixed(1)}h
                </Text>
                <Text style={styles.statDesc}>
                  Service hours across {rotaractProjects.length} projects
                </Text>
                <SpringPressable
                  onPress={() => {
                    const report = [
                      `Rotaract Service Report (${totalRacHours.toFixed(1)}h total)`,
                      ...rotaractProjects.map(
                        (p) => `- ${p.name} [${p.committee}] (${p.role}): ${p.hoursLogged}h`
                      ),
                    ].join('\n');
                    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
                      navigator.clipboard.writeText(report).catch(() => {});
                    }
                    setToast({ label: 'Service Report Copied', accent: activeMeta.accent });
                  }}
                  style={styles.addChildBtn}
                >
                  <Copy size={12} color={activeMeta.accent} />
                  <Text style={[styles.addChildText, { color: activeMeta.accent }]}>Report</Text>
                </SpringPressable>
              </View>

              {rotaractProjects.map((proj) => {
                const projTasks = tasks.filter(
                  (t) => t.realm === 'rotaract' && t.parentId === proj.id
                );
                return (
                  <View key={proj.id} style={styles.hierarchyCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.codeRow}>
                          <Text style={[styles.codeBadge, { color: activeMeta.accent, borderColor: activeMeta.border }]}>
                            {proj.committee.toUpperCase()}
                          </Text>
                          <Text style={styles.creditText}>{proj.role}</Text>
                        </View>
                        <Text style={styles.cardTitle}>{proj.name}</Text>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <SpringPressable
                          onPress={() => logRotaractHours(proj.id, 1)}
                          style={styles.hourBtn}
                        >
                          <Clock size={12} color={activeMeta.accent} />
                          <Text style={[styles.addChildText, { color: activeMeta.accent }]}>
                            +1h ({proj.hoursLogged}h)
                          </Text>
                        </SpringPressable>

                        <SpringPressable
                          onPress={() => {
                            setCType('Deliverable');
                            setChildTarget({
                              realm: 'rotaract',
                              parentId: proj.id,
                              parentLabel: proj.name,
                            });
                          }}
                          style={styles.addChildBtn}
                        >
                          <Plus size={13} color={activeMeta.accent} />
                        </SpringPressable>
                      </View>
                    </View>

                    {projTasks.length === 0 ? (
                      <Text style={styles.emptyChild}>No deliverables under this project yet.</Text>
                    ) : (
                      <View style={styles.childList}>
                        {projTasks.map((t) => (
                          <SpringPressable
                            key={t.id}
                            onPress={() => toggleTask(t.id)}
                            style={styles.childRow}
                          >
                            <View
                              style={[
                                styles.checkBox,
                                t.completed && {
                                  backgroundColor: activeMeta.accent,
                                  borderColor: activeMeta.accent,
                                },
                              ]}
                            >
                              {t.completed && <Check size={11} color={COLORS.bg} strokeWidth={3} />}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.childTitle,
                                  t.completed && styles.strikethrough,
                                ]}
                              >
                                {t.title}
                              </Text>
                              <Text style={styles.childMeta}>
                                {formatCountdown(t.dueAt).label}
                              </Text>
                            </View>
                          </SpringPressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </FadeSlideIn>
          )}

          {/* WEB VENTURE: CLIENT PROJECTS -> MILESTONES */}
          {tab === 'venture' && (
            <FadeSlideIn delay={40} style={styles.section}>
              <View style={styles.ventureStats}>
                <View style={styles.statBox}>
                  <Text style={[styles.statBig, { color: activeMeta.accent }]}>
                    ${pipelineUsd}
                  </Text>
                  <Text style={styles.statDesc}>Active Pipeline</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statBig, { color: COLORS.success }]}>${paidUsd}</Text>
                  <Text style={styles.statDesc}>Collected</Text>
                </View>
              </View>

              {ventures.map((v) => {
                const vTasks = tasks.filter(
                  (t) =>
                    t.realm === 'venture' &&
                    (t.parentId === v.id ||
                      t.courseOrClient?.toLowerCase().includes(v.clientName.toLowerCase()))
                );
                return (
                  <View key={v.id} style={styles.hierarchyCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{v.clientName}</Text>
                        <Text style={styles.creditText}>{v.projectName}</Text>
                      </View>
                      <Text style={[styles.moneyBadge, { color: activeMeta.accent }]}>
                        ${v.valueUsd}
                      </Text>
                    </View>

                    <View style={styles.ventureBar}>
                      <SpringPressable
                        onPress={() => advanceVentureStage(v.id)}
                        style={[styles.stagePill, { borderColor: activeMeta.border }]}
                      >
                        <Text style={[styles.stageText, { color: activeMeta.accent }]}>
                          STAGE: {v.stage.toUpperCase()}
                        </Text>
                        <ArrowRight size={11} color={activeMeta.accent} />
                      </SpringPressable>

                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <SpringPressable
                          onPress={() => setInvoiceProject(v)}
                          style={styles.addChildBtn}
                        >
                          <FileText size={12} color={activeMeta.accent} />
                          <Text style={[styles.addChildText, { color: activeMeta.accent }]}>
                            Invoice
                          </Text>
                        </SpringPressable>

                        <SpringPressable
                          onPress={() => {
                            setCType('Milestone');
                            setChildTarget({
                              realm: 'venture',
                              parentId: v.id,
                              parentLabel: v.clientName,
                            });
                          }}
                          style={styles.addChildBtn}
                        >
                          <Plus size={13} color={activeMeta.accent} />
                          <Text style={[styles.addChildText, { color: activeMeta.accent }]}>
                            Milestone
                          </Text>
                        </SpringPressable>
                      </View>
                    </View>

                    {vTasks.length > 0 && (
                      <View style={styles.childList}>
                        {vTasks.map((t) => (
                          <SpringPressable
                            key={t.id}
                            onPress={() => toggleTask(t.id)}
                            style={styles.childRow}
                          >
                            <View
                              style={[
                                styles.checkBox,
                                t.completed && {
                                  backgroundColor: activeMeta.accent,
                                  borderColor: activeMeta.accent,
                                },
                              ]}
                            >
                              {t.completed && <Check size={11} color={COLORS.bg} strokeWidth={3} />}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.childTitle,
                                  t.completed && styles.strikethrough,
                                ]}
                              >
                                {t.title}
                              </Text>
                              <Text style={styles.childMeta}>
                                {formatCountdown(t.dueAt).label}
                              </Text>
                            </View>
                          </SpringPressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </FadeSlideIn>
          )}

          {/* PERSONAL, GYM & HOBBIES */}
          {tab === 'personal' && (
            <FadeSlideIn delay={40} style={styles.section}>
              <View style={styles.statBanner}>
                <Text style={[styles.statBig, { color: activeMeta.accent }]}>
                  {personalHabits.reduce((a, h) => a + h.sessionsThisWeek, 0)}
                </Text>
                <Text style={styles.statDesc}>
                  Gym, reading & hobby sessions logged this week
                </Text>
              </View>

              {personalHabits.map((h) => {
                const todayStr = new Date().toISOString().slice(0, 10);
                const checkedToday = h.lastCheckedDate === todayStr;
                return (
                  <View key={h.id} style={styles.hierarchyCard}>
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.codeRow}>
                          <Text
                            style={[
                              styles.codeBadge,
                              { color: activeMeta.accent, borderColor: activeMeta.border },
                            ]}
                          >
                            {h.category.toUpperCase()}
                          </Text>
                          <Text style={styles.creditText}>
                            {h.streak}d streak · {h.sessionsThisWeek} this week
                          </Text>
                        </View>
                        <Text style={styles.cardTitle}>{h.title}</Text>
                      </View>
                      <SpringPressable
                        onPress={() => {
                          checkInHabit(h.id);
                          setToast({
                            label: `${h.category}: ${h.title}`,
                            xp: 30,
                            accent: activeMeta.accent,
                          });
                        }}
                        style={[
                          styles.addChildBtn,
                          checkedToday && {
                            backgroundColor: activeMeta.softBg,
                            borderColor: activeMeta.border,
                          },
                        ]}
                      >
                        <Check size={13} color={activeMeta.accent} />
                        <Text style={[styles.addChildText, { color: activeMeta.accent }]}>
                          {checkedToday ? 'Done +1' : 'Check In'}
                        </Text>
                      </SpringPressable>
                    </View>
                  </View>
                );
              })}
            </FadeSlideIn>
          )}

          {/* CONTEXTUAL GROQ AI TOOL */}
          <View style={[styles.aiBox, { borderColor: activeMeta.border }]}>
            <View style={styles.aiHeader}>
              <Sparkles size={14} color={activeMeta.accent} />
              <Text style={[styles.aiKicker, { color: activeMeta.accent }]}>
                {tab === 'university'
                  ? 'AI ASSIGNMENT / SYLLABUS SPLITTER'
                  : tab === 'rotaract'
                    ? 'AI MEETING NOTES EXTRACTOR'
                    : 'AI CLIENT UPDATE DRAFTER'}
              </Text>
            </View>

            <TextInput
              value={aiInput}
              onChangeText={setAiInput}
              multiline
              placeholder={
                tab === 'university'
                  ? 'Paste an assignment brief or rubric to break into milestones...'
                  : tab === 'rotaract'
                    ? 'Paste messy WhatsApp/meeting notes to extract action items...'
                    : 'Write what you shipped for a client (e.g. "Apex Studio: deployed mobile nav & booking form")...'
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.aiInput}
            />

            <View style={styles.aiActions}>
              <SpringPressable
                onPress={handleRunTool}
                disabled={aiLoading || !aiInput.trim()}
                style={[styles.aiBtn, { backgroundColor: activeMeta.accent }]}
              >
                {aiLoading ? (
                  <ActivityIndicator size="small" color={COLORS.bg} />
                ) : (
                  <Text style={styles.aiBtnText}>RUN GROQ AI</Text>
                )}
              </SpringPressable>
            </View>

            {aiOutput && (
              <View style={styles.aiResult}>
                <Text style={styles.aiResultText}>{aiOutput}</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      </ScreenTransition>

      {/* Modal: Create Module / Rotaract Project / Venture Client */}
      <Modal visible={parentModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>
                New{' '}
                {tab === 'university'
                  ? 'Module'
                  : tab === 'rotaract'
                    ? 'Rotaract Project'
                    : tab === 'venture'
                      ? 'Client Project'
                      : 'Gym / Hobby Habit'}
              </Text>
              <Pressable onPress={() => setParentModalOpen(false)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>

            <TextInput
              value={pField1}
              onChangeText={setPField1}
              placeholder={
                tab === 'university'
                  ? 'Module Code (e.g. CS305)'
                  : tab === 'rotaract'
                    ? 'Project Name (e.g. Project Green)'
                    : tab === 'venture'
                      ? 'Client Name (e.g. Nova Cafe)'
                      : 'Habit or Hobby (e.g. Upper Body Gym)'
              }
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />
            {tab !== 'personal' && (
              <TextInput
                value={pField2}
                onChangeText={setPField2}
                placeholder={
                  tab === 'university'
                    ? 'Module Name (e.g. Computer Networks)'
                    : tab === 'rotaract'
                      ? 'Your Role (e.g. Project Chair)'
                      : 'Project Scope (e.g. Next.js Booking Site)'
                }
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
            )}

            {tab === 'rotaract' ? (
              <View style={styles.chipGroup}>
                {(['Community', 'Club Service', 'PR & Media', 'Finance', 'Professional'] as RotaractCommittee[]).map(
                  (c) => (
                    <Pressable
                      key={c}
                      onPress={() => setPCommittee(c)}
                      style={[styles.selectChip, pCommittee === c && styles.selectChipActive]}
                    >
                      <Text style={styles.selectChipText}>{c}</Text>
                    </Pressable>
                  )
                )}
              </View>
            ) : tab === 'personal' ? (
              <View style={styles.chipGroup}>
                {(['Gym', 'Hobby', 'Health', 'Reading'] as HabitCategory[]).map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setPHabitCat(cat)}
                    style={[styles.selectChip, pHabitCat === cat && styles.selectChipActive]}
                  >
                    <Text style={styles.selectChipText}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <TextInput
                value={pField3}
                onChangeText={setPField3}
                keyboardType="numeric"
                placeholder={tab === 'university' ? 'Credits (e.g. 4)' : 'Project Value USD (e.g. 450)'}
                placeholderTextColor={COLORS.inkSubtle}
                style={styles.modalInput}
              />
            )}

            <SpringPressable
              onPress={handleCreateParent}
              style={[styles.createBtn, { backgroundColor: activeMeta.accent }]}
            >
              <Text style={styles.createBtnText}>CREATE</Text>
            </SpringPressable>
          </View>
        </View>
      </Modal>

      {/* Modal: Enter Grade Score */}
      <Modal visible={Boolean(scoreTarget)} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Enter Score (%)</Text>
              <Pressable onPress={() => setScoreTarget(null)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>
            <Text style={styles.creditText}>{scoreTarget?.title}</Text>
            <TextInput
              value={scoreInput}
              onChangeText={setScoreInput}
              keyboardType="numeric"
              placeholder="e.g. 88"
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />
            <SpringPressable
              onPress={() => {
                if (scoreTarget) {
                  setTaskScore(scoreTarget.id, Number(scoreInput) || 0);
                  setToast({
                    label: `Saved ${Number(scoreInput) || 0}%`,
                    accent: REALMS.university.accent,
                  });
                }
                setScoreTarget(null);
              }}
              style={[styles.createBtn, { backgroundColor: REALMS.university.accent }]}
            >
              <Text style={styles.createBtnText}>SAVE GRADE</Text>
            </SpringPressable>
          </View>
        </View>
      </Modal>

      {/* Modal: Client Invoice Preview */}
      <Modal visible={Boolean(invoiceProject)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Client Invoice</Text>
              <Pressable onPress={() => setInvoiceProject(null)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>

            {invoiceProject && (
              <View style={styles.invoiceBox}>
                <Text style={styles.invoiceNum}>
                  INV-{invoiceProject.id.slice(-4).toUpperCase()}
                </Text>
                <Text style={styles.cardTitle}>{invoiceProject.clientName}</Text>
                <Text style={styles.creditText}>{invoiceProject.projectName}</Text>
                <View style={styles.invoiceDivider} />
                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>Status</Text>
                  <Text style={styles.invoiceVal}>{invoiceProject.stage.toUpperCase()}</Text>
                </View>
                <View style={styles.invoiceRow}>
                  <Text style={styles.invoiceLabel}>Amount Due</Text>
                  <Text style={[styles.moneyBadge, { color: REALMS.venture.accent }]}>
                    ${invoiceProject.valueUsd} USD
                  </Text>
                </View>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <SpringPressable
                onPress={() => {
                  if (!invoiceProject) return;
                  const txt = `INVOICE INV-${invoiceProject.id.slice(-4).toUpperCase()}\nClient: ${invoiceProject.clientName}\nProject: ${invoiceProject.projectName}\nAmount Due: $${invoiceProject.valueUsd} USD\nStatus: ${invoiceProject.stage.toUpperCase()}`;
                  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(txt).catch(() => {});
                  }
                  setToast({ label: 'Invoice Copied', accent: REALMS.venture.accent });
                  setInvoiceProject(null);
                }}
                style={[styles.createBtn, { flex: 1, backgroundColor: REALMS.venture.accent }]}
              >
                <Text style={styles.createBtnText}>COPY INVOICE</Text>
              </SpringPressable>
              {Platform.OS === 'web' && (
                <SpringPressable
                  onPress={() => {
                    if (typeof window !== 'undefined') window.print();
                  }}
                  style={[styles.createBtn, { flex: 1, backgroundColor: COLORS.ink }]}
                >
                  <Text style={styles.createBtnText}>PRINT PDF</Text>
                </SpringPressable>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Add Child Task / Assignment / Deliverable */}
      <Modal visible={Boolean(childTarget)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>Add to {childTarget?.parentLabel}</Text>
              <Pressable onPress={() => setChildTarget(null)}>
                <X size={20} color={COLORS.inkMuted} />
              </Pressable>
            </View>

            <TextInput
              value={cTitle}
              onChangeText={setCTitle}
              placeholder="Assignment / deliverable title..."
              placeholderTextColor={COLORS.inkSubtle}
              style={styles.modalInput}
            />

            <View style={styles.chipGroup}>
              {(childTarget?.realm === 'university'
                ? ['Assignment', 'Lab', 'Exam', 'Quiz']
                : childTarget?.realm === 'rotaract'
                  ? ['Deliverable', 'Meeting', 'PR Post', 'Sponsor']
                  : ['Milestone', 'Bugfix', 'Deploy', 'Invoice']
              ).map((tp) => (
                <Pressable
                  key={tp}
                  onPress={() => setCType(tp)}
                  style={[styles.selectChip, cType === tp && styles.selectChipActive]}
                >
                  <Text style={styles.selectChipText}>{tp}</Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {childTarget?.realm === 'university' && (
                <TextInput
                  value={cWeight}
                  onChangeText={setCWeight}
                  keyboardType="numeric"
                  placeholder="Weight %"
                  placeholderTextColor={COLORS.inkSubtle}
                  style={[styles.modalInput, { flex: 1 }]}
                />
              )}
              <TextInput
                value={cDays}
                onChangeText={setCDays}
                keyboardType="numeric"
                placeholder="Due in days (e.g. 3)"
                placeholderTextColor={COLORS.inkSubtle}
                style={[styles.modalInput, { flex: 1 }]}
              />
            </View>

            <SpringPressable
              onPress={handleCreateChildTask}
              style={[styles.createBtn, { backgroundColor: activeMeta.accent }]}
            >
              <Text style={styles.createBtnText}>ADD TO {childTarget?.realm.toUpperCase()}</Text>
            </SpringPressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    paddingBottom: 40,
    alignItems: Platform.OS === 'web' ? 'center' : undefined,
  },
  container: {
    width: '100%',
    maxWidth: 740,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.displayExtra,
    fontSize: 28,
    color: COLORS.ink,
  },
  newParentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  newParentText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.bg,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  tabLabel: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  section: {
    gap: 12,
  },
  hierarchyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  codeBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  creditText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  cardTitle: {
    fontFamily: FONTS.display,
    fontSize: 17,
    color: COLORS.ink,
  },
  addChildBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hourBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addChildText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
  },
  emptyChild: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkSubtle,
  },
  childList: {
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childTitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  childMeta: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  progressFoot: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkSubtle,
  },
  moduleFootRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  gradePredict: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: REALMS.university.accent,
    flex: 1,
  },
  scorePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: REALMS.university.border,
  },
  scorePillText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    color: REALMS.university.accent,
  },
  invoiceBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  invoiceNum: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 6,
  },
  invoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceLabel: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
  },
  invoiceVal: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.ink,
  },
  statBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  ventureStats: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 2,
  },
  statBig: {
    fontFamily: FONTS.displayExtra,
    fontSize: 26,
  },
  statDesc: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    flex: 1,
  },
  moneyBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 18,
  },
  ventureBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: COLORS.bg,
  },
  stageText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10.5,
  },
  aiBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiKicker: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  aiInput: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    minHeight: 72,
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.ink,
    textAlignVertical: 'top',
  },
  aiActions: {
    flexDirection: 'row',
    gap: 10,
  },
  aiBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  aiBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.bg,
    letterSpacing: 0.6,
  },
  aiResult: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  aiResultText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.ink,
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 13, 16, 0.85)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.borderBright,
    padding: 20,
    gap: 12,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.ink,
    flex: 1,
  },
  modalInput: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.ink,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceElevated,
  },
  selectChipText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
  },
  createBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  createBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 12,
    color: COLORS.bg,
    letterSpacing: 0.8,
  },
});
