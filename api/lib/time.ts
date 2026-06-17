export function nowIso() {
  return new Date().toISOString()
}

export function addDaysIso(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

