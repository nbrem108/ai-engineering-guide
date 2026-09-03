export type Difficulty = 'foundation' | 'intermediate' | 'advanced' | 'field-ready';

export type FdeTrack =
  | 'Discovery'
  | 'Architecture'
  | 'Integration'
  | 'Data'
  | 'AI Systems'
  | 'Security'
  | 'Delivery'
  | 'Microservices'
  | 'Frontend';

export type Category =
  | 'APIs & Integration'
  | 'Coding Fundamentals'
  | 'Frontend Engineering'
  | 'CSS & Styling'
  | 'TypeScript'
  | 'Backend Engineering'
  | 'Microservice Infrastructure'
  | 'Systems & Architecture'
  | 'FDE Practice & Delivery'
  | 'Security & Compliance'
  | 'Databases & Data Modeling'
  | 'Testing & Code Quality'
  | 'Version Control'
  | 'Terminal & Shell'
  | 'LLMs & Prompting'
  | 'RAG & Context Engineering'
  | 'Agents & Tool Use'
  | 'Evaluation & Reliability'
  | 'MLOps & Deployment';

/**
 * An ordered walkthrough rendered as a numbered flow on the study card and
 * reused as the source of `sequence` drill questions.
 */
export type VisualExplanation = {
  title: string;
  steps: string[];
  caption: string;
};

export type Term = {
  id: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  definition: string;
  example: string;
  whyItMatters: string;
  pitfall: string;
  tags: string[];
  related: string[];
  visual?: VisualExplanation;
  fdeTrack?: FdeTrack;
  /**
   * A concrete situation described in customer/product language rather than
   * engineering language. Present only when genuinely authored — `scenario`
   * drill questions skip terms without one instead of substituting a fallback.
   */
  scenario?: string;
};

/** A curated, ordered route through the catalog. */
export type LearningPath = {
  id: string;
  title: string;
  blurb: string;
  outcome: string;
  stages: PathStage[];
};

export type PathStage = {
  title: string;
  goal: string;
  termIds: string[];
};
