// Replays Kahiye's own scripted sample consultation (backend/src/kahiye/sample.json in the Kahiye repo):
// all text is pre-written by the Kahiye team, nothing is generated here.
import raw from "./sample.json";

export type Lang = "en" | "hi" | "bho";

export interface Turn {
  id: string;
  t: number;
  speaker_id: string;
  speaker_name: string;
  role: string;
  lang: Lang;
  original: string;
  translations: Partial<Record<Lang, string>>;
}

export interface IntakeValue {
  value: string;
  evidence: string[];
}

interface Step {
  turn: Turn;
  intake?: Record<string, IntakeValue>;
  intervention?: string;
}

export interface Sample {
  title: string;
  note: string;
  participants: { id: string; name: string; role: string; lang: Lang }[];
  steps: Step[];
  summary: {
    doctor_summary: { point: string; evidence: string[] }[];
    family_note: { lang: Lang; text: string; english: string };
  };
}

export const sample = raw as unknown as Sample;

export const LANG_NAME: Record<Lang, string> = { en: "English", hi: "हिन्दी", bho: "भोजपुरी" };

/** What a listener who reads `lang` sees for a line: the original if it's already in their language. */
export function lineIn(turn: Turn, lang: Lang): string {
  return turn.lang === lang ? turn.original : (turn.translations[lang] ?? turn.original);
}

/** The call after `shown` lines: which lines are visible, and the intake checklist so far. */
export function stateAfter(shown: number) {
  const steps = sample.steps.slice(0, Math.max(0, Math.min(shown, sample.steps.length)));
  const intake: Record<string, IntakeValue> = {};
  for (const s of steps) Object.assign(intake, s.intake ?? {});
  return {
    turns: steps.map((s) => ({ ...s.turn, intervention: s.intervention })),
    intake,
    done: steps.length === sample.steps.length,
  };
}

const LABELS: Record<string, string> = {
  chief_complaint: "Complaint",
  duration: "Duration",
  warning_signs: "Warning signs",
  medicines: "Current medicines",
  allergies: "Allergies",
};

export const intakeLabel = (key: string) =>
  LABELS[key] ?? key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Every intake field the call will fill, in the order it first appears. */
export const INTAKE_KEYS = [...new Set(sample.steps.flatMap((s) => Object.keys(s.intake ?? {})))];
