export function normalizePhone(input: string) {
  return input.replace(/[^\d+]/g, '').trim()
}

