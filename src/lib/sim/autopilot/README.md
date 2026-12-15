# Autopilot

The autopilot plays a route through the real sim: `@unsurf/cs-movement` physics, real collision, real triggers. Every area ships its fast line as an autopilot test, so a geometry change that breaks the line fails CI.

```ts
import { expect, it } from 'vitest';
import { EventBus, LevelSchema } from '../../src/lib/contracts';
import { GameSim, runAutopilot } from '../../src/lib/sim';
import { myAreaLevel } from '../../src/levels/my-area/level';

it('plays the fast line under par', () => {
  const level = LevelSchema.parse(myAreaLevel);
  const route = level.routes.find((r) => r.kind === 'fast-line');
  if (!route) throw new Error('no fast line');
  const sim = new GameSim(level, new EventBus());
  const result = runAutopilot(sim, route.id, { maxSeconds: 60 });
  expect(result.finished, result.log.join('\n')).toBe(true);
  expect(result.seconds).toBeLessThan(route.parSeconds);
});
```

`result.log` lists every hint that fired, with its tick, plus route, checkpoint, surf, orb, collectible and respawn events. Print it when a line fails.

## What it does on its own

- Ground: faces a point `lookahead` units ahead on the spline, holds forward, and holds jump once it is running at `bhopMinSpeed` (autobhop does the rest).
- Air: strafe sync. The view follows the velocity and it holds the strafe key on the side of the turn (left when the route bends left). That bends the velocity toward the route and gains speed. On a straight it zig-zags inside `strafeDeadband` degrees.
- Surf: faces the route and holds the strafe key that points into the ramp.
- Ladder: faces the wall and holds forward until it climbs off the top.
- Respawn: re-finds its place on the spline and carries on.

Tuning lives in `autopilot.config.ts`.

## Authoring a fast line

1. Add a spline that starts at the spawn (the route starts within 96u of point 0) and ends at the finish (128u of the last point). Gates are upright cylinders 128u tall each way.
2. Put a point at every place the line changes direction. Segments are straight; the autopilot steers at the point `lookahead` ahead, so corners get cut slightly.
3. Keep points at foot height plus a few units. Progress is measured in 3D, so a ladder is two points straight above each other.
4. Add `hints` only for what the autopilot cannot infer. A hint fires when progress along the spline reaches its point `at` (an index into the spline's points).

| Action | Effect | Use for |
| --- | --- | --- |
| `release-jump` | Stops holding jump. Wren runs instead of hopping, and ground friction bleeds speed. | Before a ladder, a precise takeoff or a narrow ledge. |
| `hold-jump` | Holds jump again (the default). | After the section that needed running. |
| `jump` | Presses jump for `jumpTicks` ticks on the next grounded tick. | A single takeoff while jump is released. |
| `duck` | Holds duck for `duckTicks` ticks. | Sliding under a low ceiling. |
| `crouch-jump` | Jumps on the next grounded tick, then ducks in the air for `crouchJumpTicks` ticks (feet rise 18u). | Ledges 58u to 75u high. |

### Route timing

Speedrun, time-trial and fast-line routes are timed from gates. Each route runs its own timer, so routes may share a start gate and several can run at once. A run finishes only after the player got 384u (`ROUTE_RESTART_DISTANCE`) from the start, so a loop route (last point on the first) works, and a route shorter than 384u never finishes.

Delivery routes are not gate-timed. They hold the par for an orb delivery: the route's `id` must equal the orb's `deliveryId`. `GameSim` throws at construction when an orb pickup has no matching delivery route. Its spline is not driven, so any spline will do.

```ts
{ id: 'parcel', kind: 'delivery', splineId: 'fast-line', parSeconds: 18 },
```

### Crouch-jump recipe

The fixture course (`tests/fixtures/fixture-course.ts`) has a 64u ledge:

```ts
{ at: 5, action: 'release-jump' }, // 600u before the ledge: stop hopping, settle to run speed
{ at: 6, action: 'crouch-jump' },  // 100u before the ledge face: jump, then duck
{ at: 7, action: 'hold-jump' },    // on top: hop again
```

Release early enough that the landing and friction bring speed down to about run speed (250 u/s). Then put the takeoff point 80u to 120u before the face, so Wren reaches it near the jump apex.

### Ladder recipe

Release jump before the ladder (a jump while gripping pushes off it). Make the ladder volume thin (4u) and flush with the wall, and run it 16u above the top floor, so the climb ends with the hull over the top edge.

### When a line fails

- It never starts: point 0 is not within 96u of where the player is.
- It falls off a surf ramp: the ramp is too short or too shallow, or the entry point is too high above the ramp face.
- It bonks a ledge: move the `crouch-jump` point, or release jump earlier.
- It finishes but over par: raise `parSeconds` only if the line is meant to be slower. Otherwise fix the geometry.
