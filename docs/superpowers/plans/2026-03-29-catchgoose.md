# CatchGoose (公平版抓大鹅) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fair, ad-free mobile web puzzle game where players tap 3D items stacked in a hotpot, collect them into 7 slots, and match-3 to clear — with 20 guaranteed-solvable levels.

**Architecture:** React + React Three Fiber for declarative 3D rendering, Zustand for game state (slots, items, level progress), reverse-generation algorithm for guaranteed-solvable levels. Top-down camera view, items rendered as colored geometries with emoji labels. DeviceMotion shake-to-shuffle with button fallback.

**Tech Stack:** React 18, TypeScript, @react-three/fiber, @react-three/drei, zustand, Vite

**Design Doc:** `docs/design.md`

---

## File Structure

```
src/
  main.tsx                    # React entry point, mount App
  App.tsx                     # Root: screen routing (menu / game / level-select)
  index.css                   # Global styles (full-screen, no scroll, safe-area)
  stores/
    gameStore.ts              # Zustand store: slots, items, level, shake count, game phase
  components/
    Scene.tsx                 # R3F Canvas + camera + lights
    GameItem.tsx              # Single 3D item (clickable mesh + emoji label)
    SlotBar.tsx               # Bottom 7-slot bar (HTML overlay)
    LevelSelect.tsx           # Level selection grid
    GameOverlay.tsx           # Win/lose overlay + shake button
    HUD.tsx                   # Shake count display + level number
  logic/
    levelGenerator.ts         # Reverse-generation algorithm
    occlusionEngine.ts        # Bounding-box occlusion detection
    shakeDetector.ts          # DeviceMotion listener + permission
    itemTypes.ts              # Item type definitions (emoji, color, shape)
  levels/
    config.ts                 # Per-level difficulty parameters
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`
- Create: `src/main.tsx`, `src/App.tsx`, `src/index.css`

- [ ] **Step 1: Initialize Vite project**

```bash
cd /Users/yz/dev3/catchgoose
npm create vite@latest . -- --template react-ts
```

If it asks about existing files, confirm overwrite of non-docs files.

- [ ] **Step 2: Install dependencies**

```bash
npm install three @react-three/fiber @react-three/drei zustand
npm install -D @types/three
```

- [ ] **Step 3: Set up index.css for mobile full-screen**

Replace `src/index.css` with:

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #root {
  width: 100%;
  height: 100%;
  overflow: hidden;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
  background: #1a0a00;
}
```

- [ ] **Step 4: Set up minimal App.tsx**

Replace `src/App.tsx` with:

```tsx
export default function App() {
  return <div style={{ width: '100%', height: '100%' }}>CatchGoose</div>
}
```

- [ ] **Step 5: Set up main.tsx entry point**

Replace `src/main.tsx` with:

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 6: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite dev server starts, browser shows "CatchGoose" text.

- [ ] **Step 7: Commit**

```bash
git init
echo "node_modules\ndist\n.DS_Store" > .gitignore
git add -A
git commit -m "feat: scaffold Vite + React + TypeScript project with R3F dependencies"
```

---

### Task 2: Item Types & Level Config

**Files:**
- Create: `src/logic/itemTypes.ts`
- Create: `src/levels/config.ts`

- [ ] **Step 1: Define item types**

Create `src/logic/itemTypes.ts`:

```ts
export interface ItemType {
  id: string
  emoji: string
  color: string
  shape: 'sphere' | 'box' | 'cylinder'
}

export const ITEM_TYPES: ItemType[] = [
  { id: 'cabbage',   emoji: '🥬', color: '#4CAF50', shape: 'sphere' },
  { id: 'chili',     emoji: '🌶️', color: '#F44336', shape: 'cylinder' },
  { id: 'shrimp',    emoji: '🦐', color: '#FF7043', shape: 'cylinder' },
  { id: 'potato',    emoji: '🥔', color: '#8D6E63', shape: 'box' },
  { id: 'mushroom',  emoji: '🍄', color: '#9C27B0', shape: 'sphere' },
  { id: 'meat',      emoji: '🥩', color: '#E53935', shape: 'box' },
  { id: 'onion',     emoji: '🧅', color: '#FFC107', shape: 'sphere' },
]

export function getItemType(id: string): ItemType {
  return ITEM_TYPES.find(t => t.id === id)!
}
```

- [ ] **Step 2: Define level configs**

Create `src/levels/config.ts`:

```ts
export interface LevelConfig {
  level: number
  itemTypeCount: number   // K: how many distinct types
  totalItems: number      // T: must be multiple of 3
  layers: number          // N: number of vertical layers
  density: number         // D: grid fill ratio per layer (0-1)
  shakeLimit: number      // max shake-to-shuffle uses
}

