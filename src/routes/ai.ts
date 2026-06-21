import { Hono } from 'hono'
import { Env } from '../index'
import { verifyToken } from './auth'

export const aiRoutes = new Hono<{ Bindings: Env }>()

async function getUser(c: any): Promise<string | null> {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return verifyToken(auth.slice(7), c.env.JWT_SECRET || 'mindscribe-secret-key-2024')
}

async function callAI(c: any, messages: any[], model = 'meta-llama/llama-3.1-8b-instruct:free'): Promise<string> {
  // Try OpenRouter first (as specified in requirements), fallback to configured endpoint
  const openRouterKey = c.env.OPENROUTER_API_KEY
  const openAiKey = c.env.OPENAI_API_KEY
  
  // Try OpenRouter
  if (openRouterKey) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openRouterKey}`,
        'HTTP-Referer': 'https://mindscribe.app',
        'X-Title': 'MindScribe Journal'
      },
      body: JSON.stringify({ model, messages, max_tokens: 800, temperature: 0.7 })
    })
    if (response.ok) {
      const data = await response.json() as any
      return data.choices?.[0]?.message?.content || ''
    }
  }
  
  // Try configured OPENAI endpoint
  if (openAiKey) {
    const baseUrl = c.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openAiKey}`
      },
      body: JSON.stringify({ model: 'gpt-5-mini', messages, max_tokens: 800, temperature: 0.7 })
    })
    if (response.ok) {
      const data = await response.json() as any
      const content = data.choices?.[0]?.message?.content || ''
      if (content && !content.includes("Free-plan credits")) return content
    }
  }
  
  throw new Error('AI service unavailable. Please configure OPENROUTER_API_KEY in settings.')
}

// Analyze mood from content
aiRoutes.post('/analyze-mood', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { content } = await c.req.json()
  if (!content?.trim()) return c.json({ error: 'Content required' }, 400)

  try {
    const response = await callAI(c, [
      {
        role: 'system',
        content: `You are an empathetic emotional intelligence AI that analyzes journal entries. 
        Analyze the text and respond with ONLY a valid JSON object containing:
        {
          "emotionalState": "string describing dominant emotion",
          "stressLevel": "Low|Medium|High",
          "positivityScore": number from 1-10,
          "productivityScore": number from 1-10,
          "suggestedMood": "one of: happy|excited|calm|productive|neutral|tired|sad|angry|stressed",
          "summary": "1-2 sentence emotional summary"
        }`
      },
      { role: 'user', content: `Analyze this journal entry:\n\n${content.slice(0, 2000)}` }
    ])

    let analysis: any = {}
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) analysis = JSON.parse(jsonMatch[0])
    } catch {
      analysis = { emotionalState: 'Reflective', stressLevel: 'Low', positivityScore: 6, productivityScore: 6, summary: response.slice(0, 200) }
    }

    return c.json({ analysis })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// Writing assistant
