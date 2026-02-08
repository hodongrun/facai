import { type ClassValue, clsx } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatScore(score: number): string {
  if (score > 0) return `+${score}`;
  return score.toString();
}

export function getScoreColor(score: number): string {
  if (score > 0) return 'text-green-500';
  if (score < 0) return 'text-red-500';
  return 'text-gray-500';
}

export function generateAvatarColor(name: string): string {
  const colors = [
    '#ef4444', // red-500
    '#f97316', // orange-500
    '#d97706', // amber-600
    '#22c55e', // green-500
    '#10b981', // emerald-500
    '#14b8a6', // teal-500
    '#0891b2', // cyan-600
    '#0ea5e9', // sky-500
    '#3b82f6', // blue-500
    '#6366f1', // indigo-500
    '#8b5cf6', // violet-500
    '#a855f7', // purple-500
    '#d946ef', // fuchsia-500
    '#ec4899', // pink-500
    '#f43f5e', // rose-500
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}
