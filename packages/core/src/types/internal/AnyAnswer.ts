import type { Done } from "src/types/Done";
import type { Failed } from "src/types/Failed";
import type { Running } from "src/types/Running";
import type { Stopped } from "src/types/Stopped";

export type AnyAnswer = Done<unknown> | Failed | Running | Stopped;
