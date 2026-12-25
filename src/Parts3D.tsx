import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PART, type Kind } from './data/parts'
import type { Env, Placed } from './sim'

// Shared materials: one instance each for the whole scene.
const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, ...extra })
const METAL = mat('#d9dce1', { metalness: 0.9, roughness: 0.25 })
const BLACK = mat('#1b1b1e', { roughness: 0.55 })
const DARK = mat('#3a3d44', { metalness: 0.4, roughness: 0.5 })
const LEAD = mat('#b8bcc4', { metalness: 0.8, roughness: 0.35 })
const BRASS = mat('#c9a23c', { metalness: 0.85, roughness: 0.3 })
const COPPER = mat('#c46a2b', { metalness: 0.8, roughness: 0.35 })
const GLASS = mat('#e8f6ff', { transparent: true, opacity: 0.35, roughness: 0.05 })
const BAND = ['#111', '#7a3b10', '#d22', '#f47b00', '#f2d21b', '#2a9d3a', '#2349d6', '#8a2be2', '#888', '#fafafa'].map((c) => mat(c))
const GOLD = mat('#d4af37', { metalness: 0.8, roughness: 0.3 })

/** Horizontal lead wire between x0 and x1 at height y. */
const Lead = ({ x0, x1, y, z = 0, r = 0.018 }: { x0: number; x1: number; y: number; z?: number; r?: number }) => (
  <mesh position={[(x0 + x1) / 2, y, z]} rotation={[0, 0, Math.PI / 2]} material={LEAD}>
    <cylinderGeometry args={[r, r, Math.abs(x1 - x0), 8]} />
  </mesh>
)

/** Vertical leg from the board piece up to a component. */
const Leg = ({ x, z = 0, h, y0 = 0.04 }: { x: number; z?: number; h: number; y0?: number }) => (
  <mesh position={[x, y0 + h / 2, z]} material={LEAD}>
    <cylinderGeometry args={[0.016, 0.016, h, 6]} />
  </mesh>
)

const bands = (ohms: number) => {
  const s = String(Math.round(ohms))
  return [Number(s[0]), Number(s[1] ?? 0), s.length - 2]
}

