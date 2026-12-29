"use client";

import type { LookModule } from "../types";
import { opens } from "./open";
import { Ground, Paper, Portrait, arrive, leave, ready, stay } from "./parts";

const look: LookModule = { ready, opens, Ground, Portrait, Paper, leave, arrive, stay };
export default look;
