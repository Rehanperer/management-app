import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Mic, Sparkles, ArrowUpRight } from 'lucide-react-native';
import { COLORS, FONTS, REALMS } from '../theme/tokens';
import { parseBrainDumpWithAI } from '../utils/aiClient';
import { useAppStore } from '../store/useAppStore';

const SAMPLE_PROMPTS = [
  'Finished DSA lab 2, need to send Rotaract budget by Friday 6pm, and invoice Sarah $250 tomorrow 10am',
  'Study AI quiz tonight at 9pm and deploy client portfolio on Vercel before Sunday',
];

export function BrainDumpBar() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; isError?: boolean } | null>(null);
  const applyBrainDump = useAppStore((s) => s.applyBrainDump);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const shared = [params.get('title'), params.get('text'), params.get('url')]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (shared) {
      setText(shared);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleParse = async (overrideText?: string) => {
    const input = (overrideText ?? text).trim();
    if (!input || loading) return;
    setLoading(true);
    setFeedback(null);

    try {
      const parsed = await parseBrainDumpWithAI(input);
      const { tasksAdded, logsAdded } = applyBrainDump(parsed);
      setText('');
      setFeedback({
        message: `${parsed.summary} (+${tasksAdded} tasks, +${logsAdded} shipped)`,
      });
    } catch (err) {
      setFeedback({
        message: err instanceof Error ? err.message : 'Could not reach AI parser.',
        isError: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setFeedback({ message: 'Voice input is available in Chrome/Edge/Safari web.', isError: true });
      return;
    }
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setFeedback({ message: 'Browser speech recognition not supported here.', isError: true });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SpeechRec as any)();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const transcript = event.results[0][0].transcript;
      setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.badgeRow}>
          <Sparkles size={14} color={COLORS.spark} />
          <Text style={styles.eyebrow}>AI Log</Text>
        </View>
        <Pressable
          onPress={() => setText(SAMPLE_PROMPTS[Math.floor(Math.random() * SAMPLE_PROMPTS.length)])}
        >
          <Text style={styles.trySample}>Try example</Text>
        </Pressable>
      </View>

      <View style={styles.inputBox}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Log anything messy: 'Submitted OS lab, Rotaract poster due Thu 6pm, invoice Sarah $300...'"
          placeholderTextColor={COLORS.inkSubtle}
          multiline
          style={styles.input}
          onSubmitEditing={() => handleParse()}
        />
        <View style={styles.actionsRow}>
          <Pressable
            onPress={handleVoice}
            style={[styles.iconBtn, listening && styles.iconBtnActive]}
          >
            <Mic size={16} color={listening ? COLORS.bg : COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => handleParse()}
            disabled={loading || !text.trim()}
            style={[
              styles.submitBtn,
              (!text.trim() || loading) && styles.submitBtnDisabled,
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={COLORS.bg} />
            ) : (
              <>
                <Text style={styles.submitText}>Log</Text>
                <ArrowUpRight size={15} color={COLORS.bg} />
              </>
            )}
          </Pressable>
        </View>
      </View>

      {feedback && (
        <View
          style={[
            styles.feedbackBox,
            feedback.isError ? styles.feedbackError : styles.feedbackSuccess,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              { color: feedback.isError ? COLORS.danger : REALMS.venture.accent },
            ]}
          >
            {feedback.message}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    fontFamily: FONTS.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.spark,
  },
  trySample: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
    textDecorationLine: 'underline',
  },
  inputBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  input: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.ink,
    minHeight: 54,
    textAlignVertical: 'top',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: COLORS.spark,
    borderColor: COLORS.spark,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: REALMS.venture.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitText: {
    fontFamily: FONTS.monoBold,
    fontSize: 11,
    color: COLORS.bg,
    letterSpacing: 0.6,
  },
  feedbackBox: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: REALMS.venture.softBg,
    borderColor: REALMS.venture.border,
  },
  feedbackError: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  feedbackText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 12,
  },
});