/** The real component sitting on a two-pin piece. The piece runs along local x from -len/2 to len/2. */
export function Detail({ kind, part, level, env, len }: { kind: Kind; part: Placed; level: number; env: Env; len: number }) {
  const info = PART[part.code]
  const spin = useRef<THREE.Group>(null)
  const cone = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    if (spin.current) spin.current.rotation.y += level * dt * 25
    if (cone.current) cone.current.position.y = 0.2 + level * 0.025 * Math.sin(state.clock.elapsedTime * 90)
  })
  const ends = len / 2 - 0.15 // where leads drop to the snaps

  switch (kind) {
    case 'resistor': {
      const [a, b, m] = bands(info.ohms!)
      return (
        <group>
          <Leg x={-ends} h={0.12} /><Leg x={ends} h={0.12} />
          <Lead x0={-ends} x1={ends} y={0.16} />
          <mesh position={[0, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.085, 0.42, 6, 16]} />
            <meshStandardMaterial color="#d9c49a" roughness={0.6} />
          </mesh>
          {[a, b, m].map((d, i) => (
            <mesh key={i} position={[-0.17 + i * 0.1, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} material={BAND[d]}>
              <cylinderGeometry args={[0.088, 0.088, 0.04, 16]} />
            </mesh>
          ))}
          <mesh position={[0.18, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} material={GOLD}>
            <cylinderGeometry args={[0.088, 0.088, 0.04, 16]} />
          </mesh>
        </group>
      )
    }
    case 'cap': {
      const f = info.farads!
      if (f < 1e-6) {
        // ceramic disc
        return (
          <group>
            <Leg x={-0.08} h={0.12} /><Leg x={0.08} h={0.12} />
            <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 0.07, 24]} />
              <meshStandardMaterial color={f < 0.05e-6 ? '#e07b2c' : '#d9a514'} roughness={0.7} />
            </mesh>
          </group>
        )
      }
      const r = 0.1 + Math.log10(f / 1e-5) * 0.05, h = 0.3 + Math.log10(f / 1e-5) * 0.1
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r, h, 28]} />
            <meshStandardMaterial color="#1f3f9a" roughness={0.4} />
          </mesh>
          <mesh position={[0, h / 2, r * 0.98]}>
            <boxGeometry args={[r * 0.6, h * 0.95, 0.01]} />
            <meshStandardMaterial color="#c8d3ef" />
          </mesh>
          <mesh position={[0, h + 0.003, 0]} material={METAL}>
            <cylinderGeometry args={[r * 0.95, r * 0.95, 0.01, 28]} />
          </mesh>
        </group>
      )
    }
    case 'piezo':
      return (
        <group position={[0, 0.07, 0]}>
          <mesh material={BRASS}><cylinderGeometry args={[0.34, 0.34, 0.02, 32]} /></mesh>
          <mesh position={[0, 0.015, 0]}><cylinderGeometry args={[0.23, 0.23, 0.015, 32]} /><meshStandardMaterial color="#eeeeea" /></mesh>
          <mesh position={[0, 0.026, 0]} material={METAL}><cylinderGeometry args={[0.2, 0.2, 0.008, 32]} /></mesh>
        </group>
      )
    case 'mic':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.09, 0]} material={BLACK} castShadow><cylinderGeometry args={[0.22, 0.22, 0.18, 28]} /></mesh>
          <mesh position={[0, 0.185, 0]} material={DARK}><cylinderGeometry args={[0.19, 0.19, 0.01, 28]} /></mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-0.12 + i * 0.04, 0.192, 0]} material={BLACK}><boxGeometry args={[0.012, 0.004, 0.3]} /></mesh>
          ))}
        </group>
      )
    case 'photo':
      return (
        <group>
          <Leg x={-0.06} h={0.1} /><Leg x={0.06} h={0.1} />
          <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.17, 0.17, 0.06, 24]} /><meshStandardMaterial color="#f1ead6" /></mesh>
          {[-0.08, -0.03, 0.02, 0.07].map((z) => (
            <mesh key={z} position={[0, 0.202, z]}><boxGeometry args={[0.2, 0.005, 0.02]} /><meshStandardMaterial color="#d2541e" /></mesh>
          ))}
        </group>
      )
    case 'touch':
      return (
        <group position={[0, 0.06, 0]}>
          <mesh material={METAL}><boxGeometry args={[1.1, 0.02, 0.4]} /></mesh>
          {[-0.3, -0.1, 0.1, 0.3].map((x) => (
            <mesh key={x} position={[x, 0.012, 0]} material={DARK}><boxGeometry args={[0.03, 0.005, 0.34]} /></mesh>
          ))}
          {env.touch && (
            <mesh position={[0, 0.12, 0]} scale={[1, 0.5, 0.7]}>
              <sphereGeometry args={[0.18, 16, 12]} />
              <meshStandardMaterial color="#e8b896" />
            </mesh>
          )}
        </group>
      )
    case 'antenna':
      return (
        <group position={[0, 0.2, 0]}>
          <Leg x={-0.55} h={0.16} y0={-0.16} /><Leg x={0.55} h={0.16} y0={-0.16} />
          <mesh rotation={[0, 0, Math.PI / 2]} material={BLACK}><cylinderGeometry args={[0.07, 0.07, 1.3, 16]} /></mesh>
          {Array.from({ length: 14 }, (_, i) => (
            <mesh key={i} position={[-0.33 + i * 0.05, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={COPPER}>
              <torusGeometry args={[0.085, 0.016, 6, 16]} />
            </mesh>
          ))}
        </group>
      )
    case 'varcap':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow><boxGeometry args={[0.5, 0.16, 0.5]} /><meshStandardMaterial color="#efefef" /></mesh>
          <Knob y={0.16} pos={part.pos ?? 0.5} />
        </group>
      )
    case 'lamp':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.06, 0]} material={METAL}><cylinderGeometry args={[0.14, 0.15, 0.12, 20]} /></mesh>
          <mesh position={[0, 0.25, 0]}>
            <sphereGeometry args={[0.2, 24, 16]} />
            <meshStandardMaterial color="#fffaf0" emissive="#ffcc55" emissiveIntensity={level * 3} transparent opacity={0.45 + level * 0.4} roughness={0.05} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.05, 0.006, 6, 16, Math.PI]} />
            <meshStandardMaterial color="#555" emissive="#ffb030" emissiveIntensity={level * 8} />
          </mesh>
          {level > 0.02 && <pointLight position={[0, 0.3, 0]} color="#ffd23f" intensity={level * 6} distance={4} />}
        </group>
      )
    case 'led':
      return (
        <group position={[0, 0.04, 0]}>
          <Leg x={-0.04} h={0.08} y0={0} /><Leg x={0.04} h={0.08} y0={0} />
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 0.03, 20]} />
            <meshStandardMaterial color={info.ledColor} transparent opacity={0.8} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.12, 20]} />
            <meshStandardMaterial color={info.ledColor} emissive={info.ledColor} emissiveIntensity={level * 5} transparent opacity={0.75} />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <sphereGeometry args={[0.085, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={info.ledColor} emissive={info.ledColor} emissiveIntensity={level * 5} transparent opacity={0.75} />
          </mesh>
          {level > 0.02 && <pointLight position={[0, 0.25, 0]} color={info.ledColor} intensity={level * 2} distance={2} />}
        </group>
      )
    case 'diode':
      return (
        <group>
          <Leg x={-ends} h={0.1} /><Leg x={ends} h={0.1} />
          <Lead x0={-ends} x1={ends} y={0.14} />
          <mesh position={[0, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} material={BLACK}><cylinderGeometry args={[0.07, 0.07, 0.36, 16]} /></mesh>
          <mesh position={[0.13, 0.14, 0]} rotation={[0, 0, Math.PI / 2]} material={METAL}><cylinderGeometry args={[0.072, 0.072, 0.05, 16]} /></mesh>
        </group>
      )
    case 'meter':
      // Dial facing up, needle swings with the current (full scale 300 µA).
      return (
        <group position={[0, 0.06, 0]}>
          <mesh position={[0, 0.06, 0]} castShadow><boxGeometry args={[0.9, 0.12, 0.5]} /><meshStandardMaterial color="#ececec" /></mesh>
          <mesh position={[0, 0.121, 0.05]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.36, 32, Math.PI * 0.2, Math.PI * 0.6]} /><meshBasicMaterial color="#fffdf2" /></mesh>
          <group position={[0, 0.125, 0.2]} rotation={[0, Math.PI * 0.3 * (1 - 2 * Math.max(-0.1, level)), 0]}>
            <mesh position={[0, 0, -0.16]} material={BLACK}><boxGeometry args={[0.012, 0.004, 0.32]} /></mesh>
          </group>
          <mesh position={[0, 0.123, -0.17]} material={GLASS}><boxGeometry args={[0.86, 0.004, 0.14]} /></mesh>
        </group>
      )
    case 'motor':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.17, 0]} material={METAL} castShadow><cylinderGeometry args={[0.26, 0.26, 0.34, 28]} /></mesh>
          <mesh position={[0, 0.345, 0]} material={BLACK}><cylinderGeometry args={[0.2, 0.2, 0.02, 28]} /></mesh>
          <mesh position={[0, 0.42, 0]} material={LEAD}><cylinderGeometry args={[0.02, 0.02, 0.14, 8]} /></mesh>
          <group ref={spin} position={[0, 0.48, 0]}>
            <mesh material={BLACK}><cylinderGeometry args={[0.07, 0.07, 0.05, 16]} /></mesh>
            {[0, 1, 2].map((i) => (
              <mesh key={i} rotation={[0.35, (i * Math.PI * 2) / 3, 0]} position={[Math.cos((i * Math.PI * 2) / 3) * 0.38, 0, -Math.sin((i * Math.PI * 2) / 3) * 0.38]}>
                <boxGeometry args={[0.62, 0.015, 0.2]} />
                <meshStandardMaterial color="#ffcc00" />
              </mesh>
            ))}
          </group>
        </group>
      )
    case 'speaker':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.09, 0]} material={BLACK} castShadow><cylinderGeometry args={[0.42, 0.4, 0.18, 32, 1, true]} /></mesh>
          <mesh position={[0, 0.185, 0]} rotation={[Math.PI / 2, 0, 0]} material={DARK}><torusGeometry args={[0.39, 0.03, 8, 32]} /></mesh>
          <group ref={cone} position={[0, 0.2, 0]}>
            <mesh rotation={[Math.PI, 0, 0]} position={[0, -0.07, 0]}>
              <coneGeometry args={[0.36, 0.14, 32, 1, true]} />
              <meshStandardMaterial color="#2a2a2a" side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.12, 0]} material={DARK}><sphereGeometry args={[0.08, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          </group>
        </group>
      )
    case 'switch':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.06, 0]} material={BLACK}><boxGeometry args={[0.7, 0.12, 0.3]} /></mesh>
          <mesh position={[0, 0.121, 0]} material={DARK}><boxGeometry args={[0.5, 0.004, 0.08]} /></mesh>
          <mesh position={[part.on ? 0.15 : -0.15, 0.16, 0]}>
            <boxGeometry args={[0.16, 0.1, 0.14]} />
            <meshStandardMaterial color={part.on ? '#2fbf5a' : '#e8e8e8'} />
          </mesh>
        </group>
      )
    case 'button':
      return (
        <group position={[0, 0.04, 0]}>
          <mesh position={[0, 0.05, 0]} material={BLACK}><boxGeometry args={[0.4, 0.1, 0.4]} /></mesh>
          <mesh position={[0, part.on ? 0.11 : 0.15, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.1, 24]} />
            <meshStandardMaterial color="#d8282b" />
          </mesh>
        </group>
      )
    case 'reed':
      return (
        <group position={[0, 0.16, 0]}>
          <Leg x={-ends} h={0.12} y0={-0.12} /><Leg x={ends} h={0.12} y0={-0.12} />
          <Lead x0={-ends} x1={-0.4} y={0} /><Lead x0={0.4} x1={ends} y={0} />
          <mesh rotation={[0, 0, Math.PI / 2]} material={GLASS}><capsuleGeometry args={[0.08, 0.6, 6, 16]} /></mesh>
          <mesh position={[-0.17, env.magnet ? 0 : 0.012, 0]} material={METAL}><boxGeometry args={[0.38, 0.012, 0.04]} /></mesh>
          <mesh position={[0.17, env.magnet ? 0 : -0.012, 0]} material={METAL}><boxGeometry args={[0.38, 0.012, 0.04]} /></mesh>
          {env.magnet && (
            <group position={[0, 0.35, 0]}>
              <mesh position={[-0.15, 0, 0]}><boxGeometry args={[0.3, 0.15, 0.25]} /><meshStandardMaterial color="#c22" /></mesh>
              <mesh position={[0.15, 0, 0]}><boxGeometry args={[0.3, 0.15, 0.25]} /><meshStandardMaterial color="#2655c9" /></mesh>
            </group>
          )}
        </group>
      )
    case 'battery':
      return (
        <group position={[0, 0.17, 0]}>
          <mesh position={[0, -0.06, 0]} material={BLACK}><boxGeometry args={[1.5, 0.08, 0.56]} /></mesh>
          {[-0.13, 0.13].map((z, i) => (
            <group key={z} position={[0, 0.03, z]} rotation={[0, i ? Math.PI : 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.12, 0.12, 1.1, 20]} /><meshStandardMaterial color="#2a62c9" metalness={0.3} roughness={0.4} /></mesh>
              <mesh position={[0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.122, 0.122, 0.5, 20]} /><meshStandardMaterial color="#e8b21c" metalness={0.3} roughness={0.4} /></mesh>
              <mesh position={[0.58, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={METAL}><cylinderGeometry args={[0.045, 0.045, 0.05, 12]} /></mesh>
            </group>
          ))}
        </group>
      )
    default:
      return null
  }
}

