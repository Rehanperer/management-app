import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Check, Sparkles } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/useAppStore';
import { runAIBriefing } from '../../src/utils/aiClient';

type WorkspaceTab = 'university' | 'rotaract' | 'venture';

export default function RealmsScreen() {
  const [tab, setTab] = useState<WorkspaceTab>('university');

  const tasks = useAppStore((s) => s.tasks);
  const ventures = useAppStore((s) => s.ventures);
  const rotaractItems = useAppStore((s) => s.rotaractItems);
  const advanceVentureStage = useAppStore((s) => s.advanceVentureStage);
  const toggleRotaractItem = useAppStore((s) => s.toggleRotaractItem);
  const addTask = useAppStore((s) => s.addTask);

  // AI Tool States
  const [aiInput, setAiInput] = useState('');
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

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

  const uniTasks = tasks.filter((t) => t.realm === 'university' && !t.completed);
  const totalRacHours = rotaractItems.reduce((acc, r) => acc + r.hoursLogged, 0);
  const pipelineUsd = ventures
    .filter((v) => v.stage !== 'paid')
    .reduce((acc, v) => acc + v.valueUsd, 0);
  const paidUsd = ventures
    .filter((v) => v.stage === 'paid')
    .reduce((acc, v) => acc + v.valueUsd, 0);

  const activeMeta = REALMS[tab];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.kicker}>DOMAIN WORKSPACES</Text>
          <Text style={styles.pageTitle}>Realms</Text>

          {/* Segmented Switcher */}
          <View style={styles.tabRow}>
            {(['university', 'rotaract', 'venture'] as WorkspaceTab[]).map((id) => {
              const meta = REALMS[id];
              const active = tab === id;
              return (
                <Pressable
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
                  <Text style={[styles.tabLabel, active && { color: meta.accent }]}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* UNIVERSITY WORKSPACE */}
          {tab === 'university' && (
            <View style={styles.section}>
              <View style={styles.statBanner}>
                <Text style={[styles.statBig, { color: activeMeta.accent }]}>
                  {uniTasks.length}
                </Text>
                <Text style={styles.statDesc}>Active assignments, labs & exam prep items</Text>
              </View>

              {uniTasks.map((t) => (
                <View key={t.id} style={styles.itemCard}>
                  <Text style={styles.itemTitle}>{t.title}</Text>
                  {t.courseOrClient && (
                    <Text style={styles.itemSub}>{t.courseOrClient}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* ROTARACT WORKSPACE */}
          {tab === 'rotaract' && (
            <View style={styles.section}>
              <View style={styles.statBanner}>
                <Text style={[styles.statBig, { color: activeMeta.accent }]}>
                  {totalRacHours.toFixed(1)}h
                </Text>
                <Text style={styles.statDesc}>Service & committee hours tracked</Text>
              </View>

              {rotaractItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => toggleRotaractItem(item.id)}
                  style={styles.itemCardRow}
                >
                  <View
                    style={[
                      styles.checkCircle,
                      item.status === 'done' && {
                        backgroundColor: activeMeta.accent,
                        borderColor: activeMeta.accent,
                      },
                    ]}
                  >
                    {item.status === 'done' && <Check size={12} color={COLORS.bg} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.itemTitle,
                        item.status === 'done' && styles.strikethrough,
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text style={styles.itemSub}>
                      {item.committee} · {item.hoursLogged}h
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* WEB VENTURE WORKSPACE */}
          {tab === 'venture' && (
            <View style={styles.section}>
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

              {ventures.map((v) => (
                <View key={v.id} style={styles.itemCard}>
                  <View style={styles.ventureTop}>
                    <View>
                      <Text style={styles.itemTitle}>{v.clientName}</Text>
                      <Text style={styles.itemSub}>{v.projectName}</Text>
                    </View>
                    <Text style={[styles.moneyBadge, { color: activeMeta.accent }]}>
                      ${v.valueUsd}
                    </Text>
                  </View>

                  <View style={styles.ventureBottom}>
                    <Text style={styles.milestoneText}>{v.nextMilestone ?? 'In progress'}</Text>
                    <Pressable
                      onPress={() => advanceVentureStage(v.id)}
                      style={[styles.stagePill, { borderColor: activeMeta.border }]}
                    >
                      <Text style={[styles.stageText, { color: activeMeta.accent }]}>
                        {v.stage.toUpperCase()}
                      </Text>
                      <ArrowRight size={11} color={activeMeta.accent} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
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
              <Pressable
                onPress={handleRunTool}
                disabled={aiLoading || !aiInput.trim()}
                style={[styles.aiBtn, { backgroundColor: activeMeta.accent }]}
              >
                {aiLoading ? (
                  <ActivityIndicator size="small" color={COLORS.bg} />
                ) : (
                  <Text style={styles.aiBtnText}>RUN GROQ AI</Text>
                )}
              </Pressable>

              {aiOutput && tab === 'university' && (
                <Pressable
                  onPress={() => {
                    addTask({
                      title: aiInput.trim().slice(0, 60),
                      realm: 'university',
                      energy: 'deep',
                      subtasks: aiOutput
                        .split('\n')
                        .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
                        .filter(Boolean)
                        .slice(0, 5),
                    });
                    setAiOutput('Added as a University task with milestones in your Command Center!');
                  }}
                  style={styles.importBtn}
                >
                  <Text style={styles.importBtnText}>+ Save to Queue</Text>
                </Pressable>
              )}
            </View>

            {aiOutput && (
              <View style={styles.aiResult}>
                <Text style={styles.aiResultText}>{aiOutput}</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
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
    marginTop: -8,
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
    gap: 10,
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
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  itemCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.borderBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  itemSub: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  ventureTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  moneyBadge: {
    fontFamily: FONTS.monoBold,
    fontSize: 16,
  },
  ventureBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  milestoneText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: COLORS.bg,
  },
  stageText: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
  },
  aiBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    marginTop: 4,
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
    alignItems: 'center',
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
  importBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderBright,
    backgroundColor: COLORS.bg,
  },
  importBtnText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.ink,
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
});
