import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { config } from './config.js';
import { RequestLog } from './logger.js';

export interface TokenStats {
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
}

export interface BackendStats {
  anthropic: TokenStats;
  zai: TokenStats;
}

export interface DailyStats {
  date: string;
  label: string;
  backends: BackendStats;
}

export interface WeeklyStats {
  weekStart: string;
  weekEnd: string;
  label: string;
  backends: BackendStats;
}

export interface SummaryStats {
  today: {
    requests: number;
    backends: BackendStats;
  };
  thisWeek: {
    requests: number;
    backends: BackendStats;
  };
  totalRequests: number;
}

export function getWeekStart(date: Date, startDay: number, startHour: number): Date {
  const d = new Date(date);
  const currentDay = d.getDay();
  const currentHour = d.getHours();

  let daysDiff = currentDay - startDay;
  if (daysDiff < 0) daysDiff += 7;
  if (daysDiff === 0 && currentHour < startHour) daysDiff = 7;

  d.setDate(d.getDate() - daysDiff);
  d.setHours(startHour, 0, 0, 0);
  return d;
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatDateLabel(date: Date): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

function emptyStats(): TokenStats {
  return { input_tokens: 0, output_tokens: 0, total_tokens: 0 };
}

function emptyBackendStats(): BackendStats {
  return {
    anthropic: emptyStats(),
    zai: emptyStats(),
  };
}

function addTokens(stats: TokenStats, log: RequestLog): void {
  stats.input_tokens += log.input_tokens;
  stats.output_tokens += log.output_tokens;
  stats.total_tokens += log.input_tokens + log.output_tokens;
}

let cachedLogs: RequestLog[] = [];
let cacheTime = 0;
const CACHE_TTL_MS = 5000;

export function readLogs(): RequestLog[] {
  const now = Date.now();
  if (now - cacheTime < CACHE_TTL_MS) return cachedLogs;

  const logFilePath = join(config.logDir, 'requests.jsonl');

  if (!existsSync(logFilePath)) {
    cachedLogs = [];
    cacheTime = now;
    return cachedLogs;
  }

  const content = readFileSync(logFilePath, 'utf8');
  const lines = content
    .trim()
    .split('\n')
    .filter((line) => line.length > 0);

  cachedLogs = lines
    .map((line) => {
      try {
        return JSON.parse(line) as RequestLog;
      } catch {
        return null;
      }
    })
    .filter((log): log is RequestLog => log !== null && log.status === 'success');

  cacheTime = now;
  return cachedLogs;
}

export function aggregateDaily(logs: RequestLog[], days: number = 14): DailyStats[] {
  const now = new Date();
  const dailyMap = new Map<string, BackendStats>();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    dailyMap.set(formatDate(date), emptyBackendStats());
  }

  for (const log of logs) {
    const logDate = new Date(log.ts);
    const dateKey = formatDate(logDate);

    if (dailyMap.has(dateKey)) {
      const dayStats = dailyMap.get(dateKey)!;
      const backendStats = dayStats[log.backend];
      addTokens(backendStats, log);
    }
  }

  return Array.from(dailyMap.entries()).map(([date, backends]) => {
    const d = new Date(date);
    return {
      date,
      label: formatDateLabel(d),
      backends,
    };
  });
}

export function aggregateWeekly(logs: RequestLog[], weeks: number = 8): WeeklyStats[] {
  const now = new Date();
  const currentWeekStart = getWeekStart(now, config.weekStartDay, config.weekStartHour);

  const weeklyMap = new Map<string, { end: Date; stats: BackendStats }>();

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(weekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    weeklyMap.set(formatDate(weekStart), {
      end: weekEnd,
      stats: emptyBackendStats(),
    });
  }

  for (const log of logs) {
    const logDate = new Date(log.ts);
    const logWeekStart = getWeekStart(logDate, config.weekStartDay, config.weekStartHour);
    const weekKey = formatDate(logWeekStart);

    if (weeklyMap.has(weekKey)) {
      const weekData = weeklyMap.get(weekKey)!;
      const backendStats = weekData.stats[log.backend];
      addTokens(backendStats, log);
    }
  }

  return Array.from(weeklyMap.entries()).map(([weekStart, { end, stats }]) => {
    const startDate = new Date(weekStart);
    const endDate = new Date(end);
    endDate.setDate(endDate.getDate() - 1);

    return {
      weekStart,
      weekEnd: formatDate(endDate),
      label: `${formatDateLabel(startDate)} - ${formatDateLabel(endDate)}`,
      backends: stats,
    };
  });
}

export function getSummary(logs: RequestLog[]): SummaryStats {
  const now = new Date();
  const today = formatDate(now);
  const currentWeekStart = getWeekStart(now, config.weekStartDay, config.weekStartHour);

  const todayStats = emptyBackendStats();
  const weekStats = emptyBackendStats();
  let todayRequests = 0;
  let weekRequests = 0;

  for (const log of logs) {
    const logDate = new Date(log.ts);
    const logDateStr = formatDate(logDate);

    if (logDateStr === today) {
      todayRequests++;
      addTokens(todayStats[log.backend], log);
    }

    if (logDate >= currentWeekStart) {
      weekRequests++;
      addTokens(weekStats[log.backend], log);
    }
  }

  return {
    today: {
      requests: todayRequests,
      backends: todayStats,
    },
    thisWeek: {
      requests: weekRequests,
      backends: weekStats,
    },
    totalRequests: logs.length,
  };
}
