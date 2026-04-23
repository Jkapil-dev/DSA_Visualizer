import { avlDefinition } from "./avl";
import { extendedDefinitions } from "./extended";
import { heapDefinition } from "./heap";
import { redBlackDefinition } from "./redBlack";

export const visualizerRegistry = [
  avlDefinition,
  redBlackDefinition,
  heapDefinition,
  ...extendedDefinitions,
];
