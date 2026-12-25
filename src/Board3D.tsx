import { useMemo } from 'react'
import { Canvas, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { PART, valueText } from './data/parts'
import { ChipDetail, Detail, Stud } from './Parts3D'
import { COLS, ROWS } from './data/presets'
import { key, pinsOf, pointsOf, transform, type Env, type Levels, type Placed, type Pt } from './sim'

const toWorld = ([x, y]: Pt, h = 0): [number, number, number] => [x - COLS / 2 + 0.5, h, y - ROWS / 2 + 0.5]
const LAYER_H = 0.1 // piece thickness 0.08 + snap clearance
/** Height of a piece's center at a stacking level (level 1 rests on the board). */
const levelY = (layer: number) => 0.04 + (layer - 1) * LAYER_H

/** Grid cells a piece's body covers: studs along two-pin parts, the outline of multi-pin parts. */
function cellsOf(p: Placed): Pt[] {
  const info = PART[p.code]
  if (!info.pins) return pointsOf(p)
  const corners = [...pinsOf(p), ...(info.body ?? []).map((q) => transform(q, p))]
  const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1])
  const h = hull(corners)
  const inside = ([x, y]: Pt) => info.shape !== 'tri' || h.every((a, i) => {
    const b = h[(i + 1) % h.length]
    return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -1e-9
  })
  const cells: Pt[] = []
  for (let x = Math.min(...xs); x <= Math.max(...xs); x++)
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) if (inside([x, y])) cells.push([x, y])
  return cells
}

/**
 * Each piece takes the lowest level free on every cell it covers, so stacks stay as low as the manual's ①②③.
 * Contacts left hanging above a gap get washer spacers, as the kit does with part 1.
 */
function stack(parts: Placed[]) {
  const used = new Map<string, number[]>() // cell → levels taken
  const layers = parts.map((p) => {
    const cells = cellsOf(p).map(key)
    let l = 1
    while (cells.some((c) => used.get(c)?.includes(l))) l++
    cells.forEach((c) => used.set(c, [...(used.get(c) ?? []), l]))
    return l
  })
  const spacers: [Pt, number, number][] = []
  parts.forEach((p, i) => {
    if (PART[p.code].kind === 'washer') return
    const contacts = PART[p.code].kind === 'wire'
      ? pointsOf(p).filter((q) => !p.over?.some((o) => key(o) === key(q)))
      : pinsOf(p)
    for (const pt of contacts) {
      const below = Math.max(0, ...(used.get(key(pt)) ?? []).filter((l) => l < layers[i]))
      if (below < layers[i] - 1) spacers.push([pt, below, layers[i]])
    }
  })
  return { layers, spacers }
}

