import { STORY_EVENTS } from '../data/storyEvents';
import type { MysteryEventDef, RunState, StoryLead } from './types';

export { STORY_EVENTS };

/** True when an event belongs to a multi-step story chain. */
export function isStoryEvent(def: Pick<MysteryEventDef, 'story'>): boolean {
  return Boolean(def.story);
}

/** True when an event is a later step that needs an earlier choice. */
export function isStoryContinuation(
  def: Pick<MysteryEventDef, 'story' | 'requiresChoice'>,
): boolean {
  return Boolean(def.story && def.requiresChoice);
}

/** All story events in data order. */
export function getStoryEvents(): MysteryEventDef[] {
  return STORY_EVENTS;
}

/** Story events for one chain, sorted by step. */
export function getStoryChainEvents(chainId: string): MysteryEventDef[] {
  return STORY_EVENTS.filter((event) => event.story?.chainId === chainId).sort(
    (a, b) => (a.story?.step ?? 0) - (b.story?.step ?? 0),
  );
}

/**
 * Story leads the player has opened but not finished.
 *
 * A lead is active only when the player picked the exact continuing option at
 * the highest resolved step and a later step is waiting for it. Picking a
 * different option ends that chain's lead. Leads are returned in the order
 * their chain first appears in the story data.
 */
export function getActiveStoryLeads(run: Pick<RunState, 'eventChoices'>): StoryLead[] {
  const choices = run.eventChoices ?? {};
  const chains = new Map<string, MysteryEventDef[]>();

  for (const event of STORY_EVENTS) {
    const story = event.story;
    if (!story) continue;
    const list = chains.get(story.chainId) ?? [];
    list.push(event);
    chains.set(story.chainId, list);
  }

  const leads: StoryLead[] = [];
  for (const [chainId, events] of chains) {
    const steps = [...events].sort((a, b) => (a.story?.step ?? 0) - (b.story?.step ?? 0));
    let highestIndex = -1;
    for (let i = 0; i < steps.length; i += 1) {
      if (choices[steps[i].id] !== undefined) highestIndex = i;
    }
    if (highestIndex < 0 || highestIndex >= steps.length - 1) continue;

    const next = steps[highestIndex + 1];
    const requires = next.requiresChoice;
    const story = next.story;
    if (!requires || !story) continue;
    if (choices[requires.eventId] !== requires.optionId) continue;

    const first = steps[0].story;
    leads.push({
      chainId,
      chainTitle: story.chainTitle,
      nextStep: story.step,
      totalSteps: story.totalSteps,
      nextTitle: next.title,
      leadHint: story.leadHint ?? `${first?.chainTitle ?? story.chainTitle} continues at a later event stop.`,
    });
  }

  return leads;
}
