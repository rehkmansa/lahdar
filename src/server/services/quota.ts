import { prisma } from "../db";
import { getTierLimits } from "../config/tiers";

export interface QuotaCheckResult {
  allowed: boolean;
  error?: string;
  remaining?: number;
}

/**
 * Check if builder has quota available for execution
 */
export async function checkQuota(
  builderId: string,
  appId: string,
  tier: string
): Promise<QuotaCheckResult> {
  const limits = getTierLimits(tier);

  // Get current hour and day periods
  const now = new Date();
  const hourlyPeriod = truncateToHour(now);
  const dailyPeriod = truncateToDay(now);

  // Check hourly quota
  const hourlyUsage = await prisma.quotaUsage.findUnique({
    where: {
      builderId_appId_period: {
        builderId,
        appId,
        period: hourlyPeriod,
      },
    },
  });

  const hourlyCount = hourlyUsage?.count || 0;
  if (hourlyCount >= limits.executionsPerHour) {
    return {
      allowed: false,
      error: `Hourly quota exceeded. Limit: ${limits.executionsPerHour}/hour. Resets at ${getNextHour(now).toISOString()}`,
    };
  }

  // Check daily quota
  const dailyUsage = await prisma.quotaUsage.findUnique({
    where: {
      builderId_appId_period: {
        builderId,
        appId,
        period: dailyPeriod,
      },
    },
  });

  const dailyCount = dailyUsage?.count || 0;
  if (dailyCount >= limits.executionsPerDay) {
    return {
      allowed: false,
      error: `Daily quota exceeded. Limit: ${limits.executionsPerDay}/day. Resets at ${getNextDay(now).toISOString()}`,
    };
  }

  // Calculate remaining quota (use the more restrictive one)
  const hourlyRemaining = limits.executionsPerHour - hourlyCount;
  const dailyRemaining = limits.executionsPerDay - dailyCount;
  const remaining = Math.min(hourlyRemaining, dailyRemaining);

  return {
    allowed: true,
    remaining,
  };
}

/**
 * Consume quota after successful execution
 */
export async function consumeQuota(builderId: string, appId: string): Promise<void> {
  const now = new Date();
  const hourlyPeriod = truncateToHour(now);
  const dailyPeriod = truncateToDay(now);

  // Increment hourly quota
  await prisma.quotaUsage.upsert({
    where: {
      builderId_appId_period: {
        builderId,
        appId,
        period: hourlyPeriod,
      },
    },
    create: {
      builderId,
      appId,
      period: hourlyPeriod,
      count: 1,
      resetAt: getNextHour(now),
    },
    update: {
      count: { increment: 1 },
    },
  });

  // Increment daily quota
  await prisma.quotaUsage.upsert({
    where: {
      builderId_appId_period: {
        builderId,
        appId,
        period: dailyPeriod,
      },
    },
    create: {
      builderId,
      appId,
      period: dailyPeriod,
      count: 1,
      resetAt: getNextDay(now),
    },
    update: {
      count: { increment: 1 },
    },
  });
}

/**
 * Get current quota usage for an app
 */
export async function getQuotaUsage(builderId: string, appId: string, tier: string) {
  const limits = getTierLimits(tier);
  const now = new Date();
  const hourlyPeriod = truncateToHour(now);
  const dailyPeriod = truncateToDay(now);

  const [hourlyUsage, dailyUsage] = await Promise.all([
    prisma.quotaUsage.findUnique({
      where: {
        builderId_appId_period: {
          builderId,
          appId,
          period: hourlyPeriod,
        },
      },
    }),
    prisma.quotaUsage.findUnique({
      where: {
        builderId_appId_period: {
          builderId,
          appId,
          period: dailyPeriod,
        },
      },
    }),
  ]);

  const hourlyCount = hourlyUsage?.count || 0;
  const dailyCount = dailyUsage?.count || 0;

  return {
    tier,
    limits,
    usage: {
      hourly: {
        used: hourlyCount,
        remaining: limits.executionsPerHour - hourlyCount,
        resetAt: getNextHour(now),
      },
      daily: {
        used: dailyCount,
        remaining: limits.executionsPerDay - dailyCount,
        resetAt: getNextDay(now),
      },
    },
  };
}

// Helper functions

function truncateToHour(date: Date): string {
  const d = new Date(date);
  d.setMinutes(0, 0, 0);
  return d.toISOString();
}

function truncateToDay(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function getNextHour(date: Date): Date {
  const next = new Date(date);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

function getNextDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  next.setDate(next.getDate() + 1);
  return next;
}
