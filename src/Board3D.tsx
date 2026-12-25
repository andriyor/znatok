import { useMemo, useRef } from 'react'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { PART } from './data/parts'
import { COLS, ROWS } from './data/presets'
import { key, pinsOf, pointsOf, transform, type Env, type Levels, type Placed, type Pt } from './sim'

const toWorld = ([x, y]: Pt, h = 0): [number, number, number] => [x - COLS / 2 + 0.5, h, y - ROWS / 2 + 0.5]
const LAYER_H = 0.14

type Props = {
  parts: Placed[]
  levels: Levels
  env: Env
  pending: Pt | null
  onPoint: (pt: Pt) => void
  onPart: (id: string) => void
  /** Momentary button held (true) or released (false). */
  onHold: (id: string, down: boolean) => void
  /** A button built into a part, e.g. the FM chip's T and R. */
  onAction: (id: string, name: string) => void
}

export function Board3D({ parts, levels, env, pending, onPoint, onPart, onHold, onAction }: Props) {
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
        PART[p.code].pins
          ? <ChipMesh key={p.id} part={p} layer={layers[i]} onClick={(e) => { e.stopPropagation(); onPart(p.id) }}
            onAction={(name) => onAction(p.id, name)} />
          : <PartMesh key={p.id} part={p} layer={layers[i]} level={levels.parts[p.id]?.level ?? 0} env={env}
            onClick={(e) => { e.stopPropagation(); onPart(p.id) }}
            onHold={PART[p.code].kind === 'button' ? (down) => onHold(p.id, down) : undefined} />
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

function PartMesh({ part, layer, level, env, onClick, onHold }: {
  part: Placed; layer: number; level: number; env: Env; onClick: (e: ThreeEvent<MouseEvent>) => void
  onHold?: (down: boolean) => void
}) {
  const info = PART[part.code]
  const b = part.b!
  const len = Math.max(Math.abs(b[0] - part.a[0]), Math.abs(b[1] - part.a[1]))
  const y = layer * LAYER_H
  const [ax, , az] = toWorld(part.a), [bx, , bz] = toWorld(b)
  const angle = Math.atan2(-(bz - az), bx - ax)
  const plusAt = info.kind === 'battery' ? 'b' : info.kind === 'led' || info.kind === 'motor' ? 'a' : null
  const label = useLabel(part.code, len, plusAt)

  return (
    <group position={[(ax + bx) / 2, y, (az + bz) / 2]} rotation={[0, angle, 0]}
      onClick={onHold ? (e) => e.stopPropagation() : onClick}
      onPointerDown={onHold && ((e) => { e.stopPropagation(); onHold(true) })}
      onPointerUp={onHold && (() => onHold(false))}
      onPointerOut={onHold && (() => part.on && onHold(false))}>
      <RoundedBox args={[len + 0.55, 0.08, 0.55]} radius={0.04} castShadow>
        <meshStandardMaterial color={info.color} />
      </RoundedBox>
      <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[len + 0.5, 0.5]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {Array.from({ length: len + 1 }, (_, i) => i).filter((i) => info.kind === 'wire' || i === 0 || i === len).map((i) => (
        <Stud key={i} at={[i - len / 2, 0.06, 0]} />
      ))}
      <Extra kind={info.kind} part={part} level={level} env={env} ledColor={info.ledColor} />
    </group>
  )
}

const Stud = ({ at }: { at: [number, number, number] }) => (
  <mesh position={at}>
    <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} />
    <meshStandardMaterial color="#d8d8d8" metalness={0.8} roughness={0.3} />
  </mesh>
)

/** Multi-pin parts: a flat body (rectangle or triangle) around the pins, studs at the pins. */
function ChipMesh({ part, layer, onClick, onAction }: {
  part: Placed; layer: number; onClick: (e: ThreeEvent<MouseEvent>) => void; onAction: (name: string) => void
}) {
  const info = PART[part.code]
  const pins = pinsOf(part)
  const body = [...pins, ...(info.body ?? []).map((q) => transform(q, part))]
  const pts = body.map((p) => toWorld(p))
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[2], 0) / pts.length
  const y = layer * LAYER_H
  const geo = useMemo(() => {
    const pts = [...pinsOf(part), ...(info.body ?? []).map((q) => transform(q, part))].map((p) => toWorld(p))
    const xs = pts.map((p) => p[0] - cx), zs = pts.map((p) => p[2] - cz)
    const shape = new THREE.Shape()
    if (info.shape === 'tri') {
      // Grow the triangle around the pins so the studs sit inside it.
      const corners = hull(xs.map((x, i) => [x, zs[i]] as [number, number])).map(([x, z]) => {
        const d = Math.hypot(x, z) || 1
        return [x + (x / d) * 0.45, z + (z / d) * 0.45] as const
      })
      corners.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
    } else {
      const [x0, x1, z0, z1] = [Math.min(...xs) - 0.3, Math.max(...xs) + 0.3, Math.min(...zs) - 0.3, Math.max(...zs) + 0.3]
      shape.moveTo(x0, -z0); shape.lineTo(x1, -z0); shape.lineTo(x1, -z1); shape.lineTo(x0, -z1)
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    return g
  }, [part.code, part.a, part.rot, part.flip]) // eslint-disable-line react-hooks/exhaustive-deps
  const label = useLabel(part.code, 0.5, null)

  return (
    <group position={[cx, y - 0.04, cz]} onClick={onClick}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={info.color} />
      </mesh>
      <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.5]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {pins.map((p, i) => {
        const [x, , z] = toWorld(p)
        return <Stud key={i} at={[x - cx, 0.13, z - cz]} />
      })}
      {info.kind === 'fm' && (['T', 'R'] as const).map((name, i) => {
        const [x, , z] = toWorld(transform(info.body![i], part))
        return (
          <mesh key={name} position={[x - cx, 0.16, z - cz]}
            onClick={(e) => { e.stopPropagation(); onAction(name) }}>
            <cylinderGeometry args={[0.16, 0.16, 0.1, 20]} />
            <meshStandardMaterial color={name === 'T' ? '#e33' : '#eee'} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Convex hull (monotone chain) of 2D points. */
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: [number, number][]) => {
    const h: [number, number][] = []
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop()
      h.push(q)
    }
    return h.slice(0, -1)
  }
  return [...half(p), ...half([...p].reverse())]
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
    case 'speaker':
      return (
        <mesh position={[0, 0.12 + level * 0.06, 0]} rotation={[0, 0, 0]} scale={[1, 1 + level * 0.6, 1]}>
          <coneGeometry args={[0.32, 0.18, 24, 1, true]} />
          <meshStandardMaterial color="#222" side={THREE.DoubleSide} />
        </mesh>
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
    const cx = len < 1 ? w / 2 : 96 // between the first two studs (studs sit at 32 + 128·i px)
    g.strokeRect(cx - 30, 14, 60, 36)
    g.fillText(String(code), cx, 33)
    g.font = 'bold 22px system-ui'
    if (plusAt) g.fillText('+', plusAt === 'a' ? 32 : w - 32, 54)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [code, len, plusAt])
}
