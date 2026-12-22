import { DESIGN_CHALLENGES } from './design';
import { DESIGN_CHALLENGES_2 } from './design2';
import { DESIGN_CHALLENGES_3 } from './design3';
import { DESIGN_CHALLENGES_4 } from './design4';
import { META } from './meta';
import { PATTERN_CHALLENGES } from './patterns';
import { SYSTEM_CHALLENGES } from './systems';

const order = Object.keys(META);

export const CHALLENGES = [...PATTERN_CHALLENGES, ...SYSTEM_CHALLENGES, ...DESIGN_CHALLENGES, ...DESIGN_CHALLENGES_2, ...DESIGN_CHALLENGES_3, ...DESIGN_CHALLENGES_4].sort(
  (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
);
