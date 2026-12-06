import type { LaptopId, MonitorId } from './layout';
import { isLive, isPresent } from './scene';
import type { Cable, DeskState } from './variants';
import { LINKS, type Link, type LinkId } from './wiring';

/**
 * What the pictures are doing in one state of a desk: which input each
 * monitor shows, and how many pictures each laptop sends. Worked out from the
 * variant's cables and wiring.ts's links, so the zooms never restate it.
 */

export interface PlacedLink {
  id: LinkId;
  link: Link;
  cable: Cable;
}

/** The variant's cables that are plugged in, in this state, with their wiring facts. */
export function presentLinks({ variant, mode }: DeskState): PlacedLink[] {
  return variant.cables.flatMap((cable) => {
    const id = cable.route.link;
    return id && isPresent(cable, mode) ? [{ id, link: LINKS[id], cable }] : [];
  });
}

/** The live link a monitor is showing, if any. */
export function selectedInput(desk: DeskState, monitor: MonitorId): PlacedLink | undefined {
  return presentLinks(desk).find(({ link, cable }) => link.to.device === monitor && isLive(cable, desk.mode));
}

/**
 * The live chain leaving a monitor's DP OUT, and whether it forwards a second
 * picture. The GW2485TC chains over DisplayPort only: fed over HDMI, it
 * mirrors its own picture out of DP OUT instead.
 */
export function chainOut(desk: DeskState, monitor: MonitorId): { placed: PlacedLink; mirrors: boolean } | undefined {
  const placed = presentLinks(desk).find(
    ({ link, cable }) => link.kind === 'dp' && link.from.device === monitor && isLive(cable, desk.mode),
  );
  if (!placed) return undefined;
  return { placed, mirrors: selectedInput(desk, monitor)?.link.kind === 'hdmi' };
}

/** How many separate pictures a laptop sends: one per monitor it feeds, plus one passed down a chain. */
export function picturesSent(desk: DeskState, laptop: LaptopId): number {
  return presentLinks(desk)
    .filter(({ link, cable }) => link.from.device === laptop && isLive(cable, desk.mode))
    .reduce((sum, { link }) => {
      const monitor = link.to.device as MonitorId;
      const chain = chainOut(desk, monitor);
      return sum + 1 + (chain && !chain.mirrors ? 1 : 0);
    }, 0);
}

/** The monitor charging a laptop, and at how many watts, if a plugged-in cable carries a charge. */
export function chargeFor(desk: DeskState, laptop: LaptopId): { monitor: MonitorId; watts: number } | undefined {
  const charging = presentLinks(desk).find(({ link }) => link.from.device === laptop && link.chargeWatts);
  if (!charging?.link.chargeWatts) return undefined;
  return { monitor: charging.link.to.device as MonitorId, watts: charging.link.chargeWatts };
}
