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
