import type { SaveData } from './types';

const STORAGE_KEY = 'ninjago_energy_launch_save_v1';

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SaveData;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLevelResult(
  levelId: number,
  score: number,
  stars: number
): SaveData {
  const data = loadSaveData();
  const prev = data[levelId];
  data[levelId] = {
    completed: true,
    highScore: Math.max(prev?.highScore ?? 0, score),
    stars: Math.max(prev?.stars ?? 0, stars),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
  return data;
}

export function getTotalStars(data: SaveData): number {
  return Object.values(data).reduce((sum, entry) => sum + (entry.stars || 0), 0);
}

export function computeStarRating(
  score: number,
  thresholds: [number, number, number]
): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 1; // Always at least 1 star for defeating all monsters
}
