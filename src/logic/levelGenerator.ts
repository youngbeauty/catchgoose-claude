import { ITEM_TYPES } from './itemTypes'
import type { LevelConfig } from '../levels/config'

const GRID_SIZE = 5

export interface PlacedItem {
  id: string
  typeId: string
  layer: number
  gridX: number
  gridZ: number
  x: number
  y: number
  z: number
}

export interface GeneratedLevel {
  items: PlacedItem[]
  layers: number
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const CELL_SIZE = 1.0
function gridToWorld(gridX: number, gridZ: number, layer: number): [number, number, number] {
  const x = (gridX - (GRID_SIZE - 1) / 2) * CELL_SIZE
  const y = layer * 0.6
  const z = (gridZ - (GRID_SIZE - 1) / 2) * CELL_SIZE
  return [x, y, z]
}

export function generateLevel(config: LevelConfig): GeneratedLevel {
  const { itemTypeCount, totalItems, layers, density } = config

  const selectedTypes = shuffleArray(ITEM_TYPES).slice(0, itemTypeCount)

  const groups: string[] = []
  const groupCount = totalItems / 3
  for (let i = 0; i < groupCount; i++) {
    const typeId = selectedTypes[i % selectedTypes.length].id
    groups.push(typeId, typeId, typeId)
  }

  const allItems = shuffleArray(groups)

  const maxPerLayer = GRID_SIZE * GRID_SIZE
  const targetPerLayer = Math.floor(maxPerLayer * density)

  const layerAssignments: string[][] = Array.from({ length: layers }, () => [])
  let itemIndex = 0
  for (let layer = layers - 1; layer >= 0 && itemIndex < allItems.length; layer--) {
    const count = Math.min(targetPerLayer, allItems.length - itemIndex)
    for (let i = 0; i < count && itemIndex < allItems.length; i++) {
      layerAssignments[layer].push(allItems[itemIndex++])
    }
  }
  while (itemIndex < allItems.length) {
    for (let layer = layers - 1; layer >= 0 && itemIndex < allItems.length; layer--) {
      if (layerAssignments[layer].length < maxPerLayer) {
        layerAssignments[layer].push(allItems[itemIndex++])
      }
    }
  }

  const items: PlacedItem[] = []
  let uid = 0

  for (let layer = 0; layer < layers; layer++) {
    const layerItems = layerAssignments[layer]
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
        x, y, z,
      })
    }
  }

  return { items, layers }
}
