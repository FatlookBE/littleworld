import type { NeighbourTalk } from "./core/neighbour-talk";
import type { Villager } from "./core/types";

const turnTicks = 6;
const maxLean = Math.PI / 20;

/** Take turns leaning towards each other, with both feet anchored. */
export function neighbourLean(
  talk: NeighbourTalk,
  speaker: Villager,
  partner: Villager,
  tick: number,
  reducedMotion: boolean,
) {
  const age = tick - talk.since;
  if (reducedMotion || age <= 0) return 0;
  const turn = Math.floor(age / turnTicks);
  const speakingId = turn % 2 === 0 ? talk.first : talk.second;
  if (speaker.id !== speakingId) return 0;
  const phase = (age % turnTicks) / turnTicks;
  const projectedDirection = Math.sign(partner.x - speaker.x - (partner.y - speaker.y));
  // A smooth lean away from rest, then back before the partner's turn.
  return projectedDirection * maxLean * Math.sin(Math.PI * phase) ** 2;
}