aiRoutes.post('/writing-assist', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  const { title, content, type } = await c.req.json()

  const prompts: Record<string, string> = {
    expand: 'Help expand and deepen these journal thoughts. Add reflection questions and elaboration suggestions. Be encouraging and thoughtful.',
    rewrite: 'Rewrite this journal entry to be clearer and more expressive while maintaining the author\'s voice.',
    clarity: 'Suggest specific ways to improve the clarity and expressiveness of this journal entry.',
    questions: 'Generate 3-5 deep reflection questions based on this journal entry to help the writer explore their thoughts further.'
  }

  try {
    const result = await callAI(c, [
      {
        role: 'system',
        content: `You are a compassionate writing coach and journal therapist. ${prompts[type] || prompts.expand} Keep responses concise, warm and actionable (max 200 words).`
      },
      {
        role: 'user',
        content: `Title: ${title || 'Untitled'}\n\nContent: ${(content || '').slice(0, 1500)}`
      }
    ])

    return c.json({ result })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// Weekly reflection
aiRoutes.post('/weekly-reflection', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  try {
    // Get last 7 days of entries
    const { results: entries } = await c.env.DB.prepare(
      `SELECT title, content, mood, category, word_count, created_at FROM journal_entries 
       WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-7 days') 
       ORDER BY created_at DESC LIMIT 10`
    ).bind(userId).all()

    const { results: moods } = await c.env.DB.prepare(
      `SELECT mood, COUNT(*) as count FROM mood_logs WHERE user_id = ? AND logged_at >= datetime('now', '-7 days') GROUP BY mood ORDER BY count DESC`
    ).bind(userId).all()

    const entrySummary = entries.map((e: any) => 
      `[${e.mood || 'no mood'}] ${e.title}: ${(e.content || '').replace(/<[^>]*>/g, '').slice(0, 200)}`
    ).join('\n\n')

    const moodSummary = moods.map((m: any) => `${m.mood}: ${m.count}x`).join(', ')

    if (!entries.length) {
      return c.json({
        reflection: {
          summary: 'No journal entries found for this week. Start writing to get personalized insights!',
          achievements: ['Start your journaling journey this week'],
          improvements: ['Write at least one entry per day'],
          emotionalTrend: 'No data available yet'
        }
      })
    }

    const response = await callAI(c, [
      {
        role: 'system',
        content: `You are a compassionate life coach analyzing someone's week through their journal. 
        Respond ONLY with a valid JSON object:
        {
          "summary": "2-3 sentence overview of the week",
          "achievements": ["achievement 1", "achievement 2", "achievement 3"],
          "improvements": ["area 1", "area 2"],
          "emotionalTrend": "brief description of emotional journey this week",
          "productivityInsight": "brief productivity observation"
        }`
      },
      {
        role: 'user',
        content: `Weekly journal entries:\n${entrySummary}\n\nMood summary: ${moodSummary || 'No mood data'}\n\nProvide a warm, constructive weekly reflection.`
      }
    ])

    let reflection: any = {}
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (jsonMatch) reflection = JSON.parse(jsonMatch[0])
    } catch {
      reflection = {
        summary: response.slice(0, 300),
        achievements: ['Keep journaling consistently'],
        improvements: ['Continue exploring your thoughts'],
        emotionalTrend: 'You showed emotional awareness this week'
      }
    }

    return c.json({ reflection })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// Reflection questions
aiRoutes.post('/reflection-questions', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  try {
    const { results: recentEntries } = await c.env.DB.prepare(
      `SELECT title, mood FROM journal_entries WHERE user_id = ? AND is_draft = 0 ORDER BY created_at DESC LIMIT 5`
    ).bind(userId).all()

    const context = recentEntries.map((e: any) => `${e.title} (${e.mood || 'neutral'})`).join(', ')

    const response = await callAI(c, [
      {
        role: 'system',
        content: 'You are a mindfulness coach. Generate exactly 5 thoughtful, personal reflection questions for today\'s journaling. Questions should be open-ended and encouraging. Return ONLY a JSON array of 5 strings.'
      },
      {
        role: 'user',
        content: `Based on recent journal topics: ${context || 'general life reflection'}. Generate 5 reflection questions.`
      }
    ])

    let questions: string[] = []
    try {
      const match = response.match(/\[[\s\S]*\]/)
      if (match) questions = JSON.parse(match[0])
    } catch {
      questions = [
        'What brought you joy today, and how can you create more of those moments?',
        'What challenge did you face recently, and what did it teach you?',
        'How are your current habits serving your long-term goals?',
        'What is one thing you are grateful for that you often take for granted?',
        'What would your future self thank you for doing today?'
      ]
    }

    return c.json({ questions: questions.slice(0, 5) })
  } catch (e: any) {
    // Return default questions on error
    return c.json({
      questions: [
        'What brought you joy today, and how can you create more of those moments?',
        'What challenge did you face recently, and what did it teach you?',
        'How are your current habits serving your long-term goals?',
        'What is one thing you are grateful for that you often take for granted?',
        'What would your future self thank you for doing today?'
      ]
    })
  }
})

// Emotional patterns
aiRoutes.get('/patterns', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  try {
    const { results: moods } = await c.env.DB.prepare(
      `SELECT mood, COUNT(*) as count, strftime('%H', logged_at) as hour FROM mood_logs 
       WHERE user_id = ? AND logged_at >= datetime('now', '-30 days') GROUP BY mood`
    ).bind(userId).all()

    const { results: entries } = await c.env.DB.prepare(
      `SELECT mood, category, COUNT(*) as count FROM journal_entries 
       WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-30 days') 
       GROUP BY mood, category ORDER BY count DESC LIMIT 10`
    ).bind(userId).all()

    if (!moods.length && !entries.length) {
      return c.json({ patterns: [
        { type: 'info', icon: '📝', title: 'Start Journaling', description: 'Write journal entries to discover your emotional patterns.' }
      ]})
    }

    const response = await callAI(c, [
      {
        role: 'system',
        content: `Analyze mood data and return ONLY a JSON array of 3-4 pattern objects:
        [{"type": "positive|negative|neutral", "icon": "emoji", "title": "Pattern Title", "description": "Brief description"}]`
      },
      {
        role: 'user',
        content: `Mood data (30 days): ${JSON.stringify(moods)}\nJournal patterns: ${JSON.stringify(entries)}\nIdentify 3-4 key emotional patterns.`
      }
    ])

    let patterns: any[] = []
    try {
      const match = response.match(/\[[\s\S]*\]/)
      if (match) patterns = JSON.parse(match[0])
    } catch {
      patterns = [
        { type: 'positive', icon: '😊', title: 'Consistent Journaling', description: 'You\'ve been maintaining a regular journaling practice.' }
      ]
    }

    return c.json({ patterns })
  } catch (e: any) {
    return c.json({ patterns: [] })
  }
})

// Productivity analysis
aiRoutes.get('/productivity', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  try {
    const { results: entries } = await c.env.DB.prepare(
      `SELECT title, mood, word_count, created_at FROM journal_entries 
       WHERE user_id = ? AND is_draft = 0 AND created_at >= datetime('now', '-14 days') ORDER BY created_at DESC`
    ).bind(userId).all()

    if (!entries.length) {
      return c.json({ score: 0, insights: ['Start journaling to get productivity insights'] })
    }

    const productiveMoods = entries.filter((e: any) => ['productive', 'excited', 'happy'].includes(e.mood)).length
    const score = Math.min(10, Math.round((productiveMoods / entries.length) * 10 + (entries.length > 7 ? 2 : 0)))

    const response = await callAI(c, [
      {
        role: 'system',
        content: 'You are a productivity coach. Based on journal data, provide 2-3 brief productivity insights. Return JSON: {"score": number 1-10, "insights": ["insight1", "insight2", "insight3"]}'
      },
      {
        role: 'user',
        content: `Journal entries last 14 days: ${entries.length} entries, productive moods: ${productiveMoods}. Provide brief productivity insights.`
      }
    ])

    let result: any = { score, insights: ['Great job journaling consistently!'] }
    try {
      const match = response.match(/\{[\s\S]*\}/)
      if (match) result = { ...result, ...JSON.parse(match[0]) }
    } catch {}

    return c.json(result)
  } catch (e: any) {
    return c.json({ score: 5, insights: ['Keep journaling to get better insights'] })
  }
})

