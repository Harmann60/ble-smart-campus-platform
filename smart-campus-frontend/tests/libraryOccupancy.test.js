import test from 'node:test'
import assert from 'node:assert/strict'
import { createSeating, moveVisitor, seatCounts } from '../src/libraryOccupancy.js'
import { createSimulation, advance, stopClass } from '../src/simulation.js'

test('the two original study areas start with 80 students and 20 empty seats', () => {
  const areas = createSeating()
  assert.deepEqual(seatCounts([areas[0]]), { inside: 42, empty: 18, capacity: 60 })
  assert.deepEqual(seatCounts([areas[1]]), { inside: 38, empty: 2, capacity: 40 })
  assert.deepEqual(seatCounts(areas), { inside: 80, empty: 20, capacity: 100 })
})

test('each demo step changes one seat even when there is no class', () => {
  const state = stopClass(createSimulation(), Date.now())
  const next = advance(state)
  assert.deepEqual(seatCounts(next.seating), { inside: 81, empty: 19, capacity: 100 })
  assert.equal(seatCounts(state.seating).inside, 80)
  assert.equal(state.loans, next.loans)
})

test('the seat count stays consistent through arrivals and departures', () => {
  let areas = createSeating()
  for (let i = 1; i <= 500; i++) {
    const next = moveVisitor(areas, i)
    const counts = seatCounts(next)
    assert.equal(counts.inside + counts.empty, 100)
    assert.equal(Math.abs(counts.inside - seatCounts(areas).inside), 1)
    areas = next
  }
  assert.equal(seatCounts(moveVisitor([{ seats: [true, true] }], 1)).inside, 1)
  assert.equal(seatCounts(moveVisitor([{ seats: [false, false] }], 4)).inside, 1)
})
