import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const analyticsRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

// Dashboard stats
analyticsRoutes.get('/stats', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  // Total entries
  const totalRes = await c.env.DB.prepare('SELECT COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0').bind(userId).first() as any
  const totalEntries = totalRes?.count || 0

  // Total words
  const wordsRes = await c.env.DB.prepare('SELECT SUM(word_count) as total FROM journal_entries WHERE user_id = ? AND is_draft = 0').bind(userId).first() as any
  const totalWords = wordsRes?.total || 0

  // Avg words per entry
  const avgWords = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0

  // This month entries
  const monthRes = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0 AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')"
  ).bind(userId).first() as any
  const thisMonthEntries = monthRes?.count || 0

  // Most frequent mood
  const moodRes = await c.env.DB.prepare(
    "SELECT mood, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND mood IS NOT NULL GROUP BY mood ORDER BY count DESC LIMIT 1"
  ).bind(userId).first() as any
  const mostFrequentMood = moodRes?.mood || null

  // Calculate streak
  const { results: entryDates } = await c.env.DB.prepare(
    "SELECT DISTINCT date(created_at) as entry_date FROM journal_entries WHERE user_id = ? AND is_draft = 0 ORDER BY entry_date DESC"
  ).bind(userId).all()

  let currentStreak = 0
  let longestStreak = 0
  let tempStreak = 0

  if (entryDates.length > 0) {
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    const firstDate = (entryDates[0] as any).entry_date

    if (firstDate === today || firstDate === yesterday) {
      currentStreak = 1
      for (let i = 1; i < entryDates.length; i++) {
        const prev = new Date((entryDates[i - 1] as any).entry_date)
        const curr = new Date((entryDates[i] as any).entry_date)
        const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24)
        if (diff === 1) currentStreak++
        else break
      }
    }

    // Longest streak
    tempStreak = 1
    for (let i = 1; i < entryDates.length; i++) {
      const prev = new Date((entryDates[i - 1] as any).entry_date)
      const curr = new Date((entryDates[i] as any).entry_date)
      const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24)
      if (diff === 1) { tempStreak++; longestStreak = Math.max(longestStreak, tempStreak) }
      else { tempStreak = 1 }
    }
    longestStreak = Math.max(longestStreak, currentStreak, 1)
  }

  // Weekly activity (by day of week)
  const { results: weeklyActivity } = await c.env.DB.prepare(
    "SELECT strftime('%w', created_at) as day_index, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-7 days') GROUP BY day_index"
  ).bind(userId).all()

  // Daily activity (last 30 days)
  const { results: dailyActivity } = await c.env.DB.prepare(
    "SELECT date(created_at) as date, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-30 days') GROUP BY date ORDER BY date"
  ).bind(userId).all()

  // Daily words (last 14 days)
  const { results: dailyWords } = await c.env.DB.prepare(
    "SELECT date(created_at) as date, SUM(word_count) as total_words FROM journal_entries WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-14 days') GROUP BY date ORDER BY date"
  ).bind(userId).all()

  // Mood distribution
  const { results: moodDist } = await c.env.DB.prepare(
    "SELECT mood, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND mood IS NOT NULL AND is_draft = 0 GROUP BY mood"
  ).bind(userId).all()

  const moodDistribution: Record<string, number> = {}
  moodDist.forEach((m: any) => { if (m.mood) moodDistribution[m.mood] = m.count })

  // Category distribution
  const { results: catDist } = await c.env.DB.prepare(
    "SELECT category, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0 GROUP BY category"
  ).bind(userId).all()

  const categoryDistribution: Record<string, number> = {}
  catDist.forEach((c: any) => { if (c.category) categoryDistribution[c.category] = c.count })

  // Hourly activity
  const { results: hourlyActivity } = await c.env.DB.prepare(
    "SELECT CAST(strftime('%H', created_at) AS INTEGER) as hour, COUNT(*) as count FROM journal_entries WHERE user_id = ? AND is_draft = 0 GROUP BY hour ORDER BY hour"
  ).bind(userId).all()

  return c.json({
    stats: {
      totalEntries, totalWords, avgWords, thisMonthEntries,
      mostFrequentMood, currentStreak, longestStreak,
      weeklyActivity, dailyActivity, dailyWords,
      moodDistribution, categoryDistribution, hourlyActivity
    }
  })
})

// Calendar data
analyticsRoutes.get('/calendar', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const month = parseInt(c.req.query('month') || String(new Date().getMonth() + 1))
  const year = parseInt(c.req.query('year') || String(new Date().getFullYear()))

  const monthStr = String(month).padStart(2, '0')
  const { results } = await c.env.DB.prepare(
    `SELECT date(created_at) as date, COUNT(*) as count, mood FROM journal_entries 
     WHERE user_id = ? AND strftime('%Y-%m', created_at) = ? 
     GROUP BY date(created_at) ORDER BY date`
  ).bind(userId, `${year}-${monthStr}`).all()

  const entriesByDate: Record<string, number> = {}
  const moodByDate: Record<string, string> = {}

  results.forEach((r: any) => {
    if (r.date) {
      entriesByDate[r.date] = r.count
      if (r.mood) moodByDate[r.date] = r.mood
    }
  })

  return c.json({ entriesByDate, moodByDate })
})
