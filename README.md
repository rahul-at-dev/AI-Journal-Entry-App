# MindScribe - AI-Powered Personal Journal & Mood Analytics

## Project Overview
- **Name**: MindScribe
- **Goal**: A comprehensive personal journaling platform with AI-powered mood analysis and insights
- **Tech Stack**: Hono + TypeScript + Cloudflare D1 (SQLite) + Vanilla JS SPA

## 🌐 Live URL
- **Development**: http://localhost:3000
- **Production**: Deploy via Cloudflare Pages

## ✨ Features

### Authentication
- ✅ User Registration with email/password
- ✅ User Login with JWT tokens (7-day expiry)
- ✅ Demo Account (instant try without signup)
- ✅ Profile Management
- ✅ Password Change
- ✅ Forgot Password (UI)

### Dashboard
- ✅ Total Journal Entries counter
- ✅ Current Writing Streak (fire animation)
- ✅ Longest Streak
- ✅ Total Words Written
- ✅ Most Frequent Mood
- ✅ Recent Journal Entries list
- ✅ Weekly Activity Bar Chart
- ✅ Mood Distribution Pie Chart
- ✅ Quick Actions panel

### Journal Management
- ✅ Create Journal Entry with rich text
- ✅ Edit Journal Entry
- ✅ Delete Journal Entry (with confirmation)
- ✅ Save as Draft
- ✅ Auto-Save while writing (3-second debounce)
- ✅ View Previous Entries with filters
- ✅ Full entry view modal

### Rich Text Editor
- ✅ Bold, Italic, Underline formatting
- ✅ H1, H2, H3 headings
- ✅ Bullet lists and Numbered lists
- ✅ Blockquotes
- ✅ Code blocks (pre-formatted)
- ✅ Text alignment (Left, Center, Right)
- ✅ Image embedding by URL
- ✅ Undo/Redo support
- ✅ Word count display

### Mood Tracking System
- ✅ 9 mood types: Happy 😊, Excited 🤩, Calm 😌, Productive 💪, Neutral 😐, Tired 😴, Sad 😢, Angry 😤, Stressed 😰
- ✅ Quick mood logging from Mood Tracker
- ✅ Mood logging within journal entries
- ✅ 30-Day Mood Trend line chart
- ✅ Mood Distribution bar chart
- ✅ Mood History Timeline

### Search & Filtering
- ✅ Full-text search (title + content)
- ✅ Filter by Mood
- ✅ Filter by Category
- ✅ Filter by Date Range
- ✅ Real-time search with debounce
- ✅ Highlighted search terms

### Calendar View
- ✅ Monthly Calendar navigation
- ✅ Daily Journal History (click any day)
- ✅ Visual Mood Color Indicators per day
- ✅ Entry count per day indicator

### Categories
- ✅ Personal, Study, Work, Fitness, Travel, Goals
- ✅ Filter entries by category
- ✅ Category pie chart in Analytics

### AI Features (requires OpenRouter API key)
- ✅ AI Mood Analysis from journal content
- ✅ Emotional State detection
- ✅ Stress Level assessment
- ✅ Positivity & Productivity Scores
- ✅ Weekly Reflection Generator
- ✅ AI Writing Assistant (expand, improve clarity)
- ✅ Daily Reflection Questions
- ✅ Emotional Pattern Detection
- ✅ Mood Correlations
- ✅ Productivity Insights

### Voice Journaling
- ✅ Voice Recording (browser MediaRecorder API)
- ✅ Speech-to-Text (via AI endpoint)
- ✅ Real-time waveform animation
- ✅ Recording timer

### Goals & Habit Tracking
- ✅ Create Goals with targets
- ✅ Goal progress slider
- ✅ Goal categories and target dates
- ✅ Create Habits with icons and colors
- ✅ Daily habit completion tracking (last 7 days)
- ✅ Habit streak calculation
- ✅ One-click habit day toggle

### Analytics Dashboard
- ✅ Writing Frequency 30-day bar chart
- ✅ Mood Timeline line chart
- ✅ Categories Breakdown doughnut chart
- ✅ Writing Volume Trend line chart
- ✅ Writing Patterns by Hour of Day
- ✅ Total stats cards

### Dark Mode / Light Mode
- ✅ Full dark mode support
- ✅ CSS variables-based theming
- ✅ Persistent theme preference
- ✅ Toggle button in header

### Design
- ✅ Mobile-first responsive design
- ✅ Works on phones, tablets, laptops, desktops
- ✅ Sidebar collapses on mobile
- ✅ Smooth CSS animations
- ✅ Modern card-based UI
- ✅ Beautiful gradient accents
- ✅ Toast notification system
- ✅ Modal dialog system
- ✅ Loading spinners
- ✅ Skeleton states
- ✅ Empty state illustrations

## 🛠️ Technical Stack
- **Runtime**: Cloudflare Workers (via Wrangler Pages)
- **Framework**: Hono v4 (TypeScript)
- **Database**: Cloudflare D1 (SQLite)
- **Authentication**: JWT (HMAC-SHA256 via Web Crypto API)
- **Frontend**: Vanilla JS SPA (no framework)
- **Charts**: Chart.js v4
- **Icons**: FontAwesome 6
- **Fonts**: Inter (Google Fonts)
- **AI**: OpenRouter API / Genspark LLM proxy

## 📊 Data Models
- **users**: id, email, name, password_hash, avatar, bio, timezone, theme, reminder
- **journal_entries**: id, user_id, title, content, mood, category, tags, word_count, is_draft, ai_analysis
- **mood_logs**: id, user_id, mood, mood_score, note, entry_id, logged_at
- **goals**: id, user_id, title, description, category, target_date, progress, target, unit, status
- **habits**: id, user_id, name, icon, color, frequency
- **habit_completions**: id, habit_id, user_id, completed_date
- **ai_insights**: id, user_id, type, content, period_start, period_end

## 🚀 Deployment
- **Platform**: Cloudflare Pages
- **Status**: ✅ Active (local development)
- **Build**: `npm run build`
- **Deploy**: `npm run deploy`

## 🔑 AI Configuration
To enable AI features, add your OpenRouter API key:
1. Get a key from https://openrouter.ai/
2. Add `OPENROUTER_API_KEY=your-key` to `.dev.vars` for local
3. Add as Cloudflare secret for production: `wrangler secret put OPENROUTER_API_KEY`

## 🏃 Quick Start
```bash
npm install
npm run db:migrate:local
npm run build
pm2 start ecosystem.config.cjs
# App available at http://localhost:3000
# Click "Try Demo Account" for instant access
```

## Last Updated: 2026-06-21
