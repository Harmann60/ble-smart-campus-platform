// Preserve the original demo's 42 of 60 front seats and 38 of 40 back seats.
// Each true value represents one seated student. Spread arrivals across the room.
function area(name, capacity, occupied) {
  const seats = Array.from({ length: capacity }, (_, i) => (i * 17) % capacity < occupied)
  return { name, seats }
}

export function createSeating() {
  return [area('Front study area', 60, 42), area('Back study area', 40, 38)]
}

export function seatCounts(areas) {
  let capacity = 0
  let inside = 0
  for (const { seats } of areas) {
    capacity += seats.length
    inside += seats.filter(Boolean).length
  }
  return { inside, empty: capacity - inside, capacity }
}

// One arrival or departure per demo step. A full room can only lose a visitor.
export function moveVisitor(areas, tick) {
  const zone = (tick - 1) % areas.length
  const { seats } = areas[zone]
  const { inside } = seatCounts([areas[zone]])
  const entering = inside === 0 || (inside < seats.length && tick % 8 < 4)
  const candidates = seats.flatMap((taken, i) => (taken !== entering ? [i] : []))
  const seat = candidates[(tick * 7) % candidates.length]
  return areas.map((area, i) =>
    i === zone ? { ...area, seats: seats.map((taken, j) => (j === seat ? entering : taken)) } : area,
  )
}
