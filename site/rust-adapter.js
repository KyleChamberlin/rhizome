import init, { plan_json } from './vendor/rust/rhizome_core.js';
export async function loadRustPlanner() {
  await init();
  return (config) => JSON.parse(plan_json(JSON.stringify(config)));
}
