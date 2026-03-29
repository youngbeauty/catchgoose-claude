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
        {/* Hotpot container visual */}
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
