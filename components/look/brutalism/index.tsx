"use client";

import type { LookModule } from "../types";
import { Banner, Footer, Ground, Over, Paper, Portrait, arrive, leave, ready, stay } from "./parts";

const look: LookModule = { ready, Ground, Over, Banner, Footer, Portrait, Paper, leave, arrive, stay };
export default look;
