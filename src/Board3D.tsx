import { useMemo, useRef } from 'react'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { PART } from './data/parts'
import { key, pointsOf, type Env, type Placed, type Pt, type SimResult } from './sim'

export const COLS = 10, ROWS = 8
const toWorld = ([x, y]: Pt, h = 0): [number, number, number] => [x - COLS / 2 + 0.5, h, y - ROWS / 2 + 0.5]
const LAYER_H = 0.14

type Props = {
  parts: Placed[]
  result: SimResult
  env: Env
  pending: Pt | null
  onPoint: (pt: Pt) => void
  onPart: (id: string) => void
}

export function Board3D({ parts, result, env, pending, onPoint, onPart }: Props) {
  // Stack parts that share a stud on top of earlier ones, like snapping them on the real board.
  const layers = useMemo(() => {
    const top = new Map<string, number>()
    return parts.map((p) => {
      const pts = pointsOf(p).map(key)
      const layer = 1 + Math.max(0, ...pts.map((k) => top.get(k) ?? 0))
      pts.forEach((k) => top.set(k, layer))
      return layer
    })
  }, [parts])

  return (
    <Canvas camera={{ position: [0, 9, 8], fov: 45 }} shadows>
      <color attach="background" args={[env.light ? '#dfe8f5' : '#141824']} />
      <ambientLight intensity={env.light ? 0.9 : 0.15} />
      <directionalLight position={[5, 10, 5]} intensity={env.light ? 1.6 : 0.2} castShadow />
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.1} />
      <Board pending={pending} onPoint={onPoint} />
      {parts.map((p, i) => (
        <PartMesh key={p.id} part={p} layer={layers[i]} level={result.parts[p.id]?.level ?? 0} env={env}
          onClick={(e) => { e.stopPropagation(); onPart(p.id) }} />
      ))}
    </Canvas>
  )
}

function Board({ pending, onPoint }: Pick<Props, 'pending' | 'onPoint'>) {
  const studs: Pt[] = []
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) studs.push([x, y])
  return (
    <group>
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[COLS + 0.4, 0.1, ROWS + 0.4]} />
        <meshStandardMaterial color="#f4f4f0" transparent opacity={0.85} />
      </mesh>
      {studs.map((pt) => {
        const active = pending && pending[0] === pt[0] && pending[1] === pt[1]
        return (
          <mesh key={key(pt)} position={toWorld(pt, 0.02)}
            onClick={(e) => { e.stopPropagation(); onPoint(pt) }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
            onPointerOut={() => { document.body.style.cursor = '' }}>
            <cylinderGeometry args={[0.18, 0.18, 0.04, 20]} />
            <meshStandardMaterial color={active ? '#ff9f1c' : '#c9ccd2'} />
          </mesh>
        )
      })}
    </group>
  )
}

