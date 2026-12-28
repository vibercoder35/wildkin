import { STARTER_IDS } from '../data/monsters';
import { MAX_OATH } from './types';
import { getDailySeed, hashString } from './seed';

/** One rotating rule applies to every Daily Spire run on a UTC date. */
export interface DailyRule {
  id: string;
  name: string;
  description: string;
}

export const DAILY_RULES: DailyRule[] = [
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    description: 'Battle gold rewards are 25% higher.',
  },
  {
    id: 'healing_springs',
    name: 'Healing Springs',
    description: 'Rest sites heal an extra 10% of max HP.',
  },
  {
    id: 'thick_hides',
    name: 'Thick Hides',
    description: 'All enemies have 10% more max HP.',
  },
  {
    id: 'rooted_start',
    name: 'Rooted Start',
    description: 'Each battle starts with 5 Block on your active wildkin.',
  },
  {
    id: 'fair_prices',
    name: 'Fair Prices',
    description: 'Shop prices are 20% lower.',
  },
];

export const DAILY_RULE_IDS: string[] = DAILY_RULES.map((rule) => rule.id);

export interface DailySetup {
  dateKey: string;
  seed: number;
  starterId: string;
  oath: number;
  rule: DailyRule;
}

/** Fixed Daily Spire setup for a UTC date: shared seed, fixed starter, Oath and rule. */
export function getDailySetup(dateKey: string, seed?: number): DailySetup {
  const resolvedSeed = seed ?? getDailySeed(new Date(`${dateKey}T00:00:00Z`)).seed;
  const starterId = STARTER_IDS[hashString(`daily-starter:${dateKey}`) % STARTER_IDS.length];
  // Daily always uses a fixed Oath. Oath II keeps the shared challenge meaningful without stacking all five ranks.
  const oath = Math.min(MAX_OATH, 2);
  const rule = DAILY_RULES[hashString(`daily-rule:${dateKey}`) % DAILY_RULES.length];
  return { dateKey, seed: resolvedSeed, starterId, oath, rule };
}

export function getDailyRule(ruleId: string | null | undefined): DailyRule | null {
  if (!ruleId) return null;
  return DAILY_RULES.find((rule) => rule.id === ruleId) ?? null;
}

export function dailyGoldMultiplier(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'golden_hour' ? 1.25 : 1;
}

/** Extra rest heal fraction added to the base rest heal. */
export function dailyRestHealBonus(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'healing_springs' ? 0.1 : 0;
}

export function dailyEnemyHpMultiplier(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'thick_hides' ? 1.1 : 1;
}

export function dailyStartBlock(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'rooted_start' ? 5 : 0;
}

/** Fraction discount (0.2 = 20% off). */
export function dailyShopDiscount(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'fair_prices' ? 0.2 : 0;
}
