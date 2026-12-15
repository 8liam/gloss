import type { CollectibleKind, EntityOf, GameEvent, LevelEntity, Vec3Tuple } from '../../contracts';
import { distance3 } from '../../../utils/math/tuple';
import { COLLECTIBLE_RADIUS } from './pickups.config';

type Collectible = { readonly entityId: string; readonly kind: CollectibleKind; readonly itemId: string; readonly position: Vec3Tuple };

export type PickupEvent = Extract<GameEvent, { type: 'orb/picked-up' | 'orb/delivered' | 'collectible/found' }>;

function toCollectible(e: LevelEntity): Collectible | null {
  switch (e.type) {
    case 'fish':
      return { entityId: e.id, kind: 'fish', itemId: e.fishId, position: e.position };
    case 'gadget':
      return { entityId: e.id, kind: 'gadget', itemId: e.gadgetId, position: e.position };
    case 'wallpaper':
      return { entityId: e.id, kind: 'wallpaper', itemId: e.wallpaperId, position: e.position };
    default:
      return null;
  }
}

/**
 * Orb deliveries and collectibles. `collected` holds entity ids the renderer
 * hides: found collectibles, and an orb pickup while its orb is carried.
 */
export class Pickups {
  readonly collected = new Set<string>();
  private readonly collectibles: Collectible[];
  private readonly orbPickups: EntityOf<'orb-pickup'>[];
  private readonly orbDropoffs: EntityOf<'orb-dropoff'>[];
  carrying: { deliveryId: string; pickupId: string; ticks: number } | null = null;
  /** Bumps whenever `collected` changes, so readers can cache a copy. */
  version = 0;

  constructor(entities: readonly LevelEntity[], alreadyFound: ReadonlySet<string>, private readonly tickRate: number) {
    this.collectibles = entities.flatMap((e) => {
      const c = toCollectible(e);
      return c ? [c] : [];
    });
    for (const c of this.collectibles) if (alreadyFound.has(c.itemId)) this.collected.add(c.entityId);
    this.orbPickups = entities.filter((e): e is EntityOf<'orb-pickup'> => e.type === 'orb-pickup');
    this.orbDropoffs = entities.filter((e): e is EntityOf<'orb-dropoff'> => e.type === 'orb-dropoff');
  }

  get deliverySeconds(): number {
    return this.carrying ? this.carrying.ticks / this.tickRate : 0;
  }

  /** Drops a carried orb: its timer stops and its pickup shows again. */
  dropCarried(): void {
    if (!this.carrying) return;
    this.collected.delete(this.carrying.pickupId);
    this.carrying = null;
    this.version++;
  }

  update(centre: Vec3Tuple): PickupEvent[] {
    const events: PickupEvent[] = [];
    for (const c of this.collectibles) {
      if (this.collected.has(c.entityId) || distance3(centre, c.position) > COLLECTIBLE_RADIUS) continue;
      this.collected.add(c.entityId);
      this.version++;
      events.push({ type: 'collectible/found', kind: c.kind, itemId: c.itemId });
    }

    const carrying = this.carrying;
    if (carrying) {
      carrying.ticks++;
      const drop = this.orbDropoffs.find((d) => d.deliveryId === carrying.deliveryId && distance3(centre, d.position) <= d.radius);
      if (drop) {
        events.push({ type: 'orb/delivered', deliveryId: carrying.deliveryId, seconds: carrying.ticks / this.tickRate });
        this.collected.delete(carrying.pickupId);
        this.carrying = null;
        this.version++;
      }
      return events;
    }
    const pickup = this.orbPickups.find((p) => distance3(centre, p.position) <= p.radius);
    if (pickup) {
      this.carrying = { deliveryId: pickup.deliveryId, pickupId: pickup.id, ticks: 0 };
      this.collected.add(pickup.id);
      this.version++;
      events.push({ type: 'orb/picked-up', deliveryId: pickup.deliveryId });
    }
    return events;
  }
}