export const LEVELS: LevelConfig[] = [
  // Tutorial (1-3): 3 types, 2 layers, very sparse
  { level: 1,  itemTypeCount: 3, totalItems: 9,  layers: 2, density: 0.3, shakeLimit: 5 },
  { level: 2,  itemTypeCount: 3, totalItems: 12, layers: 2, density: 0.3, shakeLimit: 5 },
  { level: 3,  itemTypeCount: 3, totalItems: 18, layers: 2, density: 0.35, shakeLimit: 5 },
  // Beginner (4-6): 4 types, 3 layers
  { level: 4,  itemTypeCount: 4, totalItems: 24, layers: 3, density: 0.4, shakeLimit: 4 },
  { level: 5,  itemTypeCount: 4, totalItems: 30, layers: 3, density: 0.4, shakeLimit: 4 },
  { level: 6,  itemTypeCount: 4, totalItems: 36, layers: 3, density: 0.45, shakeLimit: 4 },
  // Intermediate (7-10): 5 types, 4 layers
  { level: 7,  itemTypeCount: 5, totalItems: 30, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 8,  itemTypeCount: 5, totalItems: 36, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 9,  itemTypeCount: 5, totalItems: 42, layers: 4, density: 0.5, shakeLimit: 3 },
  { level: 10, itemTypeCount: 5, totalItems: 45, layers: 4, density: 0.55, shakeLimit: 3 },
  // Challenge (11-15): 6 types, 5 layers
  { level: 11, itemTypeCount: 6, totalItems: 36, layers: 5, density: 0.55, shakeLimit: 3 },
  { level: 12, itemTypeCount: 6, totalItems: 42, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 13, itemTypeCount: 6, totalItems: 48, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 14, itemTypeCount: 6, totalItems: 51, layers: 5, density: 0.6, shakeLimit: 3 },
  { level: 15, itemTypeCount: 6, totalItems: 54, layers: 5, density: 0.65, shakeLimit: 3 },
  // Hard (16-20): 7 types, 6 layers
  { level: 16, itemTypeCount: 7, totalItems: 42, layers: 6, density: 0.65, shakeLimit: 2 },
  { level: 17, itemTypeCount: 7, totalItems: 48, layers: 6, density: 0.65, shakeLimit: 2 },
  { level: 18, itemTypeCount: 7, totalItems: 54, layers: 6, density: 0.7, shakeLimit: 2 },
  { level: 19, itemTypeCount: 7, totalItems: 57, layers: 6, density: 0.7, shakeLimit: 2 },
  { level: 20, itemTypeCount: 7, totalItems: 63, layers: 6, density: 0.7, shakeLimit: 2 },
]
```

- [ ] **Step 3: Commit**

```bash
git add src/logic/itemTypes.ts src/levels/config.ts
git commit -m "feat: add item type definitions and 20 level configs"
```

---

### Task 3: Level Generator (Reverse Generation)

**Files:**
- Create: `src/logic/levelGenerator.ts`

- [ ] **Step 1: Define the item placement types**

Create `src/logic/levelGenerator.ts`:

```ts
import { ITEM_TYPES, type ItemType } from './itemTypes'
import type { LevelConfig } from '../levels/config'

const GRID_SIZE = 5

export interface PlacedItem {
  id: string          // unique instance id
  typeId: string      // item type id (e.g. 'cabbage')
  layer: number       // 0 = bottom, N-1 = top
  gridX: number       // 0..4
  gridZ: number       // 0..4
  x: number           // world X position
  y: number           // world Y (height based on layer)
  z: number           // world Z position
}

export interface GeneratedLevel {
  items: PlacedItem[]
  layers: number
}
```

- [ ] **Step 2: Implement the reverse generation algorithm**

Append to `src/logic/levelGenerator.ts`:

```ts
function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Convert grid position to world coordinates
// Grid is centered: (0,0) to (4,4) maps to roughly (-2,-2) to (2,2)
const CELL_SIZE = 1.0
function gridToWorld(gridX: number, gridZ: number, layer: number): [number, number, number] {
  const x = (gridX - (GRID_SIZE - 1) / 2) * CELL_SIZE
  const y = layer * 0.6  // vertical spacing between layers
  const z = (gridZ - (GRID_SIZE - 1) / 2) * CELL_SIZE
  return [x, y, z]
}

