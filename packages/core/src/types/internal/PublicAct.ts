import type { PublicShown } from "src/types/internal/PublicShown";
import type { AnyPublicAnswer } from "src/types/internal/AnyPublicAnswer";

/** What a mock client does next: it shows a part, or it ends. */
export type PublicAct =
  | { shown: PublicShown; answer?: undefined }
  | { shown?: undefined; answer: AnyPublicAnswer };
