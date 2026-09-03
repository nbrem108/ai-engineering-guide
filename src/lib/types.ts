export type Confidence = 'low' | 'medium' | 'high';

export const confidenceOrder: Confidence[] = ['low', 'medium', 'high'];

export const confidenceLabels: Record<Confidence, string> = {
  low: 'Guessing',
  medium: 'Fairly sure',
  high: 'Certain',
};
