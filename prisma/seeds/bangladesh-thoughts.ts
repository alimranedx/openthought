import {
  BANGLADESH_THOUGHTS_PART_A,
  type BangladeshSeedThought,
} from "./bangladesh-thoughts-a";
import { BANGLADESH_THOUGHTS_PART_B } from "./bangladesh-thoughts-b";

export type { BangladeshSeedThought };

export const BANGLADESH_THOUGHTS: BangladeshSeedThought[] = [
  ...BANGLADESH_THOUGHTS_PART_A,
  ...BANGLADESH_THOUGHTS_PART_B,
];
