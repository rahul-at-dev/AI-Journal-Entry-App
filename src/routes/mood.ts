import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const moodRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

const moodScores: Record<string, number> = {
  happy: 8, excited: 9, calm: 7, productive: 8, neutral: 5, tired: 4, sad: 3, angry: 2, stressed: 3
}

// Get mood logs
moodRoutes.get('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const days = parseInt(c.req.query('days') || '30')
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM mood_logs WHERE user_id = ? AND logged_at >= datetime('now', '-' || ? || ' days') ORDER BY logged_at DESC`
  ).bind(userId, days).all()

  return c.json({ logs: results })
})

// Log mood
moodRoutes.post('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { mood, note, entry_id } = await c.req.json()
  if (!mood) return c.json({ error: 'Mood is required' }, 400)

  const id = crypto.randomUUID()
  const score = moodScores[mood] || 5

  await c.env.DB.prepare(
    'INSERT INTO mood_logs (id, user_id, mood, mood_score, note, entry_id, logged_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
  ).bind(id, userId, mood, score, note || null, entry_id || null).run()

  const log = await c.env.DB.prepare('SELECT * FROM mood_logs WHERE id = ?').bind(id).first()
  return c.json({ log }, 201)
})

// Get mood stats
moodRoutes.get('/stats', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const days = parseInt(c.req.query('days') || '30')
  const { results } = await c.env.DB.prepare(
    `SELECT mood, COUNT(*) as count, AVG(mood_score) as avg_score FROM mood_logs 
     WHERE user_id = ? AND logged_at >= datetime('now', '-' || ? || ' days') 
     GROUP BY mood ORDER BY count DESC`
  ).bind(userId, days).all()

  return c.json({ stats: results })
})

// Delete mood log
moodRoutes.delete('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  await c.env.DB.prepare('DELETE FROM mood_logs WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).run()
  return c.json({ success: true })
})
