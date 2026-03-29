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

  setPhase: (phase: GamePhase) => void
  startLevel: (levelNum: number) => void
  tapItem: (itemId: string) => void
  shuffleClickable: () => void
  goToMenu: () => void
  goToLevelSelect: () => void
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

  setPhase: (phase) => set({ phase }),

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

    const newSlots = [...slots]
    const newSlotItem: SlotItem = { id: item.id, typeId: item.typeId }

    const sameTypeIndex = newSlots.findIndex(s => s !== null && s.typeId === item.typeId)
    if (sameTypeIndex !== -1) {
      let insertAt = sameTypeIndex + 1
      while (insertAt < 7 && newSlots[insertAt]?.typeId === item.typeId) {
        insertAt++
      }
      if (insertAt < 7 && newSlots[insertAt] === null) {
        newSlots[insertAt] = newSlotItem
      } else {
        const emptyIdx = newSlots.findIndex(s => s === null)
        if (emptyIdx === -1) return
        if (emptyIdx < insertAt) {
          for (let i = emptyIdx; i < insertAt - 1; i++) {
            newSlots[i] = newSlots[i + 1]
          }
          newSlots[insertAt - 1] = newSlotItem
        } else {
          for (let i = emptyIdx; i > insertAt; i--) {
            newSlots[i] = newSlots[i - 1]
          }
          newSlots[insertAt] = newSlotItem
        }
      }
    } else {
      const emptyIdx = newSlots.findIndex(s => s === null)
      if (emptyIdx === -1) return
      newSlots[emptyIdx] = newSlotItem
    }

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

function checkAndClearMatches(slots: (SlotItem | null)[]): (SlotItem | null)[] {
  const result = [...slots]
  for (let i = 0; i <= result.length - 3; i++) {
    const a = result[i]
    const b = result[i + 1]
    const c = result[i + 2]
    if (a && b && c && a.typeId === b.typeId && b.typeId === c.typeId) {
      result.splice(i, 3)
      while (result.length < 7) result.push(null)
      const compacted: (SlotItem | null)[] = result.filter(s => s !== null)
      while (compacted.length < 7) compacted.push(null)
      return compacted
    }
  }
  return result
}
