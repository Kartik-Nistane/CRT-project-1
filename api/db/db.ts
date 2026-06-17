import fs from 'fs'
import path from 'path'
import initSqlJs from 'sql.js'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const defaultDbPath = path.join(__dirname, '..', '..', 'data', 'suidhaga.sqlite')
const dbPath = process.env.SUIDHAGA_DB_PATH ?? defaultDbPath

fs.mkdirSync(path.dirname(dbPath), { recursive: true })

const SQL = await initSqlJs({})

const raw = fs.existsSync(dbPath) ? fs.readFileSync(dbPath) : null
const db = raw ? new SQL.Database(new Uint8Array(raw)) : new SQL.Database()

function persist() {
  const data = db.export()
  fs.writeFileSync(dbPath, Buffer.from(data))
}

type RunResult = { changes: number; lastInsertRowid: number }

function prepare(sql: string) {
  return {
    get: (...params: unknown[]) => {
      const stmt = db.prepare(sql)
      stmt.bind(params as any)
      const row = stmt.step() ? stmt.getAsObject() : undefined
      stmt.free()
      return row
    },
    all: (...params: unknown[]) => {
      const stmt = db.prepare(sql)
      stmt.bind(params as any)
      const rows: Array<Record<string, unknown>> = []
      while (stmt.step()) rows.push(stmt.getAsObject())
      stmt.free()
      return rows
    },
    run: (...params: unknown[]): RunResult => {
      const stmt = db.prepare(sql)
      stmt.bind(params as any)
      while (stmt.step()) {}
      stmt.free()

      const changesRow = db.exec('SELECT changes() as changes, last_insert_rowid() as lastInsertRowid')
      const values = changesRow?.[0]?.values?.[0] as [number, number] | undefined
      persist()
      return {
        changes: values?.[0] ?? 0,
        lastInsertRowid: values?.[1] ?? 0,
      }
    },
  }
}

function exec(sql: string) {
  db.exec(sql)
  persist()
}

function transaction<T>(fn: () => T) {
  return () => {
    db.exec('BEGIN')
    try {
      const result = fn()
      db.exec('COMMIT')
      persist()
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
}

const adapter = { exec, prepare, transaction }

adapter.exec("PRAGMA foreign_keys = ON;")

export default adapter