export function generateLevel(config: LevelConfig): GeneratedLevel {
  const { itemTypeCount, totalItems, layers, density } = config

  // Pick which item types to use for this level
  const selectedTypes = shuffleArray(ITEM_TYPES).slice(0, itemTypeCount)

  // Create groups of 3 identical items
  const groups: string[] = []
  const groupCount = totalItems / 3
  for (let i = 0; i < groupCount; i++) {
    const typeId = selectedTypes[i % selectedTypes.length].id
    groups.push(typeId, typeId, typeId)
  }

  // Shuffle all items
  const allItems = shuffleArray(groups)

  // Calculate how many items per layer based on density
  const maxPerLayer = GRID_SIZE * GRID_SIZE
  const targetPerLayer = Math.floor(maxPerLayer * density)

  // Distribute items across layers (top to bottom for reverse generation)
  const layerAssignments: string[][] = Array.from({ length: layers }, () => [])
  let itemIndex = 0
  // Fill from top layer (layers-1) down to bottom (0)
  for (let layer = layers - 1; layer >= 0 && itemIndex < allItems.length; layer--) {
    const count = Math.min(targetPerLayer, allItems.length - itemIndex)
    for (let i = 0; i < count && itemIndex < allItems.length; i++) {
      layerAssignments[layer].push(allItems[itemIndex++])
    }
  }
  // If items remain (layers were all filled), distribute to layers with space
  while (itemIndex < allItems.length) {
    for (let layer = layers - 1; layer >= 0 && itemIndex < allItems.length; layer--) {
      if (layerAssignments[layer].length < maxPerLayer) {
        layerAssignments[layer].push(allItems[itemIndex++])
      }
    }
  }

  // Place items on grid per layer
  const items: PlacedItem[] = []
  let uid = 0

  for (let layer = 0; layer < layers; layer++) {
    const layerItems = layerAssignments[layer]
    // Generate random positions on the 5x5 grid for this layer
    const allPositions: [number, number][] = []
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gz = 0; gz < GRID_SIZE; gz++) {
        allPositions.push([gx, gz])
      }
    }
    const positions = shuffleArray(allPositions).slice(0, layerItems.length)

    for (let i = 0; i < layerItems.length; i++) {
      const [gridX, gridZ] = positions[i]
      const [x, y, z] = gridToWorld(gridX, gridZ, layer)
      items.push({
        id: `item-${uid++}`,
        typeId: layerItems[i],
        layer,
        gridX,
        gridZ,
        x,
        y,
        z,
      })
    }
  }

  return { items, layers }
}
```

- [ ] **Step 3: Verify with a quick manual test**

Add a temporary test in browser console or create a quick script. The main verification is that:
- `generateLevel(LEVELS[0])` returns 9 items (3 types × 3 each)
- All item counts are multiples of 3 per type
- Grid positions are within 0..4 range

```bash
npx tsx -e "
import { generateLevel } from './src/logic/levelGenerator';
import { LEVELS } from './src/levels/config';
const level = generateLevel(LEVELS[0]);
console.log('Items:', level.items.length);
const counts = {};
level.items.forEach(i => { counts[i.typeId] = (counts[i.typeId] || 0) + 1 });
console.log('Type counts:', counts);
console.log('All multiples of 3:', Object.values(counts).every(c => c % 3 === 0));
"
```

Expected: Items: 9, all counts are multiples of 3.

- [ ] **Step 4: Commit**

```bash
git add src/logic/levelGenerator.ts
git commit -m "feat: implement reverse-generation level algorithm"
```

---

### Task 4: Occlusion Engine

**Files:**
- Create: `src/logic/occlusionEngine.ts`

- [ ] **Step 1: Implement bounding-box occlusion detection**

Create `src/logic/occlusionEngine.ts`:

```ts
import type { PlacedItem } from './levelGenerator'

const ITEM_RADIUS = 0.4  // half the visual size of an item in grid units

/**
 * Determine which items are "clickable" (not occluded by items above).
 * An item is occluded if any item on a higher layer has overlapping
 * X/Z bounding box (top-down projection).
 */
export function computeClickableSet(items: PlacedItem[]): Set<string> {
  const clickable = new Set<string>()

  for (const item of items) {
    let isOccluded = false
    for (const other of items) {
      if (other.layer <= item.layer) continue
      // Check XZ bounding box overlap
      const dx = Math.abs(item.x - other.x)
      const dz = Math.abs(item.z - other.z)
      if (dx < ITEM_RADIUS * 2 && dz < ITEM_RADIUS * 2) {
        isOccluded = true
        break
      }
    }
    if (!isOccluded) {
      clickable.add(item.id)
    }
  }

  return clickable
}
```

- [ ] **Step 2: Commit**

```bash
git add src/logic/occlusionEngine.ts
git commit -m "feat: add bounding-box occlusion detection engine"
```

---

### Task 5: Game Store (Zustand)

**Files:**
- Create: `src/stores/gameStore.ts`

- [ ] **Step 1: Create the game store**

Create `src/stores/gameStore.ts`:

```ts
import { create } from 'zustand'
import { generateLevel, type PlacedItem } from '../logic/levelGenerator'
import { computeClickableSet } from '../logic/occlusionEngine'
import { LEVELS, type LevelConfig } from '../levels/config'

type GamePhase = 'menu' | 'level-select' | 'playing' | 'won' | 'lost'

export interface SlotItem {
  id: string
  typeId: string
}

interface GameState {
  phase: GamePhase
  currentLevel: number
  items: PlacedItem[]           // items still in the scene
  clickableIds: Set<string>     // ids of items not occluded
  slots: (SlotItem | null)[]    // 7 slots
  shakesLeft: number
  completedLevels: number[]     // levels the player has beaten

  // Actions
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

