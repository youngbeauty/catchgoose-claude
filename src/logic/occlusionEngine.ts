import type { PlacedItem } from './levelGenerator'

const ITEM_RADIUS = 0.4

export function computeClickableSet(items: PlacedItem[]): Set<string> {
  const clickable = new Set<string>()

  for (const item of items) {
    let isOccluded = false
    for (const other of items) {
      if (other.layer <= item.layer) continue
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
