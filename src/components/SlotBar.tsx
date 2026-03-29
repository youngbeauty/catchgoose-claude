import { useGameStore } from '../stores/gameStore'
import { getItemType } from '../logic/itemTypes'

export default function SlotBar() {
  const slots = useGameStore(s => s.slots)

  return (
    <div style={{
      position: 'absolute',
      bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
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
          key={slot ? slot.id : `empty-${i}`}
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