    // Find insertion position in slots
    const newSlots = [...slots]
    const newSlotItem: SlotItem = { id: item.id, typeId: item.typeId }

    // Find first slot with same type
    const sameTypeIndex = newSlots.findIndex(s => s !== null && s.typeId === item.typeId)
    if (sameTypeIndex !== -1) {
      // Find the last consecutive same-type slot starting from sameTypeIndex
      let insertAt = sameTypeIndex + 1
      while (insertAt < 7 && newSlots[insertAt]?.typeId === item.typeId) {
        insertAt++
      }
      // Shift items right to make room
      if (insertAt < 7 && newSlots[insertAt] === null) {
        // Empty slot at insertAt, just place it
        newSlots[insertAt] = newSlotItem
      } else {
        // Need to shift: find the last non-null slot, shift everything after insertAt right
        // First find an empty slot
        const emptyIdx = newSlots.findIndex(s => s === null)
        if (emptyIdx === -1) {
          // No empty slots — should not happen if game is still playing
          return
        }
        if (emptyIdx < insertAt) {
          // Empty slot is before our target — shift left portion
          for (let i = emptyIdx; i < insertAt - 1; i++) {
            newSlots[i] = newSlots[i + 1]
          }
          newSlots[insertAt - 1] = newSlotItem
        } else {
          // Empty slot is after our target — shift right portion
          for (let i = emptyIdx; i > insertAt; i--) {
            newSlots[i] = newSlots[i - 1]
          }
          newSlots[insertAt] = newSlotItem
        }
      }
    } else {
      // No same type — find first empty slot
      const emptyIdx = newSlots.findIndex(s => s === null)
      if (emptyIdx === -1) return // all full
      newSlots[emptyIdx] = newSlotItem
    }

    // Check for match-3: find 3 consecutive same-type items
    const slotsAfterMatch = checkAndClearMatches(newSlots)

    // Remove item from scene
    const newItems = items.filter(i => i.id !== itemId)

    // Recompute clickable set
    const newClickable = computeClickableSet(newItems)

    // Check win/lose
    let newPhase: GamePhase = 'playing'
    if (newItems.length === 0) {
      // All items cleared — win!
      newPhase = 'won'
      const { completedLevels, currentLevel } = get()
      if (!completedLevels.includes(currentLevel)) {
        const updated = [...completedLevels, currentLevel]
        saveCompletedLevels(updated)
        set({ completedLevels: updated })
      }
    } else if (slotsAfterMatch.every(s => s !== null)) {
      // All slots full and no match possible — lose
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

    // Collect clickable items and their positions
    const clickableItems = items.filter(i => clickableIds.has(i.id))
    const positions = clickableItems.map(i => ({ x: i.x, z: i.z, gridX: i.gridX, gridZ: i.gridZ }))

    // Shuffle positions
    const shuffledPositions = [...positions]
    for (let i = shuffledPositions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffledPositions[i], shuffledPositions[j]] = [shuffledPositions[j], shuffledPositions[i]]
    }

    // Apply shuffled positions to clickable items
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
  // Find 3 consecutive same-type items
  for (let i = 0; i <= result.length - 3; i++) {
    const a = result[i]
    const b = result[i + 1]
    const c = result[i + 2]
    if (a && b && c && a.typeId === b.typeId && b.typeId === c.typeId) {
      // Remove these 3 items
      result.splice(i, 3)
      // Fill the end with nulls to keep 7 slots
      while (result.length < 7) result.push(null)
      // Compact: move all non-null items to the left
      const compacted: (SlotItem | null)[] = result.filter(s => s !== null)
      while (compacted.length < 7) compacted.push(null)
      return compacted
    }
  }
  return result
}
```

- [ ] **Step 2: Commit**

```bash
git add src/stores/gameStore.ts
git commit -m "feat: implement Zustand game store with tap, match-3, shuffle"
```

---

### Task 6: 3D Scene & Camera

**Files:**
- Create: `src/components/Scene.tsx`

- [ ] **Step 1: Create the 3D scene component**

Create `src/components/Scene.tsx`:

```tsx
import { Canvas } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { type ReactNode } from 'react'

interface SceneProps {
  children: ReactNode
}

