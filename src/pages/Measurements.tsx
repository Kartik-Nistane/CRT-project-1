import { Link } from 'react-router-dom'

export default function Measurements() {
  return (
    <div>
      <h1 className="display-font text-2xl font-semibold tracking-tight text-[var(--ink)]">
        Measurements
      </h1>
      <div className="mt-2 text-sm text-[var(--muted)]">
        Measurements are managed per customer and garment type.
      </div>

      <div className="mt-6 rounded-3xl border border-black/10 bg-white p-6">
        <div className="text-sm font-semibold text-[var(--ink)]">Go to a customer</div>
        <div className="mt-2 text-sm text-[var(--muted)]">
          Open a customer profile to add a new measurement set or view saved sets.
        </div>
        <Link
          to="/customers"
          className="mt-5 inline-flex rounded-2xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] transition hover:opacity-95"
        >
          Open customers
        </Link>
      </div>
    </div>
  )
}