/** Rotary knob whose pointer follows a 0..1 setting. */
export const Knob = ({ y, pos }: { y: number; pos: number }) => (
  <group position={[0, y, 0]} rotation={[0, -(pos - 0.5) * Math.PI * 1.5, 0]}>
    <mesh position={[0, 0.05, 0]} castShadow><cylinderGeometry args={[0.17, 0.19, 0.1, 24]} /><meshStandardMaterial color="#2d2d30" /></mesh>
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[Math.cos((i * Math.PI) / 6) * 0.185, 0.05, Math.sin((i * Math.PI) / 6) * 0.185]} material={BLACK}>
        <boxGeometry args={[0.02, 0.09, 0.02]} />
      </mesh>
    ))}
    <mesh position={[0.08, 0.102, 0]} material={METAL}><boxGeometry args={[0.12, 0.005, 0.025]} /></mesh>
  </group>
)

/** Package on top of a multi-pin part: a chip, a transistor or a knob. */
export function ChipDetail({ kind, pos }: { kind: Kind; pos: number }) {
  switch (kind) {
    case 'npn': case 'pnp': case 'hfamp': case 'scr':
      return (
        <group position={[0, 0.08, 0]}>
          {[-0.08, 0, 0.08].map((x) => <Leg key={x} x={x} h={0.12} y0={0} />)}
          <mesh position={[0, 0.22, 0]} material={BLACK} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.2, 24, 1, false, Math.PI / 2, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.22, 0]} material={BLACK}><boxGeometry args={[0.3, 0.2, 0.002]} /></mesh>
        </group>
      )
    case 'rheostat':
      return (
        <group position={[0, 0.08, 0]}>
          <mesh position={[0, 0.03, 0]} material={METAL}><cylinderGeometry args={[0.26, 0.26, 0.06, 28]} /></mesh>
          <Knob y={0.06} pos={pos} />
        </group>
      )
    case 'seg7': return null // drawn by the board, which knows the segment levels
    default: {
      // DIP chip with legs along both long sides
      const legs = kind === 'fm' ? 4 : 7
      return (
        <group position={[0, 0.08, 0]}>
          <mesh position={[0, 0.06, 0]} material={BLACK} castShadow><boxGeometry args={[legs * 0.1 + 0.1, 0.09, 0.36]} /></mesh>
          <mesh position={[-(legs * 0.05) + 0.02, 0.106, 0.11]} rotation={[-Math.PI / 2, 0, 0]} material={DARK}><circleGeometry args={[0.025, 12]} /></mesh>
          {Array.from({ length: legs }, (_, i) => [-1, 1].map((s) => (
            <mesh key={`${i}${s}`} position={[-(legs - 1) * 0.05 + i * 0.1, 0.03, s * 0.2]} material={LEAD}>
              <boxGeometry args={[0.035, 0.06, 0.05]} />
            </mesh>
          )))}
        </group>
      )
    }
  }
}

/** Press-stud snap, like the kit's metal connectors. */
export const Stud = ({ at }: { at: [number, number, number] }) => (
  <group position={at}>
    <mesh material={METAL}><cylinderGeometry args={[0.12, 0.12, 0.025, 20]} /></mesh>
    <mesh position={[0, 0.03, 0]} material={METAL}><cylinderGeometry args={[0.065, 0.075, 0.04, 16]} /></mesh>
    <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]} material={METAL}><torusGeometry args={[0.05, 0.012, 6, 16]} /></mesh>
  </group>
)
