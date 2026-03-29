import { create } from 'zustand'
import { generateLevel, type PlacedItem } from '../logic/levelGenerator'
import { computeClickableSet } from '../logic/occlusionEngine'
import { LEVELS } from '../levels/config'

type GamePhase = 'menu' | 'level-select' | 'playing' | 'won' | 'lost'

export interface SlotItem {
  id: string
  typeId: string
}

interface GameState {
  phase: GamePhase
  currentLevel: number
  items: PlacedItem[]
  clickableIds: Set<string>
  slots: (SlotItem | null)[]
  shakesLeft: number
  completedLevels: number[]
  shakeDetectorActive: boolean

  setPhase: (phase: GamePhase) => void
  startLevel: (levelNum: number) => void
  tapItem: (itemId: string) => void
  shuffleClickable: () => void
  goToMenu: () => void
  goToLevelSelect: () => void
  setShakeDetectorActive: (active: boolean) => void
}

function loadCompletedLevels(): number[] {
  try {
    const saved = localStorage.getItem('catchgoose_completed')
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function saveCompletedLevels(levels: number[]) {
  localStorage.setItem('catchgoose_completed', JSON.stringify(levels))
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'menu',
  currentLevel: 1,
  items: [],
  clickableIds: new Set(),
  slots: Array(7).fill(null),
  shakesLeft: 0,
  completedLevels: loadCompletedLevels(),
  shakeDetectorActive: false,

  setPhase: (phase) => set({ phase }),

  setShakeDetectorActive: (active) => set({ shakeDetectorActive: active }),

  goToMenu: () => set({ phase: 'menu' }),

  goToLevelSelect: () => set({ phase: 'level-select' }),

  startLevel: (levelNum) => {
    const config = LEVELS[levelNum - 1]
    if (!config) return
    const { items } = generateLevel(config)
    const clickableIds = computeClickableSet(items)
    set({
      phase: 'playing',
      currentLevel: levelNum,
      items,
      clickableIds,
      slots: Array(7).fill(null),
      shakesLeft: config.shakeLimit,
    })
  },

  tapItem: (itemId) => {
    const { items, clickableIds, slots, phase } = get()
    if (phase !== 'playing') return
    if (!clickableIds.has(itemId)) return

    const item = items.find(i => i.id === itemId)
    if (!item) return

    const newSlotItem: SlotItem = { id: item.id, typeId: item.typeId }
    const newSlots = insertIntoSlots(slots, newSlotItem)
    if (!newSlots) return

    const slotsAfterMatch = checkAndClearMatches(newSlots)

    const newItems = items.filter(i => i.id !== itemId)
    const newClickable = computeClickableSet(newItems)

    let newPhase: GamePhase = 'playing'
    if (newItems.length === 0) {
      newPhase = 'won'
      const { completedLevels, currentLevel } = get()
      if (!completedLevels.includes(currentLevel)) {
        const updated = [...completedLevels, currentLevel]
        saveCompletedLevels(updated)
        set({ completedLevels: updated })
      }
    } else if (slotsAfterMatch.every(s => s !== null)) {
      newPhase = 'lost'
    }

    set({
      items: newItems,
      clickableIds: newClickable,
      slots: slotsAfterMatch,
      phase: newPhase,
    })
  },

  shuffleClickable: () => {
    const { items, clickableIds, shakesLeft, phase } = get()
    if (phase !== 'playing' || shakesLeft <= 0) return

    const clickableItems = items.filter(i => clickableIds.has(i.id))
    const positions = clickableItems.map(i => ({ x: i.x, z: i.z, gridX: i.gridX, gridZ: i.gridZ }))

    const shuffledPositions = [...positions]
    for (let i = shuffledPositions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffledPositions[i], shuffledPositions[j]] = [shuffledPositions[j], shuffledPositions[i]]
    }

    const newItems = items.map(item => {
      const idx = clickableItems.findIndex(ci => ci.id === item.id)
      if (idx === -1) return item
      const pos = shuffledPositions[idx]
      return { ...item, x: pos.x, z: pos.z, gridX: pos.gridX, gridZ: pos.gridZ }
    })

    const newClickable = computeClickableSet(newItems)

    set({
      items: newItems,
      clickableIds: newClickable,
      shakesLeft: shakesLeft - 1,
    })
  },
}))

/**
 * Insert a new item into the 7-slot bar.
 * If same-type items exist, insert right after the last one in the first contiguous group.
 * Otherwise, insert into the first empty slot.
 * Returns null if no empty slot available.
 */
function insertIntoSlots(
  slots: (SlotItem | null)[],
  newItem: SlotItem
): (SlotItem | null)[] | null {
  // Compact: collect all non-null items in order
  const filled = slots.filter((s): s is SlotItem => s !== null)
  if (filled.length >= 7) return null

  // Find the first contiguous group of same type
  const sameIdx = filled.findIndex(s => s.typeId === newItem.typeId)
  if (sameIdx !== -1) {
    // Find end of contiguous group
    let endIdx = sameIdx
    while (endIdx + 1 < filled.length && filled[endIdx + 1].typeId === newItem.typeId) {
      endIdx++
    }
    // Insert right after the group
    filled.splice(endIdx + 1, 0, newItem)
  } else {
    // No same type — append to end of filled items
    filled.push(newItem)
  }

  // Pad back to 7 slots
  const result: (SlotItem | null)[] = [...filled]
  while (result.length < 7) result.push(null)
  return result
}

function checkAndClearMatches(slots: (SlotItem | null)[]): (SlotItem | null)[] {
  const filled = slots.filter((s): s is SlotItem => s !== null)
  for (let i = 0; i <= filled.length - 3; i++) {
    if (filled[i].typeId === filled[i + 1].typeId && filled[i + 1].typeId === filled[i + 2].typeId) {
      filled.splice(i, 3)
      const result: (SlotItem | null)[] = [...filled]
      while (result.length < 7) result.push(null)
      return result
    }
  }
  return slots
}