function PartMesh({ part, layer, level, env, onClick }: {
  part: Placed; layer: number; level: number; env: Env; onClick: (e: ThreeEvent<MouseEvent>) => void
}) {
  const info = PART[part.code]
  const len = Math.max(Math.abs(part.b[0] - part.a[0]), Math.abs(part.b[1] - part.a[1]))
  const y = layer * LAYER_H
  const [ax, , az] = toWorld(part.a), [bx, , bz] = toWorld(part.b)
  const angle = Math.atan2(-(bz - az), bx - ax)
  const plusAt = info.kind === 'battery' ? 'b' : info.kind === 'led' || info.kind === 'motor' ? 'a' : null
  const label = useLabel(part.code, len, plusAt)

  return (
    <group position={[(ax + bx) / 2, y, (az + bz) / 2]} rotation={[0, angle, 0]} onClick={onClick}>
      <RoundedBox args={[len + 0.55, 0.08, 0.55]} radius={0.04} castShadow>
        <meshStandardMaterial color={info.color} />
      </RoundedBox>
      <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[len + 0.5, 0.5]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {Array.from({ length: len + 1 }, (_, i) => i).filter((i) => info.kind === 'wire' || i === 0 || i === len).map((i) => (
        <mesh key={i} position={[i - len / 2, 0.06, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
          <meshStandardMaterial color="#d8d8d8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <Extra kind={info.kind} part={part} level={level} env={env} ledColor={info.ledColor} />
    </group>
  )
}

function Extra({ kind, part, level, env, ledColor }: {
  kind: string; part: Placed; level: number; env: Env; ledColor?: string
}) {
  const prop = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (prop.current) prop.current.rotation.y += level * dt * 25 })

  switch (kind) {
    case 'lamp':
      return (
        <group position={[0, 0.25, 0]}>
          <mesh>
            <sphereGeometry args={[0.22, 24, 16]} />
            <meshStandardMaterial color="#fff6d0" emissive="#ffd23f" emissiveIntensity={level * 4} transparent opacity={0.9} />
          </mesh>
          {level > 0.02 && <pointLight color="#ffd23f" intensity={level * 6} distance={4} />}
        </group>
      )
    case 'led':
      return (
        <group position={[0, 0.15, 0]}>
          <mesh>
            <cylinderGeometry args={[0.1, 0.1, 0.2, 16]} />
            <meshStandardMaterial color={ledColor} emissive={ledColor} emissiveIntensity={level * 5} transparent opacity={0.85} />
          </mesh>
          {level > 0.02 && <pointLight color={ledColor} intensity={level * 2} distance={2} />}
        </group>
      )
    case 'motor':
      return (
        <group position={[0, 0.2, 0]}>
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.3, 24]} />
            <meshStandardMaterial color="#888" metalness={0.6} />
          </mesh>
          <group ref={prop} position={[0, 0.25, 0]}>
            <mesh><boxGeometry args={[1.4, 0.02, 0.16]} /><meshStandardMaterial color="#ffcc00" /></mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[1.4, 0.02, 0.16]} /><meshStandardMaterial color="#ffcc00" /></mesh>
          </group>
        </group>
      )
    case 'switch':
    case 'button':
      return (
        <mesh position={[0, 0.12, 0]} rotation={[0, 0, part.on ? 0 : 0.5]}>
          <boxGeometry args={[kind === 'button' ? 0.3 : 0.9, 0.06, 0.14]} />
          <meshStandardMaterial color={part.on ? '#1a5' : '#333'} />
        </mesh>
      )
    case 'reed':
      return (
        <group>
          <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.08, 0.7, 6, 12]} />
            <meshStandardMaterial color="#cfe" transparent opacity={0.6} />
          </mesh>
          {env.magnet && (
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[0.6, 0.15, 0.25]} />
              <meshStandardMaterial color="#c22" />
            </mesh>
          )}
        </group>
      )
    case 'battery':
      return (
        <group position={[0, 0.16, 0]}>
          {[-0.12, 0.12].map((z) => (
            <mesh key={z} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 1.2, 16]} />
              <meshStandardMaterial color="#2a62c9" metalness={0.4} />
            </mesh>
          ))}
        </group>
      )
    default:
      return null
  }
}

// Flat top label: part code in a frame, "+" under the positive terminal.
function useLabel(code: number, len: number, plusAt: 'a' | 'b' | null) {
  return useMemo(() => {
    const w = 128 * (len + 0.5), h = 64
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const g = c.getContext('2d')!
    g.font = 'bold 30px system-ui'
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.strokeStyle = g.fillStyle = 'white'; g.lineWidth = 3
    const cx = 96 // between the first two studs (studs sit at 32 + 128·i px)
    g.strokeRect(cx - 30, 14, 60, 36)
    g.fillText(String(code), cx, 33)
    g.font = 'bold 22px system-ui'
    if (plusAt) g.fillText('+', plusAt === 'a' ? 32 : w - 32, 54)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [code, len, plusAt])
}