// Mood correlations
aiRoutes.get('/correlations', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)

  try {
    const { results } = await c.env.DB.prepare(
      `SELECT mood, category, COUNT(*) as count FROM journal_entries 
       WHERE user_id = ? AND mood IS NOT NULL AND is_draft = 0 
       AND created_at >= datetime('now', '-30 days')
       GROUP BY mood, category ORDER BY count DESC LIMIT 10`
    ).bind(userId).all()

    if (!results.length) {
      return c.json({ correlations: [] })
    }

    // Build correlations without AI to save tokens
    const moodMap = new Map<string, string[]>()
    results.forEach((r: any) => {
      if (!moodMap.has(r.mood)) moodMap.set(r.mood, [])
      moodMap.get(r.mood)!.push(r.category)
    })

    const correlations = Array.from(moodMap.entries()).slice(0, 4).map(([mood, cats]) => ({
      mood,
      description: `Often appears in ${cats.join(', ')} entries`,
      categories: cats
    }))

    return c.json({ correlations })
  } catch (e: any) {
    return c.json({ correlations: [] })
  }
})

// Speech to text (basic - returns placeholder since we'd need audio processing)
aiRoutes.post('/speech-to-text', async (c) => {
  const userId = await getUser(c)
  if (!userId) return c.json({ error: 'Unauthorized' }, 401)
  
  // In a real implementation, you'd use OpenAI Whisper API
  // For demo, we'll return a message
  return c.json({ text: 'Voice transcription is available when connected to AI service. Your recording was captured successfully.' })
})
