import { PHYSICS_TICK_HZ } from '../contracts';

/** Tick rate the sim and its ghosts run at. */
export const SIM_TICK_HZ = PHYSICS_TICK_HZ;

/** Delivery timers look up their par on a route whose id equals the delivery id; otherwise par is this. */
export const DELIVERY_DEFAULT_PAR_SECONDS = 0;