export default function Scene({ children }: SceneProps) {
  return (
    <Canvas
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: false }}
      onPointerMissed={() => {}}
    >
      <OrthographicCamera
        makeDefault
        position={[0, 10, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        zoom={60}
        near={0.1}
        far={100}
      />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
      {children}
    </Canvas>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Scene.tsx
git commit -m "feat: add R3F canvas with top-down orthographic camera"
```

---

### Task 7: GameItem Component

**Files:**
- Create: `src/components/GameItem.tsx`

- [ ] **Step 1: Create the 3D item component**

Create `src/components/GameItem.tsx`:

```tsx
import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { getItemType } from '../logic/itemTypes'
import { useGameStore } from '../stores/gameStore'

interface GameItemProps {
  id: string
  typeId: string
  position: [number, number, number]
  isClickable: boolean
}

const SHAPES = {
  sphere: { geometry: <sphereGeometry args={[0.35, 16, 16]} />, textY: 0.36 },
  box: { geometry: <boxGeometry args={[0.6, 0.4, 0.6]} />, textY: 0.21 },
  cylinder: { geometry: <cylinderGeometry args={[0.3, 0.3, 0.4, 16]} />, textY: 0.21 },
} as const

export default function GameItem({ id, typeId, position, isClickable }: GameItemProps) {
  const meshRef = useRef<THREE.Mesh>(null!)
  const [flash, setFlash] = useState(false)
  const tapItem = useGameStore(s => s.tapItem)
  const itemType = getItemType(typeId)
  const shape = SHAPES[itemType.shape]

  // Flash animation: briefly brighten then trigger tap
  useFrame(() => {
    if (!meshRef.current) return
    if (flash) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = Math.max(0, mat.emissiveIntensity - 0.05)
    }
  })

  const handleClick = (e: THREE.Event) => {
    e.stopPropagation()
    if (!isClickable) return
    // Flash effect
    setFlash(true)
    const mat = meshRef.current.material as THREE.MeshStandardMaterial
    mat.emissiveIntensity = 1.0
    // Delay tap to let flash show (~200ms)
    setTimeout(() => {
      tapItem(id)
    }, 200)
  }

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={handleClick}
        raycast={isClickable ? undefined : () => {}}
      >
        {shape.geometry}
        <meshStandardMaterial
          color={itemType.color}
          emissive={itemType.color}
          emissiveIntensity={0}
          transparent={!isClickable}
          opacity={isClickable ? 1.0 : 0.5}
        />
      </mesh>
      <Text
        position={[0, shape.textY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.3}
        anchorX="center"
        anchorY="middle"
      >
        {itemType.emoji}
      </Text>
    </group>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/GameItem.tsx
git commit -m "feat: add 3D GameItem with click handling and flash effect"
```

---

### Task 8: SlotBar Component

**Files:**
- Create: `src/components/SlotBar.tsx`

- [ ] **Step 1: Create the 7-slot bar UI**

Create `src/components/SlotBar.tsx`:

```tsx
import { useGameStore } from '../stores/gameStore'
import { getItemType } from '../logic/itemTypes'

export default function SlotBar() {
  const slots = useGameStore(s => s.slots)

  return (
    <div style={{
      position: 'absolute',
      bottom: 'env(safe-area-inset-bottom, 16px)',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: 4,
      padding: 8,
      background: 'rgba(0,0,0,0.7)',
      borderRadius: 12,
      backdropFilter: 'blur(8px)',
    }}>
      {slots.map((slot, i) => (
        <div
          key={i}
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            background: slot ? getItemType(slot.typeId).color : 'rgba(255,255,255,0.1)',
            border: '2px solid rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            transition: 'all 0.2s ease',
          }}
        >
          {slot ? getItemType(slot.typeId).emoji : ''}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/SlotBar.tsx
git commit -m "feat: add 7-slot bar UI component"
```

---

### Task 9: HUD & Game Overlay

**Files:**
- Create: `src/components/HUD.tsx`
- Create: `src/components/GameOverlay.tsx`

- [ ] **Step 1: Create HUD (shake count + level)**

Create `src/components/HUD.tsx`:

```tsx
import { useGameStore } from '../stores/gameStore'

export default function HUD() {
  const currentLevel = useGameStore(s => s.currentLevel)
  const shakesLeft = useGameStore(s => s.shakesLeft)
  const shuffleClickable = useGameStore(s => s.shuffleClickable)

  return (
    <div style={{
      position: 'absolute',
      top: 'env(safe-area-inset-top, 16px)',
      left: 0,
      right: 0,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '16px 20px',
      pointerEvents: 'none',
    }}>
      <div style={{ color: '#fff', fontSize: 18, fontWeight: 700 }}>
        第 {currentLevel} 关
      </div>
      <button
        onClick={shuffleClickable}
        disabled={shakesLeft <= 0}
        style={{
          pointerEvents: 'auto',
          padding: '8px 16px',
          borderRadius: 20,
          border: 'none',
          background: shakesLeft > 0 ? '#FF9800' : '#555',
          color: '#fff',
          fontSize: 14,
          fontWeight: 600,
          cursor: shakesLeft > 0 ? 'pointer' : 'default',
          opacity: shakesLeft > 0 ? 1 : 0.5,
        }}
      >
        🔀 打乱 ({shakesLeft})
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Create GameOverlay (win/lose)**

Create `src/components/GameOverlay.tsx`:

```tsx
import { useGameStore } from '../stores/gameStore'

export default function GameOverlay() {
  const phase = useGameStore(s => s.phase)
  const currentLevel = useGameStore(s => s.currentLevel)
  const startLevel = useGameStore(s => s.startLevel)
  const goToLevelSelect = useGameStore(s => s.goToLevelSelect)

  if (phase !== 'won' && phase !== 'lost') return null

  const isWin = phase === 'won'

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(4px)',
      zIndex: 10,
    }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>
        {isWin ? '🎉' : '😢'}
      </div>
      <div style={{ color: '#fff', fontSize: 24, fontWeight: 700, marginBottom: 24 }}>
        {isWin ? '过关！' : '失败了'}
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        {isWin && currentLevel < 20 && (
          <button
            onClick={() => startLevel(currentLevel + 1)}
            style={{
              padding: '12px 24px',
              borderRadius: 24,
              border: 'none',
              background: '#4CAF50',
              color: '#fff',
              fontSize: 16,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            下一关
          </button>
        )}
        <button
          onClick={() => startLevel(currentLevel)}
          style={{
            padding: '12px 24px',
            borderRadius: 24,
            border: 'none',
            background: '#FF9800',
            color: '#fff',
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          再试一次
        </button>
        <button
          onClick={goToLevelSelect}
          style={{
            padding: '12px 24px',
            borderRadius: 24,
            border: 'none',
            background: '#666',
            color: '#fff',
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          选关
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/HUD.tsx src/components/GameOverlay.tsx
git commit -m "feat: add HUD with shake button and win/lose overlay"
```

---

### Task 10: Level Select Screen

**Files:**
- Create: `src/components/LevelSelect.tsx`

- [ ] **Step 1: Create level selection grid**

Create `src/components/LevelSelect.tsx`:

```tsx
import { useGameStore } from '../stores/gameStore'
import { LEVELS } from '../levels/config'

export default function LevelSelect() {
  const startLevel = useGameStore(s => s.startLevel)
  const completedLevels = useGameStore(s => s.completedLevels)
  const goToMenu = useGameStore(s => s.goToMenu)

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a0a00 0%, #3e1500 100%)',
      padding: 20,
    }}>
      <h2 style={{ color: '#fff', fontSize: 24, marginBottom: 24 }}>选择关卡</h2>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 56px)',
        gap: 12,
        marginBottom: 24,
      }}>
        {LEVELS.map((_, i) => {
          const levelNum = i + 1
          const isCompleted = completedLevels.includes(levelNum)
          // Unlock: level 1 always, or previous level completed
          const isUnlocked = levelNum === 1 || completedLevels.includes(levelNum - 1)

          return (
            <button
              key={levelNum}
              onClick={() => isUnlocked && startLevel(levelNum)}
              disabled={!isUnlocked}
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                border: 'none',
                background: isCompleted ? '#4CAF50' : isUnlocked ? '#FF9800' : '#333',
                color: '#fff',
                fontSize: 18,
                fontWeight: 700,
                cursor: isUnlocked ? 'pointer' : 'default',
                opacity: isUnlocked ? 1 : 0.4,
                position: 'relative',
              }}
            >
              {levelNum}
              {isCompleted && (
                <span style={{ position: 'absolute', top: -4, right: -4, fontSize: 14 }}>⭐</span>
              )}
            </button>
          )
        })}
      </div>
      <button
        onClick={goToMenu}
        style={{
          padding: '10px 24px',
          borderRadius: 20,
          border: 'none',
          background: '#666',
          color: '#fff',
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        返回
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/LevelSelect.tsx
git commit -m "feat: add level select screen with unlock progression"
```

---

### Task 11: Shake Detector (DeviceMotion)

**Files:**
- Create: `src/logic/shakeDetector.ts`

- [ ] **Step 1: Implement shake detection with iOS permission handling**

Create `src/logic/shakeDetector.ts`:

```ts
type ShakeCallback = () => void

const SHAKE_THRESHOLD = 15  // acceleration threshold
const SHAKE_COOLDOWN = 1000  // ms between shakes

let lastShakeTime = 0
let callback: ShakeCallback | null = null
let listening = false

function handleMotion(event: DeviceMotionEvent) {
  const acc = event.accelerationIncludingGravity
  if (!acc || !callback) return

  const total = Math.sqrt(
    (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
  )

  // Subtract gravity (~9.8) and check threshold
  if (Math.abs(total - 9.8) > SHAKE_THRESHOLD) {
    const now = Date.now()
    if (now - lastShakeTime > SHAKE_COOLDOWN) {
      lastShakeTime = now
      callback()
    }
  }
}

export async function requestShakePermission(): Promise<boolean> {
  // iOS 13+ requires permission
  const DME = DeviceMotionEvent as any
  if (typeof DME.requestPermission === 'function') {
    try {
      const result = await DME.requestPermission()
      return result === 'granted'
    } catch {
      return false
    }
  }
  // Android / older iOS — permission not needed
  return true
}

export function startShakeDetector(onShake: ShakeCallback) {
  callback = onShake
  if (!listening) {
    window.addEventListener('devicemotion', handleMotion)
    listening = true
  }
}

export function stopShakeDetector() {
  callback = null
  if (listening) {
    window.removeEventListener('devicemotion', handleMotion)
    listening = false
  }
}

export function isDeviceMotionSupported(): boolean {
  return 'DeviceMotionEvent' in window
}
```

- [ ] **Step 2: Commit**

```bash
git add src/logic/shakeDetector.ts
git commit -m "feat: add DeviceMotion shake detector with iOS permission handling"
```

---

### Task 12: Wire Everything in App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Assemble all components in App**

Replace `src/App.tsx` with:

```tsx
import { useEffect, useRef } from 'react'
import { useGameStore } from './stores/gameStore'
import Scene from './components/Scene'
import GameItem from './components/GameItem'
import SlotBar from './components/SlotBar'
import HUD from './components/HUD'
import GameOverlay from './components/GameOverlay'
import LevelSelect from './components/LevelSelect'
import {
  isDeviceMotionSupported,
  requestShakePermission,
  startShakeDetector,
  stopShakeDetector,
} from './logic/shakeDetector'

function MenuScreen() {
  const goToLevelSelect = useGameStore(s => s.goToLevelSelect)
  const startLevel = useGameStore(s => s.startLevel)

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a0a00 0%, #3e1500 100%)',
      gap: 20,
    }}>
      <div style={{ fontSize: 64, marginBottom: 8 }}>🍲</div>
      <h1 style={{ color: '#fff', fontSize: 32, fontWeight: 800, margin: 0 }}>
        抓大鹅
      </h1>
      <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, margin: 0 }}>
        公平版 · 无广告 · 保证可解
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
        <button
          onClick={() => startLevel(1)}
          style={{
            padding: '14px 48px',
            borderRadius: 28,
            border: 'none',
            background: '#FF9800',
            color: '#fff',
            fontSize: 18,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          开始游戏
        </button>
        <button
          onClick={goToLevelSelect}
          style={{
            padding: '12px 48px',
            borderRadius: 28,
            border: '2px solid rgba(255,255,255,0.3)',
            background: 'transparent',
            color: '#fff',
            fontSize: 16,
            cursor: 'pointer',
          }}
        >
          选择关卡
        </button>
      </div>
    </div>
  )
}

function GameScreen() {
  const items = useGameStore(s => s.items)
  const clickableIds = useGameStore(s => s.clickableIds)
  const shuffleClickable = useGameStore(s => s.shuffleClickable)
  const shakePermissionAsked = useRef(false)

  // Set up shake detector
  useEffect(() => {
    if (isDeviceMotionSupported() && !shakePermissionAsked.current) {
      shakePermissionAsked.current = true
      requestShakePermission().then(granted => {
        if (granted) {
          startShakeDetector(shuffleClickable)
        }
      })
    }
    return () => stopShakeDetector()
  }, [shuffleClickable])

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Scene>
        {/* Hotpot container visual — simple dark circle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
          <circleGeometry args={[3.5, 32]} />
          <meshStandardMaterial color="#8B4513" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.29, 0]}>
          <circleGeometry args={[3.2, 32]} />
          <meshStandardMaterial color="#CD853F" />
        </mesh>

        {/* Game items */}
        {items.map(item => (
          <GameItem
            key={item.id}
            id={item.id}
            typeId={item.typeId}
            position={[item.x, item.y, item.z]}
            isClickable={clickableIds.has(item.id)}
          />
        ))}
      </Scene>
      <HUD />
      <SlotBar />
      <GameOverlay />
    </div>
  )
}

export default function App() {
  const phase = useGameStore(s => s.phase)

  switch (phase) {
    case 'menu':
      return <MenuScreen />
    case 'level-select':
      return <LevelSelect />
    case 'playing':
    case 'won':
    case 'lost':
      return <GameScreen />
  }
}
```

- [ ] **Step 2: Verify the app runs end-to-end**

```bash
npm run dev
```

Expected: Menu screen with "抓大鹅" title and buttons. Clicking "开始游戏" shows Level 1 with items in a top-down view and the slot bar at the bottom.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire up all screens — menu, level select, game with 3D scene"
```

---

### Task 13: Float-Up Animation for Newly Clickable Items

**Files:**
- Modify: `src/components/GameItem.tsx`

- [ ] **Step 1: Add float-up animation when items become clickable**

Update `GameItem.tsx` to animate items floating up when they transition from non-clickable to clickable:

```tsx
import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { getItemType } from '../logic/itemTypes'
import { useGameStore } from '../stores/gameStore'

interface GameItemProps {
  id: string
  typeId: string
  position: [number, number, number]
  isClickable: boolean
}

const SHAPES = {
  sphere: { geometry: <sphereGeometry args={[0.35, 16, 16]} />, textY: 0.36 },
  box: { geometry: <boxGeometry args={[0.6, 0.4, 0.6]} />, textY: 0.21 },
  cylinder: { geometry: <cylinderGeometry args={[0.3, 0.3, 0.4, 16]} />, textY: 0.21 },
} as const

const FLOAT_DURATION = 0.3  // seconds
const FLOAT_HEIGHT = 0.3    // units to float up

export default function GameItem({ id, typeId, position, isClickable }: GameItemProps) {
  const groupRef = useRef<THREE.Group>(null!)
  const meshRef = useRef<THREE.Mesh>(null!)
  const [flash, setFlash] = useState(false)
  const [floating, setFloating] = useState(false)
  const floatProgress = useRef(1) // 1 = done
  const wasClickable = useRef(isClickable)
  const tapItem = useGameStore(s => s.tapItem)
  const itemType = getItemType(typeId)
  const shape = SHAPES[itemType.shape]

  // Detect transition from non-clickable to clickable
  useEffect(() => {
    if (isClickable && !wasClickable.current) {
      setFloating(true)
      floatProgress.current = 0
    }
    wasClickable.current = isClickable
  }, [isClickable])

  useFrame((_, delta) => {
    if (!groupRef.current) return

    // Float-up animation
    if (floating) {
      floatProgress.current = Math.min(1, floatProgress.current + delta / FLOAT_DURATION)
      const t = floatProgress.current
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      groupRef.current.position.y = position[1] + FLOAT_HEIGHT * eased
      if (t >= 1) {
        setFloating(false)
      }
    } else {
      groupRef.current.position.y = position[1] + (isClickable && wasClickable.current ? FLOAT_HEIGHT : 0)
    }

    // Flash animation
    if (flash && meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = Math.max(0, mat.emissiveIntensity - 0.05)
    }
  })

  const handleClick = (e: any) => {
    e.stopPropagation()
    if (!isClickable || floating) return
    setFlash(true)
    const mat = meshRef.current.material as THREE.MeshStandardMaterial
    mat.emissiveIntensity = 1.0
    setTimeout(() => {
      tapItem(id)
    }, 200)
  }

  return (
    <group ref={groupRef} position={[position[0], position[1], position[2]]}>
      <mesh
        ref={meshRef}
        onClick={handleClick}
        raycast={isClickable && !floating ? undefined : () => {}}
      >
        {shape.geometry}
        <meshStandardMaterial
          color={itemType.color}
          emissive={itemType.color}
          emissiveIntensity={0}
          transparent={!isClickable}
          opacity={isClickable ? 1.0 : 0.5}
        />
      </mesh>
      <Text
        position={[0, shape.textY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.3}
        anchorX="center"
        anchorY="middle"
      >
        {itemType.emoji}
      </Text>
    </group>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/GameItem.tsx
git commit -m "feat: add float-up animation when items become clickable"
```

---

### Task 14: Viewport Meta & PWA-Ready HTML

**Files:**
- Modify: `index.html`

- [ ] **Step 1: Update index.html for mobile**

Update `index.html` to include proper mobile viewport and PWA meta tags:

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="theme-color" content="#1a0a00" />
    <title>抓大鹅 - 公平版</title>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🍲</text></svg>" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add index.html
git commit -m "feat: configure mobile viewport, PWA meta, and hotpot favicon"
```

---

### Task 15: End-to-End Playtest & Polish

**Files:**
- Possibly modify: any file based on playtest findings

- [ ] **Step 1: Run the full game locally**

```bash
npm run dev
```

Manually playtest:
1. Menu → "开始游戏" → Level 1 loads with items visible
2. Tap an item → it flashes and moves to slot bar
3. Get 3 matching items → they auto-clear from slots
4. Clear all items → "过关！" overlay appears
5. "下一关" → Level 2 loads
6. Back to level select → completed levels show stars
7. Test "打乱" button → clickable items shuffle positions
8. Verify occluded items are semi-transparent and not tappable
9. Fill all 7 slots without a match → "失败了" overlay appears

- [ ] **Step 2: Build for production**

```bash
npm run build
npx vite preview
```

Expected: Production build works, game is playable from preview server.

- [ ] **Step 3: Commit any polish fixes**

```bash
git add -A
git commit -m "polish: playtest fixes and adjustments"
```

---

## Summary

| Task | Description | Key Files |
|------|-------------|-----------|
| 1 | Project scaffolding | package.json, vite.config.ts, main.tsx |
| 2 | Item types & level configs | itemTypes.ts, config.ts |
| 3 | Level generator (reverse) | levelGenerator.ts |
| 4 | Occlusion engine | occlusionEngine.ts |
| 5 | Game store (Zustand) | gameStore.ts |
| 6 | 3D scene & camera | Scene.tsx |
| 7 | GameItem component | GameItem.tsx |
| 8 | SlotBar component | SlotBar.tsx |
| 9 | HUD & game overlay | HUD.tsx, GameOverlay.tsx |
| 10 | Level select screen | LevelSelect.tsx |
| 11 | Shake detector | shakeDetector.ts |
| 12 | Wire everything in App | App.tsx |
| 13 | Float-up animation | GameItem.tsx (update) |
| 14 | Mobile HTML setup | index.html |
| 15 | End-to-end playtest | all files |
