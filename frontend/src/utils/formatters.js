export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hoursStr, minutesStr] = timeStr.split(':');
  const hours = parseInt(hoursStr, 10);
  const minutes = minutesStr || '00';
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${minutes} ${period}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDayLabel(day) {
  if (!day) return '';
  return day.charAt(0) + day.slice(1).toLowerCase();
}

export function getInitials(name) {
  if (!name) return 'DR';
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getSpecializationStyle(spec = '') {
  const s = spec.toLowerCase();
  if (s.includes('cardio')) return 'from-rose-500 to-teal-600';
  if (s.includes('derma')) return 'from-sky-500 to-teal-600';
  if (s.includes('pediatr')) return 'from-amber-400 to-teal-600';
  if (s.includes('neuro')) return 'from-indigo-500 to-sky-600';
  if (s.includes('ortho')) return 'from-emerald-500 to-teal-700';
  return 'from-teal-600 to-sky-500';
}

export function getTodayIso() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
