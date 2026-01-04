export interface TierLimits {
  executionsPerHour: number;
  executionsPerDay: number;
}

export const TIER_LIMITS: Record<string, TierLimits> = {
  free: {
    executionsPerHour: 100,
    executionsPerDay: 1000,
  },
  pro: {
    executionsPerHour: 1000,
    executionsPerDay: 20000,
  },
  enterprise: {
    executionsPerHour: 10000,
    executionsPerDay: 500000,
  },
};

export function getTierLimits(tier: string): TierLimits {
  return TIER_LIMITS[tier] || TIER_LIMITS.free;
}
