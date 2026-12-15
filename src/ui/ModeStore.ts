import { signal } from "@preact/signals";
import type { ConvertSettings, QualityPreset } from "../Quality.ts";

const STORAGE_KEY = "mode";

export enum ModeEnum {
  Simple,
  Advanced,
}

export const enum ModeText {
  Simple = "Simple mode",
  Advanced = "Advanced mode",
}

/** localStorage can be blocked (privacy settings, sandboxed frames); never crash for it. */
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Settings just won't persist
  }
}

function getInitialMode(): ModeEnum {
  const stored = readStored(STORAGE_KEY);
  return stored ? parseInt(stored, 10) : ModeEnum.Simple;
}

export const Mode = signal<ModeEnum>(getInitialMode());

Mode.subscribe((value) => {
  writeStored(STORAGE_KEY, value.toString());
});

export function toggleMode() {
  Mode.value = Mode.value === ModeEnum.Advanced ? ModeEnum.Simple : ModeEnum.Advanced;
}

export type QualityChoice = QualityPreset | "auto";
export const QUALITY_CHOICES: QualityChoice[] = ["auto", "high", "balanced", "small"];

function getInitialQuality(): QualityChoice {
  const stored = readStored("quality") as QualityChoice | null;
  return stored && QUALITY_CHOICES.includes(stored) ? stored : "auto";
}

/** Output quality preset; "auto" leaves every encoder at its default. */
export const QualityPref = signal<QualityChoice>(getInitialQuality());

QualityPref.subscribe((value) => {
  writeStored("quality", value);
});

export function currentConvertSettings(): ConvertSettings {
  return QualityPref.value === "auto" ? {} : { quality: QualityPref.value };
}

/** Prefer tools that download less, for slow or metered connections. */
export const DataSaver = signal(readStored("dataSaver") === "true");

DataSaver.subscribe((value) => {
  writeStored("dataSaver", String(value));
});
