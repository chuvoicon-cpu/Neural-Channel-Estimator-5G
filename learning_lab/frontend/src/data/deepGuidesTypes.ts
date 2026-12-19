export interface MechanismStep {
  title: string;
  detail: string;
  ioTag: string;
}

export interface WorkedStep {
  label: string;
  latex: string;
  meaning: string;
}

export interface DeepFaq {
  q: string;
  a: string;
}

export interface DeepGuideEntry {
  chapterId: string;
  headline: string;
  problem: string;
  withoutIt: string;
  mechanism: MechanismStep[];
  workedScenario: string;
  workedSteps: WorkedStep[];
  exploreTasks: string[];
  faqs: DeepFaq[];
  repoBridge: string;
}
