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
