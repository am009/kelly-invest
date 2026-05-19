import type { OutcomeInput } from "./kelly";

export type SavedScenario = {
  id: string;
  name: string;
  outcomes: OutcomeInput[];
  createdAt: string;
  updatedAt: string;
};

type ScenarioStore = {
  version: 1;
  savedScenarios: SavedScenario[];
};

const STORAGE_KEY = "kelly-invest:scenario-store";

function isOutcomeInput(value: unknown): value is OutcomeInput {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const outcome = value as Record<string, unknown>;
  return (
    typeof outcome.label === "string" &&
    typeof outcome.probability === "number" &&
    Number.isFinite(outcome.probability) &&
    typeof outcome.returnRate === "number" &&
    Number.isFinite(outcome.returnRate)
  );
}

function isSavedScenario(value: unknown): value is SavedScenario {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const scenario = value as Record<string, unknown>;
  return (
    typeof scenario.id === "string" &&
    typeof scenario.name === "string" &&
    typeof scenario.createdAt === "string" &&
    typeof scenario.updatedAt === "string" &&
    Array.isArray(scenario.outcomes) &&
    scenario.outcomes.every(isOutcomeInput)
  );
}

function cloneOutcomes(outcomes: OutcomeInput[]) {
  return outcomes.map((item) => ({ ...item }));
}

function normalizeSavedScenarios(savedScenarios: SavedScenario[]) {
  return [...savedScenarios]
    .filter(isSavedScenario)
    .map((scenario) => ({
      ...scenario,
      outcomes: cloneOutcomes(scenario.outcomes),
    }))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function loadSavedScenarios() {
  if (typeof window === "undefined") {
    return [];
  }

  const rawValue = window.localStorage.getItem(STORAGE_KEY);
  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<ScenarioStore>;
    if (parsed.version !== 1 || !Array.isArray(parsed.savedScenarios)) {
      return [];
    }

    return normalizeSavedScenarios(parsed.savedScenarios);
  } catch {
    return [];
  }
}

export function writeSavedScenarios(savedScenarios: SavedScenario[]) {
  if (typeof window === "undefined") {
    return;
  }

  const payload: ScenarioStore = {
    version: 1,
    savedScenarios: normalizeSavedScenarios(savedScenarios),
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}
