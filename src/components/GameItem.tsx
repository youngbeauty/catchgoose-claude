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

const SHAPE_CONFIG = {
  sphere: { args: [0.35, 16, 16] as [number, number, number], textY: 0.36 },
  box: { args: [0.6, 0.4, 0.6] as [number, number, number], textY: 0.21 },
  cylinder: { args: [0.3, 0.3, 0.4, 16] as [number, number, number, number], textY: 0.21 },
} as const

const FLOAT_DURATION = 0.3
const FLOAT_HEIGHT = 0.3

export default function GameItem({ id, typeId, position, isClickable }: GameItemProps) {
  const groupRef = useRef<THREE.Group>(null!)
  const meshRef = useRef<THREE.Mesh>(null!)
  const [flash, setFlash] = useState(false)
  const [floating, setFloating] = useState(false)
  const floatProgress = useRef(1)
  const wasClickable = useRef(isClickable)
  const tapItem = useGameStore(s => s.tapItem)
  const itemType = getItemType(typeId)
  const shapeConfig = SHAPE_CONFIG[itemType.shape]

  useEffect(() => {
    if (isClickable && !wasClickable.current) {
      setFloating(true)
      floatProgress.current = 0
    }
    wasClickable.current = isClickable
  }, [isClickable])

  useFrame((_, delta) => {
    if (!groupRef.current) return

    if (floating) {
      floatProgress.current = Math.min(1, floatProgress.current + delta / FLOAT_DURATION)
      const t = floatProgress.current
      const eased = 1 - Math.pow(1 - t, 3)
      groupRef.current.position.y = position[1] + FLOAT_HEIGHT * eased
      if (t >= 1) {
        setFloating(false)
      }
    } else {
      groupRef.current.position.y = position[1] + (isClickable && wasClickable.current ? FLOAT_HEIGHT : 0)
    }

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
        {itemType.shape === 'sphere' && <sphereGeometry args={SHAPE_CONFIG.sphere.args} />}
        {itemType.shape === 'box' && <boxGeometry args={SHAPE_CONFIG.box.args} />}
        {itemType.shape === 'cylinder' && <cylinderGeometry args={SHAPE_CONFIG.cylinder.args} />}
        <meshStandardMaterial
          color={itemType.color}
          emissive={itemType.color}
          emissiveIntensity={0}
          transparent={!isClickable}
          opacity={isClickable ? 1.0 : 0.5}
        />
      </mesh>
      <Text
        position={[0, shapeConfig.textY, 0]}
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
