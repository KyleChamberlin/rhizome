import type { Plan, Planner } from './model.ts';
import init, { plan_json } from './vendor/rust/rhizome_core.js';

export async function loadRustPlanner(): Promise<Planner> {
  await init();
  return (config) => JSON.parse(plan_json(JSON.stringify(config))) as Plan;
}
