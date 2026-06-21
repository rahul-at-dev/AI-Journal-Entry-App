import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const goalsRoutes = new Hono<{ Bindings: Env }>()
export const habitsRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

function genId() { return crypto.randomUUID() }

// ============ GOALS ============

goalsRoutes.get('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)
  const { results } = await c.env.DB.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all()
  return c.json({ goals: results })
})

goalsRoutes.post('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { title, description, category, target_date, target, unit } = await c.req.json()
  if (!title) return c.json({ error: 'Title required' }, 400)

  const id = genId()
  await c.env.DB.prepare(
    `INSERT INTO goals (id, user_id, title, description, category, target_date, target, unit, progress, status, created_at, updated_at) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
  ).bind(id, userId, title, description || '', category || 'Personal', target_date || null, target || 100, unit || '%').run()

  const goal = await c.env.DB.prepare('SELECT * FROM goals WHERE id = ?').bind(id).first()
  return c.json({ goal }, 201)
})

goalsRoutes.put('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const body = await c.req.json()
  const updates: string[] = []
  const values: any[] = []

  const fields = ['title', 'description', 'category', 'target_date', 'target', 'unit', 'progress', 'status']
  fields.forEach(f => {
    if (body[f] !== undefined) { updates.push(`${f} = ?`); values.push(body[f]) }
  })
  updates.push('updated_at = CURRENT_TIMESTAMP')
  values.push(c.req.param('id'), userId)

  await c.env.DB.prepare(`UPDATE goals SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`).bind(...values).run()
  const goal = await c.env.DB.prepare('SELECT * FROM goals WHERE id = ?').bind(c.req.param('id')).first()
  return c.json({ goal })
})

goalsRoutes.patch('/:id/progress', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { progress } = await c.req.json()
  const goal = await c.env.DB.prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).first() as any
  if (!goal) return c.json({ error: 'Goal not found' }, 404)

  const status = progress >= goal.target ? 'completed' : 'active'
  await c.env.DB.prepare(
    'UPDATE goals SET progress = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?'
  ).bind(progress, status, c.req.param('id'), userId).run()

  return c.json({ success: true, status })
})

goalsRoutes.delete('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)
  await c.env.DB.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).run()
  return c.json({ success: true })
})

// ============ HABITS ============

habitsRoutes.get('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { results: habits } = await c.env.DB.prepare('SELECT * FROM habits WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all()

  // Get completions for last 7 days
  const enriched = await Promise.all(habits.map(async (h: any) => {
    const { results: completions } = await c.env.DB.prepare(
      `SELECT completed_date FROM habit_completions WHERE habit_id = ? AND completed_date >= date('now', '-7 days') ORDER BY completed_date DESC`
    ).bind(h.id).all()

    // Calculate streak
    let streak = 0
    const today = new Date()
    for (let i = 0; i < 365; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const ds = d.toISOString().split('T')[0]
      const done = completions.some((c: any) => c.completed_date === ds)
      if (done) streak++
      else if (i > 0) break
    }

    return { ...h, completions: JSON.stringify(completions.map((c: any) => c.completed_date)), streak }
  }))

  return c.json({ habits: enriched })
})

habitsRoutes.post('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { name, description, frequency, color, icon } = await c.req.json()
  if (!name) return c.json({ error: 'Name required' }, 400)

  const id = genId()
  await c.env.DB.prepare(
    'INSERT INTO habits (id, user_id, name, description, frequency, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
  ).bind(id, userId, name, description || '', frequency || 'daily', color || '#6366f1', icon || '✓').run()

  const habit = await c.env.DB.prepare('SELECT * FROM habits WHERE id = ?').bind(id).first()
  return c.json({ habit }, 201)
})

habitsRoutes.post('/:id/complete', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { date } = await c.req.json()
  const completionDate = date || new Date().toISOString().split('T')[0]

  try {
    await c.env.DB.prepare(
      'INSERT OR IGNORE INTO habit_completions (id, habit_id, user_id, completed_date, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)'
    ).bind(genId(), c.req.param('id'), userId, completionDate).run()
  } catch (e) {
    // Already completed
  }

  return c.json({ success: true })
})

habitsRoutes.delete('/:id/complete/:date', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  await c.env.DB.prepare(
    'DELETE FROM habit_completions WHERE habit_id = ? AND user_id = ? AND completed_date = ?'
  ).bind(c.req.param('id'), userId, c.req.param('date')).run()

  return c.json({ success: true })
})

habitsRoutes.delete('/:id', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)
  await c.env.DB.prepare('DELETE FROM habits WHERE id = ? AND user_id = ?').bind(c.req.param('id'), userId).run()
  await c.env.DB.prepare('DELETE FROM habit_completions WHERE habit_id = ? AND user_id = ?').bind(c.req.param('id'), userId).run()
  return c.json({ success: true })
})