/** Blue washer column filling the gap between two levels under a raised contact. */
function Spacer({ pt, from, to }: { pt: Pt; from: number; to: number }) {
  const bottom = from ? levelY(from) + 0.04 : 0, top = levelY(to) - 0.04
  const [x, , z] = toWorld(pt)
  return (
    <mesh position={[x, (bottom + top) / 2, z]} castShadow>
      <cylinderGeometry args={[0.15, 0.15, top - bottom, 20]} />
      <meshStandardMaterial color="#2f6fd6" roughness={0.5} />
    </mesh>
  )
}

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
  const { layers, spacers } = useMemo(() => stack(parts), [parts])

  return (
    <Canvas camera={{ position: [0, 9, 8], fov: 45 }} shadows>
      <color attach="background" args={[env.light ? '#dfe8f5' : '#141824']} />
      <hemisphereLight args={['#ffffff', '#8a94a8', env.light ? 0.8 : 0.1]} />
      <directionalLight position={[5, 10, 5]} intensity={env.light ? 1.8 : 0.2} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-bias={-0.0005} />
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.1} />
      <Board pending={pending} onPoint={onPoint} />
      {spacers.map(([pt, from, to]) => <Spacer key={`${key(pt)}-${from}`} pt={pt} from={from} to={to} />)}
      {parts.map((p, i) => (
        PART[p.code].pins
          ? <ChipMesh key={p.id} part={p} layer={layers[i]} segs={levels.parts[p.id]?.segs} onClick={(e) => { e.stopPropagation(); onPart(p.id) }}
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
      <RoundedBox args={[COLS + 0.6, 0.16, ROWS + 0.6]} radius={0.06} position={[0, -0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#e9ebee" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[COLS + 0.4, 0.08, ROWS + 0.4]} />
        <meshStandardMaterial color="#9aa3b2" />
      </mesh>
      {studs.map((pt) => {
        const active = pending && pending[0] === pt[0] && pending[1] === pt[1]
        return (
          <mesh key={key(pt)} position={toWorld(pt, 0.02)}
            onClick={(e) => { e.stopPropagation(); onPoint(pt) }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
            onPointerOut={() => { document.body.style.cursor = '' }}>
            <cylinderGeometry args={[0.16, 0.19, 0.05, 20]} />
            <meshStandardMaterial color={active ? '#ff9f1c' : '#d3d7dd'} roughness={0.5} />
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
  const y = levelY(layer)
  const [ax, , az] = toWorld(part.a), [bx, , bz] = toWorld(b)
  const angle = Math.atan2(-(bz - az), bx - ax)
  const plusAt = info.kind === 'battery' ? 'b' : info.kind === 'led' || info.kind === 'motor' ? 'a' : null
  const label = useLabel(part.code, len, plusAt, valueText(part.code))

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
      <Detail kind={info.kind} part={part} level={level} env={env} len={len} />
    </group>
  )
}

/** 7-segment display: segment ends in footprint units (A B C D E F G DP), in the middle column between the pins. */
const SEGMENTS: [Pt, Pt][] = [
  [[0.75, 0.9], [1.25, 0.9]], [[1.3, 0.95], [1.3, 1.45]], [[1.3, 1.55], [1.3, 2.05]], [[0.75, 2.1], [1.25, 2.1]],
  [[0.7, 1.55], [0.7, 2.05]], [[0.7, 0.95], [0.7, 1.45]], [[0.75, 1.5], [1.25, 1.5]], [[1.45, 2.15], [1.45, 2.15]],
]

/** Multi-pin parts: a flat body (rectangle or triangle) around the pins, studs at the pins. */
function ChipMesh({ part, layer, segs, onClick, onAction }: {
  part: Placed; layer: number; segs?: number[]; onClick: (e: ThreeEvent<MouseEvent>) => void; onAction: (name: string) => void
}) {
  const info = PART[part.code]
  const pins = pinsOf(part)
  const body = [...pins, ...(info.body ?? []).map((q) => transform(q, part))]
  const pts = body.map((p) => toWorld(p))
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[2], 0) / pts.length
  const y = levelY(layer)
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
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    return g
  }, [part.code, part.a, part.rot, part.flip]) // eslint-disable-line react-hooks/exhaustive-deps
  const label = useLabel(part.code, 0.5, null, '')
  const [lx, , lz] = toWorld(transform([1, 2.8], part)) // 7-segment: below the digit
  const labelAt: [number, number, number] = info.kind === 'seg7' ? [lx - cx, 0.086, lz - cz]
    : [0, info.shape === 'tri' ? 0.086 : 0.191, info.shape === 'tri' ? 0.32 : 0]

  return (
    <group position={[cx, y - 0.04, cz]} onClick={onClick}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={info.color} />
      </mesh>
      <ChipDetail kind={info.kind} pos={part.pos ?? 0.5} />
      <mesh position={labelAt} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.6, 0.33]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {pins.map((p, i) => {
        const [x, , z] = toWorld(p)
        return <Stud key={i} at={[x - cx, 0.11, z - cz]} />
      })}
      {info.kind === 'seg7' && SEGMENTS.map(([p, q], i) => {
        const [x0, , z0] = toWorld(transform(p, part)), [x1, , z1] = toWorld(transform(q, part))
        const lit = segs?.[i] ?? 0
        return (
          <mesh key={i} position={[(x0 + x1) / 2 - cx, 0.1, (z0 + z1) / 2 - cz]} rotation={[0, -Math.atan2(z1 - z0, x1 - x0), 0]}>
            <boxGeometry args={[Math.hypot(x1 - x0, z1 - z0) || 0.08, 0.03, 0.08]} />
            <meshStandardMaterial color={lit > 0.05 ? '#ff3030' : '#4a1515'} emissive="#ff2020" emissiveIntensity={lit * 3} />
          </mesh>
        )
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

// Flat top label: part code in a frame, "+" under the positive terminal.
function useLabel(code: number, len: number, plusAt: 'a' | 'b' | null, value: string) {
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
    if (value) { g.font = 'bold 24px system-ui'; g.fillText(value, w - 96, 33) }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [code, len, plusAt, value])
}
