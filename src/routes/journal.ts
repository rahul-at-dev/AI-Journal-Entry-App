import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const journalRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

function genId() { return crypto.randomUUID() }

function countWords(text: string): number {
  return text.replace(/<[^>]*>/g, '').trim().split(/\s+/).filter(w => w.length > 0).length
}

// Get all entries
journalRoutes.get('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const limit = parseInt(c.req.query('limit') || '50')
  const offset = parseInt(c.req.query('offset') || '0')
  const date = c.req.query('date')
  const isDraft = c.req.query('draft')

  let query = 'SELECT * FROM journal_entries WHERE user_id = ?'
  const params: any[] = [userId]

  if (date) {
    query += ' AND date(created_at) = ?'
    params.push(date)
  }
  if (isDraft !== undefined) {
    query += ' AND is_draft = ?'
    params.push(isDraft === 'true' ? 1 : 0)
  }

  query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
  params.push(limit, offset)

  const { results } = await c.env.DB.prepare(query).bind(...params).all()
  const total = await c.env.DB.prepare('SELECT COUNT(*) as count FROM journal_entries WHERE user_id = ?').bind(userId).first() as any
  
  return c.json({ entries: results, total: total?.count || 0 })
})

// Search entries
journalRoutes.get('/search', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const q = c.req.query('q') || ''
  const mood = c.req.query('mood') || ''
  const category = c.req.query('category') || ''
  const dateFrom = c.req.query('dateFrom') || ''
  const dateTo = c.req.query('dateTo') || ''

  let query = 'SELECT * FROM journal_entries WHERE user_id = ?'
  const params: any[] = [userId]

  if (q) {
    query += ' AND (title LIKE ? OR content LIKE ?)'
    params.push(`%${q}%`, `%${q}%`)
  }
  if (mood) {
    query += ' AND mood = ?'
    params.push(mood)
  }
  if (category) {
    query += ' AND category = ?'
    params.push(category)
  }
  if (dateFrom) {
    query += ' AND date(created_at) >= ?'
    params.push(dateFrom)
  }
  if (dateTo) {
    query += ' AND date(created_at) <= ?'
    params.push(dateTo)
  }

  query += ' ORDER BY created_at DESC LIMIT 50'
  const { results } = await c.env.DB.prepare(query).bind(...params).all()
  return c.json({ entries: results })
})

// Get single entry
journalRoutes.get('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const entry = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).first()
  if (!entry) return c.json({ error: 'Entry not found' }, 404)
  return c.json({ entry })
})

// Create entry
journalRoutes.post('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const body = await c.req.json()
  const { title, content, mood, category, tags, is_draft } = body

  if (!title) return c.json({ error: 'Title is required' }, 400)

  const id = genId()
  const wordCount = countWords(content || '')
  const tagsJson = JSON.stringify(Array.isArray(tags) ? tags : [])

  await c.env.DB.prepare(
    `INSERT INTO journal_entries (id, user_id, title, content, mood, category, tags, is_draft, word_count, created_at, updated_at) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
  ).bind(id, userId, title, content || '', mood || null, category || 'Personal', tagsJson, is_draft ? 1 : 0, wordCount).run()

  // Log mood if provided
  if (mood) {
    const moodScores: Record<string, number> = { happy: 8, excited: 9, calm: 7, productive: 8, neutral: 5, tired: 4, sad: 3, angry: 2, stressed: 3 }
    await c.env.DB.prepare(
      'INSERT INTO mood_logs (id, user_id, mood, mood_score, entry_id, logged_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
    ).bind(genId(), userId, mood, moodScores[mood] || 5, id).run()
  }

  const entry = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE id = ?').bind(id).first()
  return c.json({ entry }, 201)
})

// Update entry
journalRoutes.put('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const existing = await c.env.DB.prepare('SELECT id FROM journal_entries WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).first()
  if (!existing) return c.json({ error: 'Entry not found' }, 404)

  const body = await c.req.json()
  const updates: string[] = []
  const values: any[] = []

  if (body.title !== undefined) { updates.push('title = ?'); values.push(body.title) }
  if (body.content !== undefined) {
    updates.push('content = ?'); values.push(body.content)
    updates.push('word_count = ?'); values.push(countWords(body.content))
  }
  if (body.mood !== undefined) { updates.push('mood = ?'); values.push(body.mood) }
  if (body.category !== undefined) { updates.push('category = ?'); values.push(body.category) }
  if (body.tags !== undefined) { updates.push('tags = ?'); values.push(JSON.stringify(body.tags)) }
  if (body.is_draft !== undefined) { updates.push('is_draft = ?'); values.push(body.is_draft ? 1 : 0) }
  if (body.ai_analysis !== undefined) { updates.push('ai_analysis = ?'); values.push(body.ai_analysis) }

  updates.push('updated_at = CURRENT_TIMESTAMP')
  values.push(c.req.param('id'))

  await c.env.DB.prepare(`UPDATE journal_entries SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run()

  const entry = await c.env.DB.prepare('SELECT * FROM journal_entries WHERE id = ?').bind(c.req.param('id')).first()
  return c.json({ entry })
})

// Delete entry
journalRoutes.delete('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const existing = await c.env.DB.prepare('SELECT id FROM journal_entries WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).first()
  if (!existing) return c.json({ error: 'Entry not found' }, 404)

  await c.env.DB.prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).run()
  return c.json({ success: true })
})
