import { Hono } from 'hono'
import { SignJWT, jwtVerify } from 'jose'
import { Env } from '../index'

export const authRoutes = new Hono<{ Bindings: Env }>()

const JWT_EXPIRY = '7d'

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', data, { name: 'PBKDF2' }, false, ['deriveBits'])
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    key, 256
  )
  const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('')
  const hashHex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${saltHex}:${hashHex}`
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    const [saltHex, hashHex] = hash.split(':')
    const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map(b => parseInt(b, 16)))
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const key = await crypto.subtle.importKey('raw', data, { name: 'PBKDF2' }, false, ['deriveBits'])
    const derivedBits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      key, 256
    )
    const newHashHex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('')
    return newHashHex === hashHex
  } catch { return false }
}

async function createToken(userId: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
  )
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(key)
}

export async function verifyToken(token: string, secret: string): Promise<string | null> {
  try {
    const key = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
    )
    const { payload } = await jwtVerify(token, key)
    return payload.sub as string
  } catch { return null }
}

function generateId(): string {
  return crypto.randomUUID()
}

// Register
authRoutes.post('/register', async (c) => {
  const { name, email, password } = await c.req.json()
  if (!name || !email || !password) return c.json({ error: 'Name, email and password required' }, 400)
  if (password.length < 8) return c.json({ error: 'Password must be at least 8 characters' }, 400)

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (existing) return c.json({ error: 'Email already registered' }, 400)

  const id = generateId()
  const hash = await hashPassword(password)
  await c.env.DB.prepare(
    'INSERT INTO users (id, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)'
  ).bind(id, email.toLowerCase(), name, hash).run()

  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const token = await createToken(id, secret)
  const user = await c.env.DB.prepare('SELECT id, email, name, avatar, bio, timezone, theme, reminder_enabled, reminder_time, created_at FROM users WHERE id = ?').bind(id).first()
  return c.json({ token, user })
})

// Login
authRoutes.post('/login', async (c) => {
  const { email, password } = await c.req.json()
  if (!email || !password) return c.json({ error: 'Email and password required' }, 400)

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email.toLowerCase()).first() as any
  if (!user) return c.json({ error: 'Invalid email or password' }, 401)

  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) return c.json({ error: 'Invalid email or password' }, 401)

  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const token = await createToken(user.id, secret)
  const { password_hash, ...safeUser } = user
  return c.json({ token, user: safeUser })
})

// Demo login
authRoutes.post('/demo', async (c) => {
  const demoEmail = 'demo@mindscribe.app'
  let user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(demoEmail).first() as any

  if (!user) {
    const id = generateId()
    const hash = await hashPassword('demo1234')
    await c.env.DB.prepare(
      'INSERT INTO users (id, email, name, password_hash, bio, created_at, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)'
    ).bind(id, demoEmail, 'Demo User', hash, 'Welcome to MindScribe! This is a demo account to explore the app.').run()

    // Create sample entries for demo
    const sampleEntries = [
      { title: 'A New Beginning', content: '<p>Today I started journaling seriously. I feel like this could be a turning point in my life. I\'ve been feeling a bit scattered lately, and I think having a place to collect my thoughts will help me stay grounded.</p><p>I went for a morning run today - first time in weeks. The crisp air felt amazing.</p>', mood: 'excited', category: 'Personal', tags: ['gratitude', 'health', 'beginning'] },
      { title: 'Productive Wednesday', content: '<p>Finished the project proposal that has been sitting on my desk for two weeks. Such a relief! My manager seemed happy with the results.</p><p>In the evening, I cooked dinner from scratch - tried a new pasta recipe. It turned out pretty well!</p>', mood: 'productive', category: 'Work', tags: ['work', 'cooking', 'achievement'] },
      { title: 'Reflective Evening', content: '<p>Had a quiet evening at home. Been thinking a lot about where I want to be in five years. What does success look like to me? Not sure yet, but I feel like I\'m getting closer to figuring it out.</p>', mood: 'calm', category: 'Personal', tags: ['reflection', 'future', 'goals'] },
      { title: 'Grateful Today', content: '<p>Woke up feeling genuinely grateful today. For my health, my family, my opportunities. Sometimes it\'s easy to get caught up in what you don\'t have and forget about all the blessings.</p><p>Spent the afternoon reading - finished two chapters of my current book.</p>', mood: 'happy', category: 'Personal', tags: ['gratitude', 'reading', 'mindfulness'] },
      { title: 'Challenging Day', content: '<p>Rough day at work. A presentation didn\'t go as planned and I feel like I let myself down. But you know what? Every setback is a setup for a comeback.</p><p>I reminded myself: imperfection is part of growth. Tomorrow I\'ll prepare better.</p>', mood: 'stressed', category: 'Work', tags: ['work', 'challenge', 'growth'] },
    ]

    const userId = (await c.env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(demoEmail).first() as any)?.id || id
    for (const e of sampleEntries) {
      const eid = generateId()
      const words = e.content.replace(/<[^>]*>/g, '').split(/\s+/).filter(w => w).length
      await c.env.DB.prepare(
        'INSERT INTO journal_entries (id, user_id, title, content, mood, category, tags, word_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime(\'now\', \'-\' || ? || \' days\'), CURRENT_TIMESTAMP)'
      ).bind(eid, userId, e.title, e.content, e.mood, e.category, JSON.stringify(e.tags), words, Math.floor(Math.random() * 14)).run()
    }

    // Sample moods
    const moods = ['happy','calm','productive','excited','neutral','tired']
    for (let i = 0; i < 20; i++) {
      const mood = moods[Math.floor(Math.random() * moods.length)]
      const moodScores: Record<string, number> = { happy: 8, calm: 7, productive: 8, excited: 9, neutral: 5, tired: 4 }
      await c.env.DB.prepare(
        'INSERT INTO mood_logs (id, user_id, mood, mood_score, logged_at) VALUES (?, ?, ?, ?, datetime(\'now\', \'-\' || ? || \' hours\'))'
      ).bind(generateId(), userId, mood, moodScores[mood] || 5, i * 8).run()
    }

    user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(demoEmail).first() as any
  }

  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const token = await createToken(user.id, secret)
  const { password_hash, ...safeUser } = user
  return c.json({ token, user: safeUser })
})

// Get current user
authRoutes.get('/me', async (c) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return c.json({ error: 'Unauthorized' }, 401)
  
  const token = authHeader.slice(7)
  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const userId = await verifyToken(token, secret)
  if (!userId) return c.json({ error: 'Invalid token' }, 401)

  const user = await c.env.DB.prepare('SELECT id, email, name, avatar, bio, timezone, theme, reminder_enabled, reminder_time, created_at FROM users WHERE id = ?').bind(userId).first()
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json({ user })
})

// Update profile
authRoutes.put('/profile', async (c) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return c.json({ error: 'Unauthorized' }, 401)
  const token = authHeader.slice(7)
  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const userId = await verifyToken(token, secret)
  if (!userId) return c.json({ error: 'Invalid token' }, 401)

  const body = await c.req.json()
  const updates: string[] = []
  const values: any[] = []

  if (body.name !== undefined) { updates.push('name = ?'); values.push(body.name) }
  if (body.email !== undefined) { updates.push('email = ?'); values.push(body.email.toLowerCase()) }
  if (body.bio !== undefined) { updates.push('bio = ?'); values.push(body.bio) }
  if (body.timezone !== undefined) { updates.push('timezone = ?'); values.push(body.timezone) }
  if (body.theme !== undefined) { updates.push('theme = ?'); values.push(body.theme) }
  if (body.reminder_enabled !== undefined) { updates.push('reminder_enabled = ?'); values.push(body.reminder_enabled) }
  if (body.reminder_time !== undefined) { updates.push('reminder_time = ?'); values.push(body.reminder_time) }

  if (updates.length === 0) return c.json({ error: 'No fields to update' }, 400)
  
  updates.push('updated_at = CURRENT_TIMESTAMP')
  values.push(userId)
  await c.env.DB.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run()
  
  const user = await c.env.DB.prepare('SELECT id, email, name, avatar, bio, timezone, theme, reminder_enabled, reminder_time, created_at FROM users WHERE id = ?').bind(userId).first()
  return c.json({ user })
})

// Change password
authRoutes.put('/password', async (c) => {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return c.json({ error: 'Unauthorized' }, 401)
  const token = authHeader.slice(7)
  const secret = c.env.JWT_SECRET || 'mindscribe-secret-key-2024'
  const userId = await verifyToken(token, secret)
  if (!userId) return c.json({ error: 'Invalid token' }, 401)

  const { password } = await c.req.json()
  if (!password || password.length < 8) return c.json({ error: 'Password must be at least 8 characters' }, 400)

  const hash = await hashPassword(password)
  await c.env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').bind(hash, userId).run()
  return c.json({ success: true })
})
