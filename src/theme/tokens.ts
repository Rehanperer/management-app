export type RealmId = 'university' | 'rotaract' | 'venture' | 'personal';

export const COLORS = {
  bg: '#0B0D10',
  surface: '#13161C',
  surfaceElevated: '#1A1F28',
  surfaceHover: '#222834',
  border: '#232834',
  borderBright: '#343C4E',
  ink: '#F4F1EA',
  inkMuted: '#9CA3AF',
  inkSubtle: '#6B7280',
  spark: '#F59E0B',
  sparkSoft: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.14)',
} as const;

export interface RealmMeta {
  id: RealmId;
  label: string;
  shortLabel: string;
  accent: string;
  softBg: string;
  border: string;
  tagline: string;
}

export const REALMS: Record<RealmId, RealmMeta> = {
  university: {
    id: 'university',
    label: 'University',
    shortLabel: 'UNI',
    accent: '#60A5FA',
    softBg: 'rgba(96, 165, 250, 0.13)',
    border: 'rgba(96, 165, 250, 0.35)',
    tagline: 'Assignments, labs & exams',
  },
  rotaract: {
    id: 'rotaract',
    label: 'Rotaract',
    shortLabel: 'RAC',
    accent: '#FF5A36',
    softBg: 'rgba(255, 90, 54, 0.13)',
    border: 'rgba(255, 90, 54, 0.35)',
    tagline: 'Projects, events & club service',
  },
  venture: {
    id: 'venture',
    label: 'Web Venture',
    shortLabel: 'DEV',
    accent: '#C8F560',
    softBg: 'rgba(200, 245, 96, 0.13)',
    border: 'rgba(200, 245, 96, 0.35)',
    tagline: 'Clients, builds & invoices',
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    shortLabel: 'LIFE',
    accent: '#B794F4',
    softBg: 'rgba(183, 148, 244, 0.13)',
    border: 'rgba(183, 148, 244, 0.35)',
    tagline: 'Health, errands & reset',
  },
};

export const FONTS = {
  display: 'Syne_700Bold',
  displayExtra: 'Syne_800ExtraBold',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemi: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;
