import { packs as arrays } from './foundations-arrays.js';
import { packs as windows } from './foundations-windows.js';
import { packs as stackSearch } from './foundations-stack-search.js';
import { packs as linked } from './foundations-linked.js';
import { installLinkedExtras } from './foundations-linked-extra.js';

installLinkedExtras(linked);

export const packs = [...arrays, ...windows, ...stackSearch, ...linked];
