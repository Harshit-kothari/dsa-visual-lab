import { packs as foundations } from './packs/foundations.js';
import { packs as structures } from './packs/structures.js';
import { packs as optimization } from './packs/optimization.js';
import { packs as companyPriority } from './packs/company-priority.js';
import { packs as companyNext } from './packs/company-next.js';

export const corePacks = [...foundations, ...structures, ...optimization];
export const packs = [...corePacks, ...companyPriority, ...companyNext];
export const byId = new Map();
for (const pack of packs) {
  if (byId.has(pack.id)) throw new Error(`Duplicate problem pack: ${pack.id}`);
  byId.set(pack.id, { version: 1, ...pack });
}
export const getPack = id => byId.get(id);
