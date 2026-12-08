import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const databasePath = resolve(process.env.DATABASE_PATH || 'data/notes.sqlite')
mkdirSync(dirname(databasePath), { recursive: true })
const db = new DatabaseSync(databasePath)
db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`)

const app = express()
app.use(express.json({ limit: '128kb' }))

function readNote(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  if (!title || title.length > 120 || !content || content.length > 10000) return null
  return { title, content }
}

app.get('/api/notes', (_req, res) => {
  res.json(db.prepare('SELECT * FROM notes ORDER BY updated_at DESC, id DESC').all())
})

app.post('/api/notes', (req, res) => {
  const note = readNote(req.body)
  if (!note) return res.status(400).json({ error: 'Enter a title (1–120 characters) and content (1–10,000 characters).' })
  const created = db.prepare('INSERT INTO notes (title, content, updated_at) VALUES (?, ?, ?) RETURNING *')
    .get(note.title, note.content, new Date().toISOString())
  res.status(201).json(created)
})

app.put('/api/notes/:id', (req, res) => {
  const note = readNote(req.body)
  if (!note) return res.status(400).json({ error: 'Enter a title (1–120 characters) and content (1–10,000 characters).' })
  const updated = db.prepare('UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ? RETURNING *')
    .get(note.title, note.content, new Date().toISOString(), req.params.id)
  if (!updated) return res.status(404).json({ error: 'Note not found.' })
  res.json(updated)
})

app.delete('/api/notes/:id', (req, res) => {
  const removed = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id)
  if (!removed.changes) return res.status(404).json({ error: 'Note not found.' })
  res.sendStatus(204)
})

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }))
app.use(express.static(resolve('dist')))
app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Note is too large.' })
  console.error(error)
  res.status(500).json({ error: 'Something went wrong. Try again.' })
})

app.listen(process.env.PORT || 3000, '0.0.0.0')
