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

  useFrame(() => {
    if (!meshRef.current) return
    if (flash) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = Math.max(0, mat.emissiveIntensity - 0.05)
    }
  })

  const handleClick = (e: any) => {
    e.stopPropagation()
    if (!isClickable) return
    setFlash(true)
    const mat = meshRef.current.material as THREE.MeshStandardMaterial
    mat.emissiveIntensity = 1.0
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
