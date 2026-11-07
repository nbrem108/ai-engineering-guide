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
  | 'UI Patterns & Design'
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
  | 'Agent Architecture'
  | 'Agentic Coding'
  | 'Agent Evaluation'
  | 'Systems Thinking'
  | 'Capacity & Performance'
  | 'Application Architecture'
  | 'Design Patterns'
  | 'LLM Inference'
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

/**
 * A role's success profile, expressed as competency areas over catalog terms.
 *
 * `basis` distinguishes a profile transcribed from a supplied role document
 * from one assembled out of how the supplied documents describe a neighboring
 * role. The UI shows the difference rather than implying an authority the
 * second kind does not have.
 */
export type SuccessProfile = {
  id: string;
  title: string;
  basis: 'profile-document' | 'inferred';
  blurb: string;
  /** The sentence the role is actually judged on. */
  successLooksLike: string;
  /** What the profile explicitly rules out. Shown as-is; it is the sharpest part. */
  notSuccess: string[];
  areas: ProfileArea[];
};

/**
 * One competency inside a profile. Areas count equally toward readiness
 * whatever their size — a role is a set of things you must be able to do, not
 * a pile of vocabulary.
 */
export type ProfileArea = {
  id: string;
  title: string;
  /** What the role document asks of you here, in its own register. */
  expectation: string;
  termIds: string[];
};
