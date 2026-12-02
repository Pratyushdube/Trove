export function formatMoney(amount, currency = '₹') {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const formatted = currency === '₹'
    ? abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
    : abs.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return `${num < 0 ? '-' : ''}${currency}${formatted}`;
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMonthDay(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getCountdownInfo(dateInput, nowInput = new Date()) {
  const target = new Date(dateInput);
  const now = new Date(nowInput);
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.round((targetDay - startToday) / 86400000);

  if (diffDays < 0) {
    return {
      diffDays,
      label: `${Math.abs(diffDays)}d overdue`,
      badge: `-${Math.abs(diffDays)}d`,
      isOverdue: true,
      isToday: false,
      tone: 'danger',
    };
  }
  if (diffDays === 0) {
    return {
      diffDays: 0,
      label: 'Today',
      badge: 'TODAY',
      isOverdue: false,
      isToday: true,
      tone: 'amber',
    };
  }
  if (diffDays === 1) {
    return {
      diffDays: 1,
      label: 'Tomorrow',
      badge: 'T-1d',
      isOverdue: false,
      isToday: false,
      tone: 'amber',
    };
  }
  return {
    diffDays,
    label: `In ${diffDays} days`,
    badge: `T-${diffDays}d`,
    isOverdue: false,
    isToday: false,
    tone: diffDays <= 7 ? 'info' : 'neutral',
  };
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

export function extractDomain(url = '') {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
