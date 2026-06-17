import { useEffect, useMemo, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Employee } from '../../shared/types'

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('TAILOR')
  const [saving, setSaving] = useState(false)

  async function refresh() {
    setLoading(true)
    try {
      const json = await apiFetch('/api/employees')
      setEmployees(json.data.employees ?? [])
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  const canAdd = useMemo(() => name.trim().length > 0, [name])

  async function addEmployee() {
    if (!canAdd) return
    setSaving(true)
    try {
      await apiFetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, role, is_active: 1 }),
      })
      setName('')
      setPhone('')
      setRole('TAILOR')
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">Employees</h1>
          <div className="mt-1 text-sm text-[var(--muted)]">Tailors and workers.</div>
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
        <div className="rounded-3xl border border-black/10 bg-white p-6">
          <div className="text-sm font-semibold text-[var(--ink)]">Add employee</div>
          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Phone (optional)</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[var(--ink)]">Role label</label>
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-black/30"
                placeholder="TAILOR / MASTER / HELPER"
              />
            </div>
            <button
              type="button"
              onClick={addEmployee}
              disabled={!canAdd || saving}
              className={cn(
                'w-full rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95',
                (!canAdd || saving) && 'opacity-60 hover:opacity-60',
              )}
            >
              Add employee
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-black/10 bg-white">
          <div className="border-b border-black/10 px-6 py-5">
            <div className="text-xs text-[var(--muted)]">
              Showing {employees.length}
              {loading ? ' (loading...)' : ''}
            </div>
          </div>

          <div className="divide-y divide-black/10">
            {employees.length === 0 && !loading ? (
              <div className="px-6 py-10 text-sm text-[var(--muted)]">No employees yet.</div>
            ) : (
              employees.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--ink)]">{e.name}</div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {e.role}
                      {e.phone ? ` · ${e.phone}` : ''}
                    </div>
                  </div>
                  <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                    #{e.id}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

