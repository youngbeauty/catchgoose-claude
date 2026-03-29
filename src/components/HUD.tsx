import { useGameStore } from '../stores/gameStore'
import {
  isDeviceMotionSupported,
  requestShakePermission,
  startShakeDetector,
} from '../logic/shakeDetector'

export default function HUD() {
  const currentLevel = useGameStore(s => s.currentLevel)
  const shakesLeft = useGameStore(s => s.shakesLeft)
  const shuffleClickable = useGameStore(s => s.shuffleClickable)
  const shakeDetectorActive = useGameStore(s => s.shakeDetectorActive)
  const setShakeDetectorActive = useGameStore(s => s.setShakeDetectorActive)

  const handleShuffle = () => {
    shuffleClickable()
    // On first tap, request DeviceMotion permission (requires user gesture on iOS)
    if (!shakeDetectorActive && isDeviceMotionSupported()) {
      requestShakePermission().then(granted => {
        if (granted) {
          startShakeDetector(() => useGameStore.getState().shuffleClickable())
          setShakeDetectorActive(true)
        }
      })
    }
  }

  return (
    <div style={{
      position: 'absolute',
      top: 'calc(env(safe-area-inset-top, 0px) + 16px)',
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
        onClick={handleShuffle}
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
