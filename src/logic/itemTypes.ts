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
