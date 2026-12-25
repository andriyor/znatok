import { describe, expect, it } from 'vitest'
import { ghostOf, type Carry } from './carry'

const carry = (c: Partial<Carry>): Carry => ({ code: 2, rot: 0, flip: false, drag: true, x: 0, y: 0, ...c })

describe('ghostOf', () => {
  it('lays a new two-pin part from the stud along its rotation', () => {
    expect(ghostOf(carry({ code: 4 }), [2, 2])).toMatchObject({ a: [2, 2], b: [5, 2] })
    expect(ghostOf(carry({ code: 4, rot: 1 }), [2, 2])).toMatchObject({ a: [2, 2], b: [2, 5] })
  })

  it('moves an existing part by the grab offset and turns it about the grab stud', () => {
    const base = { id: 'w', code: 3, a: [1, 1] as [number, number], b: [3, 1] as [number, number], over: [[2, 1]] as [number, number][] }
    expect(ghostOf(carry({ code: 3, base, grab: [2, 1] }), [5, 4])).toMatchObject({ id: 'w', a: [4, 4], b: [6, 4], over: [[5, 4]] })
    expect(ghostOf(carry({ code: 3, base, grab: [2, 1], rot: 1 }), [2, 1])).toMatchObject({ a: [2, 0], b: [2, 2] })
  })

  it('turns a chip about the grab stud and keeps its pins in step', () => {
    const base = { id: 'c', code: 52, a: [3, 3] as [number, number], rot: 0 }
    expect(ghostOf(carry({ code: 52, base, grab: [3, 3], rot: 1 }), [3, 3])).toMatchObject({ a: [3, 3], rot: 1 })
  })
})
