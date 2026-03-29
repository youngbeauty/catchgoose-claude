export interface LevelConfig {
  level: number
  itemTypeCount: number
  totalItems: number
  layers: number
  density: number
  shakeLimit: number
}

export const LEVELS: LevelConfig[] = [
  { level: 1,  itemTypeCount: 3, totalItems: 9,  layers: 2, density: 0.3, shakeLimit: 5 },
  { level: 2,  itemTypeCount: 3, totalItems: 12, layers: 2, density: 0.3, shakeLimit: 5 },
  { level: 3,  itemTypeCount: 3, totalItems: 18, layers: 2, density: 0.35, shakeLimit: 5 },
  { level: 4,  itemTypeCount: 4, totalItems: 24, layers: 3, density: 0.4, shakeLimit: 4 },
  { level: 5,  itemTypeCount: 4, totalItems: 30, layers: 3, density: 0.4, shakeLimit: 4 },
  { level: 6,  itemTypeCount: 4, totalItems: 36, layers: 3, density: 0.45, shakeLimit: 4 },
  { level: 7,  itemTypeCount: 5, totalItems: 30, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 8,  itemTypeCount: 5, totalItems: 36, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 9,  itemTypeCount: 5, totalItems: 42, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 10, itemTypeCount: 5, totalItems: 45, layers: 4, density: 0.55, shakeLimit: 3 },
  { level: 11, itemTypeCount: 6, totalItems: 36, layers: 5, density: 0.55, shakeLimit: 3 },
  { level: 12, itemTypeCount: 6, totalItems: 42, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 13, itemTypeCount: 6, totalItems: 48, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 14, itemTypeCount: 6, totalItems: 51, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 15, itemTypeCount: 6, totalItems: 54, layers: 5, density: 0.65, shakeLimit: 3 },
  { level: 16, itemTypeCount: 7, totalItems: 42, layers: 6, density: 0.65, shakeLimit: 2 },
  { level: 17, itemTypeCount: 7, totalItems: 48, layers: 6, density: 0.65, shakeLimit: 2 },
  { level: 18, itemTypeCount: 7, totalItems: 54, layers: 6, density: 0.7, shakeLimit: 2 },
  { level: 19, itemTypeCount: 7, totalItems: 57, layers: 6, density: 0.7, shakeLimit: 2 },
  { level: 20, itemTypeCount: 7, totalItems: 63, layers: 6, density: 0.7, shakeLimit: 2 },
]
