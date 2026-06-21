import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const tagsRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

// Get all tags used by user
tagsRoutes.get('/', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { results } = await c.env.DB.prepare(
    `SELECT DISTINCT json_each.value as tag FROM journal_entries, json_each(tags) WHERE user_id = ? AND tags != '[]' ORDER BY tag`
  ).bind(userId).all()

  const tags = results.map((r: any) => r.tag).filter(Boolean)
  return c.json({ tags })
})
