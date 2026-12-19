import type { DeepGuideEntry } from "./deepGuidesTypes";
import { DEEP_GUIDES_L12 } from "./deepGuidesL12";
import { DEEP_GUIDES_L34 } from "./deepGuidesL34";

export type { DeepGuideEntry, MechanismStep, WorkedStep, DeepFaq } from "./deepGuidesTypes";

export const DEEP_GUIDES: Record<string, DeepGuideEntry> = {
  ...DEEP_GUIDES_L12,
  ...DEEP_GUIDES_L34,
};

export function getDeepGuide(chapterId: string): DeepGuideEntry | undefined {
  return DEEP_GUIDES[chapterId];
}
