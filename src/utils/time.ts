import { differenceInMinutes, format, isToday, isTomorrow } from 'date-fns';

export function formatCountdown(iso: string | null, nowMs: number = Date.now()): {
  label: string;
  isOverdue: boolean;
  isUrgent: boolean;
} {
  if (!iso) {
    return { label: 'NO DEADLINE', isOverdue: false, isUrgent: false };
  }
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) {
    return { label: 'INVALID DATE', isOverdue: false, isUrgent: false };
  }
  const diffMin = differenceInMinutes(target, new Date(nowMs));
  if (diffMin < 0) {
    const abs = Math.abs(diffMin);
    if (abs < 60) return { label: `-${abs}m OVERDUE`, isOverdue: true, isUrgent: true };
    const hrs = Math.floor(abs / 60);
    if (hrs < 48) return { label: `-${hrs}h OVERDUE`, isOverdue: true, isUrgent: true };
    return { label: `-${Math.floor(hrs / 24)}d OVERDUE`, isOverdue: true, isUrgent: true };
  }
  if (diffMin < 60) {
    return { label: `T-${String(diffMin).padStart(2, '0')}m`, isOverdue: false, isUrgent: true };
  }
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs < 24) {
    return {
      label: `T-${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`,
      isOverdue: false,
      isUrgent: hrs < 6,
    };
  }
  const days = Math.floor(hrs / 24);
  if (days <= 7) {
    return { label: `${days}d · ${format(target, 'EEE HH:mm')}`, isOverdue: false, isUrgent: false };
  }
  return { label: format(target, 'MMM d · HH:mm'), isOverdue: false, isUrgent: false };
}

export function formatFriendlyDue(iso: string | null): string {
  if (!iso) return 'Anytime';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Anytime';
  if (isToday(d)) return `Today, ${format(d, 'h:mm a')}`;
  if (isTomorrow(d)) return `Tomorrow, ${format(d, 'h:mm a')}`;
  return format(d, 'EEE, MMM d · h:mm a');
}
