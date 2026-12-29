import { createContext } from "react";
import type { RegisteredClient } from "src/types/RegisteredClient";

export const MuseContext = createContext<RegisteredClient | null>(null);
