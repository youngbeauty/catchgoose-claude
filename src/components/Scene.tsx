import { Canvas } from '@react-three/fiber'
import { OrthographicCamera } from '@react-three/drei'
import { type ReactNode } from 'react'

interface SceneProps {
  children: ReactNode
}

export default function Scene({ children }: SceneProps) {
  return (
    <Canvas
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: false }}
      onPointerMissed={() => {}}
    >
      <OrthographicCamera
        makeDefault
        position={[0, 10, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        zoom={60}
        near={0.1}
        far={100}
      />
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} />
      {children}
    </Canvas>
  )
}
