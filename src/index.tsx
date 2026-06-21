import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { serveStatic } from 'hono/cloudflare-workers'
import { authRoutes } from './routes/auth'
import { journalRoutes } from './routes/journal'
import { moodRoutes } from './routes/mood'
import { goalsRoutes, habitsRoutes } from './routes/goals'
import { analyticsRoutes } from './routes/analytics'
import { aiRoutes } from './routes/ai'
import { tagsRoutes } from './routes/tags'

export type Env = {
  DB: D1Database
  OPENAI_API_KEY?: string
  OPENAI_BASE_URL?: string
  OPENROUTER_API_KEY?: string
  JWT_SECRET?: string
}

const app = new Hono<{ Bindings: Env }>()

app.use('*', logger())
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// API Routes
app.route('/api/auth', authRoutes)
app.route('/api/journal', journalRoutes)
app.route('/api/mood', moodRoutes)
app.route('/api/goals', goalsRoutes)
app.route('/api/habits', habitsRoutes)
app.route('/api/analytics', analyticsRoutes)
app.route('/api/ai', aiRoutes)
app.route('/api/tags', tagsRoutes)

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }))

// Serve static files
app.use('/static/*', serveStatic({ root: './' }))

// Serve the main SPA HTML for all non-API routes
app.get('*', async (c) => {
  const url = new URL(c.req.url)
  if (url.pathname.startsWith('/api/')) {
    return c.json({ error: 'Not found' }, 404)
  }
  // Return the main HTML app
  return c.html(getAppHTML())
})

function getAppHTML(): string {
  return `<!DOCTYPE html>
<html lang="en" class="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
  <meta name="description" content="MindScribe - AI-Powered Personal Journal & Mood Analytics">
  <meta name="theme-color" content="#6366f1">
  <title>MindScribe - AI Journal & Mood Analytics</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <style>
    /* ============ CSS VARIABLES & RESET ============ */
    :root {
      --bg-primary: #ffffff;
      --bg-secondary: #f8f9ff;
      --bg-card: #ffffff;
      --bg-input: #f1f5f9;
      --text-primary: #0f172a;
      --text-secondary: #64748b;
      --text-muted: #94a3b8;
      --border: #e2e8f0;
      --border-focus: #6366f1;
      --accent: #6366f1;
      --accent-hover: #4f46e5;
      --accent-light: #eef2ff;
      --success: #10b981;
      --success-light: #d1fae5;
      --warning: #f59e0b;
      --warning-light: #fef3c7;
      --danger: #ef4444;
      --danger-light: #fee2e2;
      --info: #3b82f6;
      --info-light: #dbeafe;
      --shadow-sm: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
      --shadow: 0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -2px rgba(0,0,0,0.05);
      --shadow-md: 0 10px 15px -3px rgba(0,0,0,0.07), 0 4px 6px -4px rgba(0,0,0,0.05);
      --shadow-lg: 0 20px 25px -5px rgba(0,0,0,0.08), 0 8px 10px -6px rgba(0,0,0,0.04);
      --radius-sm: 8px;
      --radius: 12px;
      --radius-lg: 16px;
      --radius-xl: 24px;
      --sidebar-width: 260px;
      --header-height: 64px;
      --transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }
    html.dark {
      --bg-primary: #0f172a;
      --bg-secondary: #1e293b;
      --bg-card: #1e293b;
      --bg-input: #334155;
      --text-primary: #f1f5f9;
      --text-secondary: #94a3b8;
      --text-muted: #64748b;
      --border: #334155;
      --border-focus: #818cf8;
      --accent: #818cf8;
      --accent-hover: #6366f1;
      --accent-light: #1e1b4b;
      --success: #34d399;
      --success-light: #064e3b;
      --warning: #fbbf24;
      --warning-light: #451a03;
      --danger: #f87171;
      --danger-light: #450a0a;
      --info: #60a5fa;
      --info-light: #1e3a5f;
      --shadow-sm: 0 1px 3px rgba(0,0,0,0.3);
      --shadow: 0 4px 6px -1px rgba(0,0,0,0.3);
      --shadow-md: 0 10px 15px -3px rgba(0,0,0,0.3);
      --shadow-lg: 0 20px 25px -5px rgba(0,0,0,0.4);
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 16px; line-height: 1.6; scroll-behavior: smooth; }
    body { background: var(--bg-secondary); color: var(--text-primary); min-height: 100vh; transition: background 0.3s, color 0.3s; }
    a { color: inherit; text-decoration: none; }
    button { cursor: pointer; font-family: inherit; border: none; background: none; }
    input, textarea, select { font-family: inherit; outline: none; }
    img { max-width: 100%; height: auto; }
    
    /* ============ LAYOUT ============ */
    .app-layout { display: flex; min-height: 100vh; }
    .sidebar { position: fixed; top: 0; left: 0; height: 100vh; width: var(--sidebar-width); background: var(--bg-card); border-right: 1px solid var(--border); display: flex; flex-direction: column; z-index: 100; transition: transform 0.3s ease; overflow-y: auto; }
    .sidebar.closed { transform: translateX(-100%); }
    .main-content { flex: 1; margin-left: var(--sidebar-width); min-height: 100vh; display: flex; flex-direction: column; transition: margin-left 0.3s ease; }
    .main-content.expanded { margin-left: 0; }
    .top-header { height: var(--header-height); background: var(--bg-card); border-bottom: 1px solid var(--border); display: flex; align-items: center; padding: 0 24px; gap: 16px; position: sticky; top: 0; z-index: 50; }
    .page-content { flex: 1; padding: 24px; max-width: 1400px; width: 100%; margin: 0 auto; }
    .sidebar-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 99; backdrop-filter: blur(2px); }
    .sidebar-overlay.visible { display: block; }
    
    /* ============ AUTH PAGES ============ */
    .auth-container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f64f59 100%); padding: 24px; }
    .auth-card { background: var(--bg-card); border-radius: var(--radius-xl); padding: 40px; width: 100%; max-width: 440px; box-shadow: var(--shadow-lg); }
    .auth-logo { display: flex; align-items: center; gap: 12px; margin-bottom: 32px; }
    .auth-logo-icon { width: 48px; height: 48px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 14px; display: flex; align-items: center; justify-content: center; color: white; font-size: 22px; }
    .auth-logo-text { font-size: 22px; font-weight: 800; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .auth-title { font-size: 26px; font-weight: 700; margin-bottom: 8px; }
    .auth-subtitle { color: var(--text-secondary); margin-bottom: 28px; font-size: 14px; }
    
    /* ============ FORMS ============ */
    .form-group { margin-bottom: 18px; }
    .form-label { display: block; font-size: 13px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
    .form-input { width: 100%; padding: 11px 14px; border: 1.5px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font-size: 14px; transition: var(--transition); }
    .form-input:focus { border-color: var(--border-focus); box-shadow: 0 0 0 3px rgba(99,102,241,0.12); background: var(--bg-card); }
    .form-input::placeholder { color: var(--text-muted); }
    .form-input-icon { position: relative; }
    .form-input-icon .form-input { padding-left: 42px; }
    .form-input-icon i { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 14px; }
    .form-error { color: var(--danger); font-size: 12px; margin-top: 5px; display: flex; align-items: center; gap: 4px; }
    
    /* ============ BUTTONS ============ */
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 18px; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; transition: var(--transition); white-space: nowrap; }
    .btn-sm { padding: 7px 14px; font-size: 12px; }
    .btn-lg { padding: 13px 24px; font-size: 15px; border-radius: var(--radius); }
    .btn-icon { width: 36px; height: 36px; padding: 0; border-radius: 8px; }
    .btn-icon.btn-sm { width: 30px; height: 30px; }
    .btn-primary { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; box-shadow: 0 2px 8px rgba(99,102,241,0.3); }
    .btn-primary:hover { background: linear-gradient(135deg, #4f46e5, #7c3aed); transform: translateY(-1px); box-shadow: 0 4px 12px rgba(99,102,241,0.4); }
    .btn-primary:active { transform: translateY(0); }
    .btn-secondary { background: var(--bg-input); color: var(--text-primary); border: 1.5px solid var(--border); }
    .btn-secondary:hover { background: var(--border); }
    .btn-danger { background: var(--danger-light); color: var(--danger); border: 1.5px solid var(--danger); }
    .btn-danger:hover { background: var(--danger); color: white; }
    .btn-ghost { color: var(--text-secondary); }
    .btn-ghost:hover { background: var(--bg-input); color: var(--text-primary); }
    .btn-success { background: var(--success-light); color: var(--success); border: 1.5px solid var(--success); }
    .btn-success:hover { background: var(--success); color: white; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none !important; }
    .btn-full { width: 100%; }
    
    /* ============ CARDS ============ */
    .card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px; box-shadow: var(--shadow-sm); transition: var(--transition); }
    .card:hover { box-shadow: var(--shadow); }
    .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .card-title { font-size: 16px; font-weight: 700; }
    .card-subtitle { font-size: 13px; color: var(--text-secondary); margin-top: 2px; }
    
    /* ============ STAT CARDS ============ */
    .stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px; display: flex; align-items: flex-start; gap: 16px; box-shadow: var(--shadow-sm); transition: var(--transition); }
    .stat-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
    .stat-icon { width: 48px; height: 48px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
    .stat-info { flex: 1; min-width: 0; }
    .stat-value { font-size: 26px; font-weight: 800; line-height: 1.2; }
    .stat-label { font-size: 13px; color: var(--text-secondary); margin-top: 2px; }
    .stat-change { font-size: 12px; margin-top: 4px; display: flex; align-items: center; gap: 3px; }
    .stat-change.up { color: var(--success); }
    .stat-change.down { color: var(--danger); }
    
    /* ============ SIDEBAR NAV ============ */
    .sidebar-brand { padding: 20px; border-bottom: 1px solid var(--border); }
    .brand-logo { display: flex; align-items: center; gap: 10px; }
    .brand-icon { width: 38px; height: 38px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-size: 16px; }
    .brand-name { font-size: 18px; font-weight: 800; background: linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .sidebar-nav { padding: 12px 10px; flex: 1; }
    .nav-section { margin-bottom: 6px; }
    .nav-section-title { font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; padding: 8px 10px 4px; }
    .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: var(--radius-sm); color: var(--text-secondary); font-size: 13.5px; font-weight: 500; transition: var(--transition); cursor: pointer; margin-bottom: 1px; }
    .nav-item:hover { background: var(--bg-input); color: var(--text-primary); }
    .nav-item.active { background: var(--accent-light); color: var(--accent); font-weight: 600; }
    .nav-item i { width: 18px; text-align: center; font-size: 14px; }
    .nav-item .badge { margin-left: auto; background: var(--accent); color: white; border-radius: 999px; padding: 1px 7px; font-size: 10px; font-weight: 700; }
    .sidebar-footer { padding: 12px 10px; border-top: 1px solid var(--border); }
    .user-profile { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm); cursor: pointer; transition: var(--transition); }
    .user-profile:hover { background: var(--bg-input); }
    .user-avatar { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, #8b5cf6); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 14px; flex-shrink: 0; overflow: hidden; }
    .user-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .user-info { flex: 1; min-width: 0; }
    .user-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-email { font-size: 11px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    
    /* ============ TOP HEADER ============ */
    .header-left { display: flex; align-items: center; gap: 12px; }
    .header-title { font-size: 18px; font-weight: 700; }
    .header-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
    .menu-toggle { width: 38px; height: 38px; display: none; align-items: center; justify-content: center; border-radius: var(--radius-sm); color: var(--text-secondary); transition: var(--transition); }
    .menu-toggle:hover { background: var(--bg-input); }
    .header-search { flex: 1; max-width: 360px; position: relative; }
    .header-search input { width: 100%; padding: 8px 14px 8px 38px; border: 1.5px solid var(--border); border-radius: 999px; background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; transition: var(--transition); }
    .header-search input:focus { border-color: var(--border-focus); background: var(--bg-card); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    .header-search i { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 13px; }
    .theme-toggle { width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--text-secondary); transition: var(--transition); font-size: 16px; }
    .theme-toggle:hover { background: var(--bg-input); color: var(--text-primary); }
    .notif-btn { position: relative; width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--text-secondary); transition: var(--transition); font-size: 16px; }
    .notif-btn:hover { background: var(--bg-input); }
    .notif-dot { position: absolute; top: 7px; right: 7px; width: 8px; height: 8px; border-radius: 50%; background: var(--danger); border: 2px solid var(--bg-card); }
    
    /* ============ MODAL ============ */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 200; backdrop-filter: blur(4px); padding: 24px; opacity: 0; pointer-events: none; transition: opacity 0.2s; }
    .modal-overlay.visible { opacity: 1; pointer-events: all; }
    .modal { background: var(--bg-card); border-radius: var(--radius-xl); padding: 28px; width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg); transform: scale(0.95) translateY(8px); transition: transform 0.2s; }
    .modal-overlay.visible .modal { transform: scale(1) translateY(0); }
    .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .modal-title { font-size: 20px; font-weight: 700; }
    .modal-close { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--text-muted); transition: var(--transition); }
    .modal-close:hover { background: var(--bg-input); color: var(--text-primary); }
    .modal-footer { display: flex; gap: 10px; justify-content: flex-end; margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border); }
    
    /* ============ TOAST ============ */
    .toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 300; display: flex; flex-direction: column; gap: 10px; }
    .toast { display: flex; align-items: center; gap: 12px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 18px; box-shadow: var(--shadow-lg); min-width: 280px; max-width: 420px; animation: slideInRight 0.3s ease; border-left: 4px solid; }
    .toast.success { border-left-color: var(--success); }
    .toast.error { border-left-color: var(--danger); }
    .toast.info { border-left-color: var(--info); }
    .toast.warning { border-left-color: var(--warning); }
    .toast-icon { font-size: 18px; }
    .toast.success .toast-icon { color: var(--success); }
    .toast.error .toast-icon { color: var(--danger); }
    .toast.info .toast-icon { color: var(--info); }
    .toast.warning .toast-icon { color: var(--warning); }
    .toast-message { flex: 1; font-size: 14px; }
    .toast-close { color: var(--text-muted); font-size: 12px; cursor: pointer; padding: 4px; }
    @keyframes slideInRight { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes fadeOut { to { opacity: 0; transform: translateX(20px); } }
    
    /* ============ MOOD BADGES ============ */
    .mood-badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .mood-happy { background: #fef9c3; color: #a16207; }
    .mood-excited { background: #fce7f3; color: #be185d; }
    .mood-calm { background: #e0f2fe; color: #0369a1; }
    .mood-productive { background: #dcfce7; color: #15803d; }
    .mood-neutral { background: #f1f5f9; color: #475569; }
    .mood-tired { background: #f3e8ff; color: #7c3aed; }
    .mood-sad { background: #dbeafe; color: #1d4ed8; }
    .mood-angry { background: #fee2e2; color: #b91c1c; }
    .mood-stressed { background: #ffedd5; color: #c2410c; }
    .dark .mood-happy { background: #422006; color: #fde68a; }
    .dark .mood-excited { background: #500724; color: #fbcfe8; }
    .dark .mood-calm { background: #0c4a6e; color: #bae6fd; }
    .dark .mood-productive { background: #14532d; color: #bbf7d0; }
    .dark .mood-neutral { background: #1e293b; color: #94a3b8; }
    .dark .mood-tired { background: #2e1065; color: #d8b4fe; }
    .dark .mood-sad { background: #1e3a8a; color: #bfdbfe; }
    .dark .mood-angry { background: #450a0a; color: #fca5a5; }
    .dark .mood-stressed { background: #431407; color: #fdba74; }
    
    /* ============ BADGES & TAGS ============ */
    .badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
    .badge-accent { background: var(--accent-light); color: var(--accent); }
    .badge-success { background: var(--success-light); color: var(--success); }
    .badge-warning { background: var(--warning-light); color: var(--warning); }
    .badge-danger { background: var(--danger-light); color: var(--danger); }
    .tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 500; background: var(--bg-input); color: var(--text-secondary); border: 1px solid var(--border); }
    
    /* ============ GRID LAYOUTS ============ */
    .grid-1 { display: grid; grid-template-columns: 1fr; gap: 16px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .grid-auto { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
    
    /* ============ JOURNAL EDITOR ============ */
    .editor-toolbar { display: flex; flex-wrap: wrap; gap: 4px; padding: 10px 12px; background: var(--bg-input); border: 1.5px solid var(--border); border-radius: var(--radius-sm) var(--radius-sm) 0 0; border-bottom: none; }
    .toolbar-btn { width: 30px; height: 28px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--text-secondary); transition: var(--transition); }
    .toolbar-btn:hover { background: var(--bg-card); color: var(--text-primary); }
    .toolbar-btn.active { background: var(--accent-light); color: var(--accent); }
    .toolbar-separator { width: 1px; background: var(--border); margin: 2px 4px; }
    .editor-content { min-height: 300px; padding: 16px; border: 1.5px solid var(--border); border-radius: 0 0 var(--radius-sm) var(--radius-sm); background: var(--bg-card); color: var(--text-primary); font-size: 15px; line-height: 1.7; outline: none; }
    .editor-content:focus { border-color: var(--border-focus); box-shadow: 0 0 0 3px rgba(99,102,241,0.12); }
    .editor-content h1 { font-size: 24px; font-weight: 700; margin-bottom: 8px; }
    .editor-content h2 { font-size: 20px; font-weight: 600; margin-bottom: 6px; }
    .editor-content h3 { font-size: 17px; font-weight: 600; margin-bottom: 6px; }
    .editor-content blockquote { border-left: 3px solid var(--accent); padding: 8px 14px; margin: 10px 0; background: var(--accent-light); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; color: var(--text-secondary); font-style: italic; }
    .editor-content code { background: var(--bg-input); padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 13px; color: var(--accent); }
    .editor-content pre { background: var(--bg-input); padding: 14px; border-radius: var(--radius-sm); margin: 10px 0; overflow-x: auto; }
    .editor-content ul, .editor-content ol { padding-left: 20px; margin: 8px 0; }
    .editor-content li { margin: 4px 0; }
    
    /* ============ MOOD SELECTOR ============ */
    .mood-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .mood-option { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 12px 8px; border-radius: var(--radius-sm); border: 2px solid var(--border); cursor: pointer; transition: var(--transition); }
    .mood-option:hover { border-color: var(--border-focus); background: var(--bg-input); }
    .mood-option.selected { border-color: var(--accent); background: var(--accent-light); }
    .mood-emoji { font-size: 24px; }
    .mood-label { font-size: 11px; font-weight: 600; color: var(--text-secondary); text-align: center; }
    .mood-option.selected .mood-label { color: var(--accent); }
    
    /* ============ JOURNAL CARD ============ */
    .journal-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 18px 20px; transition: var(--transition); cursor: pointer; position: relative; }
    .journal-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); border-color: var(--accent); }
    .journal-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
    .journal-card-title { font-size: 16px; font-weight: 700; line-height: 1.3; flex: 1; }
    .journal-card-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12px; color: var(--text-muted); margin-bottom: 10px; }
    .journal-card-preview { font-size: 13.5px; color: var(--text-secondary); line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 12px; }
    .journal-card-footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .journal-card-actions { display: flex; gap: 4px; opacity: 0; transition: opacity 0.2s; }
    .journal-card:hover .journal-card-actions { opacity: 1; }
    .draft-badge { position: absolute; top: 12px; right: 12px; background: var(--warning-light); color: var(--warning); font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; }
    
    /* ============ CALENDAR ============ */
    .calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .calendar-header { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 6px; }
    .cal-day-header { text-align: center; font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; padding: 6px 0; }
    .cal-day { aspect-ratio: 1; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; cursor: pointer; transition: var(--transition); position: relative; border: 1.5px solid transparent; flex-direction: column; }
    .cal-day:hover { background: var(--bg-input); }
    .cal-day.today { background: var(--accent-light); color: var(--accent); font-weight: 700; border-color: var(--accent); }
    .cal-day.has-entry::after { content: ''; position: absolute; bottom: 4px; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); }
    .cal-day.other-month { opacity: 0.3; }
    .cal-day.selected { background: var(--accent); color: white; }
    .cal-day .mood-dot { width: 6px; height: 6px; border-radius: 50%; margin-top: 2px; }
    
    /* ============ ANALYTICS ============ */
    .chart-container { position: relative; }
    .chart-container canvas { max-height: 280px; }
    
    /* ============ GOAL CARD ============ */
    .goal-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 18px 20px; transition: var(--transition); }
    .goal-card:hover { box-shadow: var(--shadow); }
    .goal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .goal-title { font-weight: 600; font-size: 15px; }
    .goal-progress-bar { height: 8px; background: var(--bg-input); border-radius: 999px; overflow: hidden; margin: 10px 0; }
    .goal-progress-fill { height: 100%; border-radius: 999px; transition: width 0.5s ease; background: linear-gradient(90deg, #6366f1, #8b5cf6); }
    .goal-meta { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--text-muted); }
    
    /* ============ HABIT TRACKER ============ */
    .habit-row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border); }
    .habit-row:last-child { border-bottom: none; }
    .habit-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
    .habit-info { flex: 1; min-width: 0; }
    .habit-name { font-weight: 600; font-size: 14px; }
    .habit-streak { font-size: 11px; color: var(--text-muted); }
    .habit-days { display: flex; gap: 4px; }
    .habit-day-dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: var(--text-muted); cursor: pointer; transition: var(--transition); }
    .habit-day-dot.completed { background: var(--success); border-color: var(--success); color: white; }
    .habit-day-dot.today-dot { border-color: var(--accent); }
    
    /* ============ SEARCH ============ */
    .search-results { display: flex; flex-direction: column; gap: 8px; }
    .search-result-item { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); cursor: pointer; transition: var(--transition); }
    .search-result-item:hover { border-color: var(--accent); background: var(--accent-light); }
    
    /* ============ AI INSIGHTS ============ */
    .ai-card { background: linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.08)); border: 1px solid rgba(99,102,241,0.2); border-radius: var(--radius-lg); padding: 20px; }
    .ai-icon { width: 40px; height: 40px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; margin-bottom: 12px; }
    .ai-typing { display: inline-flex; gap: 4px; }
    .ai-typing span { width: 6px; height: 6px; background: var(--accent); border-radius: 50%; animation: bounce 1.2s infinite; }
    .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
    .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes bounce { 0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; } 40% { transform: scale(1.2); opacity: 1; } }
    
    /* ============ VOICE RECORDER ============ */
    .voice-recorder { border: 2px dashed var(--border); border-radius: var(--radius-lg); padding: 24px; text-align: center; transition: var(--transition); }
    .voice-recorder.recording { border-color: var(--danger); background: var(--danger-light); }
    .record-btn { width: 70px; height: 70px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; font-size: 24px; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; box-shadow: 0 4px 16px rgba(99,102,241,0.4); transition: var(--transition); }
    .record-btn:hover { transform: scale(1.05); }
    .record-btn.recording { background: linear-gradient(135deg, #ef4444, #dc2626); box-shadow: 0 4px 16px rgba(239,68,68,0.4); animation: pulse-record 1.5s infinite; }
    @keyframes pulse-record { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
    .record-waveform { height: 40px; display: flex; align-items: center; justify-content: center; gap: 3px; }
    .wave-bar { width: 3px; background: var(--danger); border-radius: 999px; animation: wave 1s infinite; }
    .wave-bar:nth-child(2) { animation-delay: 0.1s; }
    .wave-bar:nth-child(3) { animation-delay: 0.2s; }
    .wave-bar:nth-child(4) { animation-delay: 0.3s; }
    .wave-bar:nth-child(5) { animation-delay: 0.4s; }
    @keyframes wave { 0%, 100% { height: 6px; } 50% { height: 28px; } }
    
    /* ============ PROFILE ============ */
    .profile-header { display: flex; align-items: center; gap: 20px; margin-bottom: 28px; }
    .profile-avatar-large { width: 88px; height: 88px; border-radius: 50%; background: linear-gradient(135deg, #6366f1, #8b5cf6); display: flex; align-items: center; justify-content: center; color: white; font-size: 32px; font-weight: 700; border: 4px solid var(--bg-card); box-shadow: var(--shadow-md); overflow: hidden; flex-shrink: 0; }
    
    /* ============ TABS ============ */
    .tabs { display: flex; gap: 4px; border-bottom: 2px solid var(--border); margin-bottom: 20px; overflow-x: auto; }
    .tab-btn { padding: 9px 18px; font-size: 13.5px; font-weight: 600; color: var(--text-muted); border-bottom: 2px solid transparent; margin-bottom: -2px; white-space: nowrap; transition: var(--transition); }
    .tab-btn:hover { color: var(--text-primary); }
    .tab-btn.active { color: var(--accent); border-bottom-color: var(--accent); }
    .tab-panel { display: none; }
    .tab-panel.active { display: block; }
    
    /* ============ EMPTY STATES ============ */
    .empty-state { text-align: center; padding: 48px 24px; }
    .empty-icon { font-size: 48px; margin-bottom: 14px; opacity: 0.5; }
    .empty-title { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
    .empty-desc { color: var(--text-secondary); font-size: 14px; margin-bottom: 20px; }
    
    /* ============ LOADING ============ */
    .loading { display: flex; align-items: center; justify-content: center; padding: 48px; }
    .spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .skeleton { background: linear-gradient(90deg, var(--bg-input) 25%, var(--border) 50%, var(--bg-input) 75%); background-size: 200% 100%; animation: skeleton 1.5s infinite; border-radius: var(--radius-sm); }
    @keyframes skeleton { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
    
    /* ============ DIVIDER ============ */
    .divider { display: flex; align-items: center; gap: 14px; margin: 20px 0; color: var(--text-muted); font-size: 12px; }
    .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
    
    /* ============ SCROLLBAR ============ */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 999px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
    
    /* ============ MISC ============ */
    .text-accent { color: var(--accent); }
    .text-success { color: var(--success); }
    .text-danger { color: var(--danger); }
    .text-warning { color: var(--warning); }
    .text-muted { color: var(--text-muted); }
    .text-secondary { color: var(--text-secondary); }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .text-sm { font-size: 13px; }
    .text-xs { font-size: 11px; }
    .text-lg { font-size: 18px; }
    .text-xl { font-size: 22px; }
    .flex { display: flex; }
    .flex-col { flex-direction: column; }
    .items-center { align-items: center; }
    .justify-between { justify-content: space-between; }
    .justify-center { justify-content: center; }
    .gap-2 { gap: 8px; }
    .gap-3 { gap: 12px; }
    .gap-4 { gap: 16px; }
    .mt-1 { margin-top: 4px; }
    .mt-2 { margin-top: 8px; }
    .mt-3 { margin-top: 12px; }
    .mt-4 { margin-top: 16px; }
    .mb-2 { margin-bottom: 8px; }
    .mb-4 { margin-bottom: 16px; }
    .p-2 { padding: 8px; }
    .p-3 { padding: 12px; }
    .p-4 { padding: 16px; }
    .rounded { border-radius: var(--radius-sm); }
    .rounded-full { border-radius: 999px; }
    .w-full { width: 100%; }
    .opacity-50 { opacity: 0.5; }
    .hidden { display: none; }
    .relative { position: relative; }
    .absolute { position: absolute; }
    .select-none { user-select: none; }
    
    /* ============ RESPONSIVE ============ */
    @media (max-width: 1024px) {
      :root { --sidebar-width: 240px; }
    }
    @media (max-width: 768px) {
      .sidebar { transform: translateX(-100%); width: 280px; }
      .sidebar.open { transform: translateX(0); }
      .main-content { margin-left: 0; }
      .menu-toggle { display: flex; }
      .header-search { display: none; }
      .page-content { padding: 16px; }
      .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
      .grid-4 { grid-template-columns: repeat(2, 1fr); }
      .modal { margin: 0; }
    }
    @media (max-width: 480px) {
      .grid-4 { grid-template-columns: 1fr; }
      .mood-grid { grid-template-columns: repeat(3, 1fr); }
      .auth-card { padding: 28px 20px; }
    }
    
    /* ============ ANIMATIONS ============ */
    .fade-in { animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .slide-in { animation: slideIn 0.3s ease; }
    @keyframes slideIn { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
    
    /* ============ DROPDOWN ============ */
    .dropdown { position: relative; }
    .dropdown-menu { position: absolute; top: calc(100% + 6px); right: 0; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow-lg); min-width: 180px; z-index: 100; overflow: hidden; display: none; }
    .dropdown-menu.open { display: block; animation: fadeIn 0.15s ease; }
    .dropdown-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; font-size: 13.5px; color: var(--text-primary); cursor: pointer; transition: var(--transition); }
    .dropdown-item:hover { background: var(--bg-input); }
    .dropdown-item.danger { color: var(--danger); }
    .dropdown-divider { height: 1px; background: var(--border); margin: 4px 0; }
    
    /* ============ STREAKS ============ */
    .streak-display { display: flex; align-items: center; gap: 8px; }
    .streak-fire { font-size: 20px; }
    .streak-count { font-size: 28px; font-weight: 800; color: var(--warning); }
    .streak-label { font-size: 12px; color: var(--text-muted); }
    
    /* Insight panels */
    .insight-panel { border-radius: var(--radius); padding: 16px; margin-bottom: 12px; }
    .insight-panel.purple { background: linear-gradient(135deg, rgba(139,92,246,0.1), rgba(99,102,241,0.1)); border: 1px solid rgba(99,102,241,0.2); }
    .insight-panel.blue { background: rgba(59,130,246,0.08); border: 1px solid rgba(59,130,246,0.2); }
    .insight-panel.green { background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.2); }
    .insight-panel.orange { background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.2); }
    
    /* Score display */
    .score-ring { position: relative; width: 80px; height: 80px; }
    .score-ring svg { transform: rotate(-90deg); }
    .score-ring .score-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 18px; font-weight: 800; }
    .score-ring .score-sublabel { font-size: 9px; font-weight: 600; color: var(--text-muted); }
    
    /* Color picker swatches */
    .color-swatches { display: flex; gap: 8px; flex-wrap: wrap; }
    .color-swatch { width: 28px; height: 28px; border-radius: 50%; cursor: pointer; border: 2px solid transparent; transition: var(--transition); }
    .color-swatch:hover, .color-swatch.selected { border-color: var(--text-primary); transform: scale(1.1); }
  </style>
</head>
<body>
  <div id="app"></div>
  <div class="toast-container" id="toastContainer"></div>
  <div class="sidebar-overlay" id="sidebarOverlay" onclick="closeSidebar()"></div>
  
  <script>
  // ============================================================
  //  MINDSCRIBE - AI-Powered Personal Journal & Mood Analytics
  // ============================================================
  
  // ============ STATE MANAGEMENT ============
  const State = {
    user: null,
    token: localStorage.getItem('ms_token'),
    currentPage: 'dashboard',
    theme: localStorage.getItem('ms_theme') || 'light',
    entries: [],
    moods: [],
    goals: [],
    habits: [],
    tags: [],
    insights: [],
    searchQuery: '',
    searchResults: [],
    calendarDate: new Date(),
    editingEntry: null,
    editingGoal: null,
    editingHabit: null,
    autoSaveTimer: null,
    isRecording: false,
    mediaRecorder: null,
    audioChunks: [],
    chartInstances: {},
  };
  
  // ============ API LAYER ============
  const API_BASE = '/api';
  async function api(method, path, body = null, isForm = false) {
    const headers = {};
    if (State.token) headers['Authorization'] = 'Bearer ' + State.token;
    if (body && !isForm) headers['Content-Type'] = 'application/json';
    try {
      const res = await fetch(API_BASE + path, {
        method,
        headers,
        body: body ? (isForm ? body : JSON.stringify(body)) : null
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.message || 'Request failed');
      return data;
    } catch (e) {
      throw e;
    }
  }
  const get = (path) => api('GET', path);
  const post = (path, body) => api('POST', path, body);
  const put = (path, body) => api('PUT', path, body);
  const del = (path) => api('DELETE', path);
  const patch = (path, body) => api('PATCH', path, body);
  
  // ============ TOAST SYSTEM ============
  function toast(message, type = 'info', duration = 3500) {
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
    const id = 'toast_' + Date.now();
    const el = document.createElement('div');
    el.className = \`toast \${type}\`;
    el.id = id;
    el.innerHTML = \`<i class="fas \${icons[type]} toast-icon"></i><span class="toast-message">\${message}</span><span class="toast-close" onclick="removeToast('\${id}')">✕</span>\`;
    document.getElementById('toastContainer').appendChild(el);
    setTimeout(() => removeToast(id), duration);
  }
  function removeToast(id) {
    const el = document.getElementById(id);
    if (el) { el.style.animation = 'fadeOut 0.3s ease forwards'; setTimeout(() => el.remove(), 300); }
  }
  
  // ============ THEME ============
  function applyTheme(theme) {
    State.theme = theme;
    document.documentElement.className = theme;
    localStorage.setItem('ms_theme', theme);
    document.querySelectorAll('[data-theme-icon]').forEach(el => {
      el.innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    });
  }
  function toggleTheme() { applyTheme(State.theme === 'light' ? 'dark' : 'light'); }
  
  // ============ AUTH ============
  async function initApp() {
    applyTheme(State.theme);
    if (State.token) {
      try {
        const data = await get('/auth/me');
        State.user = data.user;
        renderApp();
      } catch (e) {
        State.token = null;
        localStorage.removeItem('ms_token');
        renderAuth('login');
      }
    } else {
      renderAuth('login');
    }
  }
  
  function renderAuth(mode = 'login') {
    document.getElementById('app').innerHTML = \`
      <div class="auth-container">
        <div class="auth-card fade-in">
          <div class="auth-logo">
            <div class="auth-logo-icon"><i class="fas fa-brain"></i></div>
            <span class="auth-logo-text">MindScribe</span>
          </div>
          \${mode === 'login' ? renderLoginForm() : mode === 'register' ? renderRegisterForm() : renderForgotForm()}
        </div>
      </div>
    \`;
  }
  
  function renderLoginForm() {
    return \`
      <h1 class="auth-title">Welcome back</h1>
      <p class="auth-subtitle">Sign in to continue your journal journey</p>
      <form onsubmit="handleLogin(event)">
        <div class="form-group">
          <label class="form-label">Email</label>
          <div class="form-input-icon">
            <i class="fas fa-envelope"></i>
            <input type="email" class="form-input" id="loginEmail" placeholder="your@email.com" required autocomplete="email">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="form-input-icon">
            <i class="fas fa-lock"></i>
            <input type="password" class="form-input" id="loginPass" placeholder="••••••••" required>
          </div>
        </div>
        <div style="text-align:right;margin-bottom:18px;">
          <a href="#" onclick="renderAuth('forgot')" style="font-size:13px;color:var(--accent);">Forgot password?</a>
        </div>
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="loginBtn">
          <i class="fas fa-sign-in-alt"></i> Sign In
        </button>
      </form>
      <div class="divider">or</div>
      <button onclick="demoLogin()" class="btn btn-secondary btn-full" style="gap:8px;">
        <i class="fas fa-play-circle" style="color:var(--accent)"></i> Try Demo Account
      </button>
      <p style="text-align:center;font-size:13px;margin-top:20px;color:var(--text-secondary);">
        Don't have an account? <a href="#" onclick="renderAuth('register')" style="color:var(--accent);font-weight:600;">Sign up</a>
      </p>
    \`;
  }
  
  function renderRegisterForm() {
    return \`
      <h1 class="auth-title">Create account</h1>
      <p class="auth-subtitle">Start your mindful journaling journey today</p>
      <form onsubmit="handleRegister(event)">
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <div class="form-input-icon">
            <i class="fas fa-user"></i>
            <input type="text" class="form-input" id="regName" placeholder="John Doe" required>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <div class="form-input-icon">
            <i class="fas fa-envelope"></i>
            <input type="email" class="form-input" id="regEmail" placeholder="your@email.com" required>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="form-input-icon">
            <i class="fas fa-lock"></i>
            <input type="password" class="form-input" id="regPass" placeholder="Min 8 characters" required minlength="8">
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="regBtn">
          <i class="fas fa-user-plus"></i> Create Account
        </button>
      </form>
      <p style="text-align:center;font-size:13px;margin-top:20px;color:var(--text-secondary);">
        Already have an account? <a href="#" onclick="renderAuth('login')" style="color:var(--accent);font-weight:600;">Sign in</a>
      </p>
    \`;
  }
  
  function renderForgotForm() {
    return \`
      <h1 class="auth-title">Reset Password</h1>
      <p class="auth-subtitle">Enter your email to receive a reset link</p>
      <form onsubmit="handleForgot(event)">
        <div class="form-group">
          <label class="form-label">Email</label>
          <div class="form-input-icon">
            <i class="fas fa-envelope"></i>
            <input type="email" class="form-input" id="forgotEmail" placeholder="your@email.com" required>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full btn-lg">
          <i class="fas fa-paper-plane"></i> Send Reset Link
        </button>
      </form>
      <p style="text-align:center;font-size:13px;margin-top:20px;color:var(--text-secondary);">
        Remember password? <a href="#" onclick="renderAuth('login')" style="color:var(--accent);font-weight:600;">Sign in</a>
      </p>
    \`;
  }
  
  async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width:16px;height:16px;"></div> Signing in...';
    try {
      const data = await post('/auth/login', {
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPass').value
      });
      State.token = data.token;
      State.user = data.user;
      localStorage.setItem('ms_token', data.token);
      renderApp();
    } catch(e) {
      toast(e.message, 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
  }
  
  async function handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('regBtn');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width:16px;height:16px;"></div> Creating...';
    try {
      const data = await post('/auth/register', {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPass').value
      });
      State.token = data.token;
      State.user = data.user;
      localStorage.setItem('ms_token', data.token);
      toast('Welcome to MindScribe! 🎉', 'success');
      renderApp();
    } catch(e) {
      toast(e.message, 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    }
  }
  
  async function handleForgot(e) {
    e.preventDefault();
    toast('Password reset link sent to your email! (Demo mode)', 'info');
  }
  
  async function demoLogin() {
    try {
      const data = await post('/auth/demo', {});
      State.token = data.token;
      State.user = data.user;
      localStorage.setItem('ms_token', data.token);
      toast('Welcome to the demo! 👋', 'success');
      renderApp();
    } catch(e) {
      // Fallback: try login with demo credentials
      try {
        const data = await post('/auth/login', { email: 'demo@mindscribe.app', password: 'demo1234' });
        State.token = data.token;
        State.user = data.user;
        localStorage.setItem('ms_token', data.token);
        renderApp();
      } catch(e2) {
        toast(e2.message, 'error');
      }
    }
  }
  
  function logout() {
    State.token = null;
    State.user = null;
    localStorage.removeItem('ms_token');
    renderAuth('login');
  }
  
  // ============ MAIN APP RENDER ============
  function renderApp() {
    document.getElementById('app').innerHTML = \`
      <div class="app-layout">
        \${renderSidebar()}
        <div class="main-content" id="mainContent">
          \${renderHeader()}
          <div class="page-content" id="pageContent">
            <div class="loading"><div class="spinner"></div></div>
          </div>
        </div>
      </div>
    \`;
    navigateTo(State.currentPage);
  }
  
  function renderSidebar() {
    const nav = [
      { id: 'dashboard', icon: 'fa-home', label: 'Dashboard' },
      { id: 'journal', icon: 'fa-book-open', label: 'Journal', section: 'JOURNAL' },
      { id: 'new-entry', icon: 'fa-plus-circle', label: 'New Entry' },
      { id: 'mood', icon: 'fa-heart-pulse', label: 'Mood Tracker', section: 'INSIGHTS' },
      { id: 'analytics', icon: 'fa-chart-line', label: 'Analytics' },
      { id: 'ai-insights', icon: 'fa-brain', label: 'AI Insights' },
      { id: 'calendar', icon: 'fa-calendar-alt', label: 'Calendar', section: 'MORE' },
      { id: 'goals', icon: 'fa-bullseye', label: 'Goals & Habits' },
      { id: 'search', icon: 'fa-search', label: 'Search' },
      { id: 'profile', icon: 'fa-user-circle', label: 'Profile' },
    ];
    let sidebarHtml = \`
      <div class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="brand-logo">
            <div class="brand-icon"><i class="fas fa-brain"></i></div>
            <span class="brand-name">MindScribe</span>
          </div>
        </div>
        <nav class="sidebar-nav">\`;
    let lastSection = '';
    nav.forEach(item => {
      if (item.section && item.section !== lastSection) {
        sidebarHtml += \`<div class="nav-section-title">\${item.section}</div>\`;
        lastSection = item.section;
      }
      sidebarHtml += \`<div class="nav-item\${State.currentPage === item.id ? ' active' : ''}" onclick="navigateTo('\${item.id}')">
        <i class="fas \${item.icon}"></i> \${item.label}
      </div>\`;
    });
    sidebarHtml += \`</nav>
        <div class="sidebar-footer">
          <div class="user-profile" onclick="navigateTo('profile')">
            <div class="user-avatar">\${State.user?.avatar ? \`<img src="\${State.user.avatar}" alt="">\` : (State.user?.name?.[0] || 'U').toUpperCase()}</div>
            <div class="user-info">
              <div class="user-name">\${State.user?.name || 'User'}</div>
              <div class="user-email">\${State.user?.email || ''}</div>
            </div>
            <button onclick="event.stopPropagation(); logout()" class="btn-ghost btn btn-sm btn-icon" title="Logout"><i class="fas fa-sign-out-alt"></i></button>
          </div>
        </div>
      </div>\`;
    return sidebarHtml;
  }
  
  function renderHeader() {
    return \`
      <header class="top-header">
        <div class="header-left">
          <button class="menu-toggle" onclick="toggleSidebar()"><i class="fas fa-bars"></i></button>
          <div class="header-search">
            <i class="fas fa-search"></i>
            <input type="text" placeholder="Search entries, moods, tags..." 
              onkeyup="handleHeaderSearch(event)" id="headerSearchInput" value="\${State.searchQuery}">
          </div>
        </div>
        <div class="header-right">
          <button class="theme-toggle" onclick="toggleTheme()" data-theme-icon title="Toggle theme">
            \${State.theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>'}
          </button>
          <button class="notif-btn" onclick="showNotifications()" title="Notifications">
            <i class="fas fa-bell"></i>
            <div class="notif-dot"></div>
          </button>
          <button class="btn btn-primary btn-sm" onclick="navigateTo('new-entry')">
            <i class="fas fa-plus"></i> <span class="hidden sm:inline">New Entry</span>
          </button>
        </div>
      </header>\`;
  }
  
  function handleHeaderSearch(e) {
    State.searchQuery = e.target.value;
    if (e.key === 'Enter' && State.searchQuery.trim()) {
      navigateTo('search');
    }
  }
  
  function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('visible');
  }
  function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('visible');
  }
  
  // ============ NAVIGATION ============
  function navigateTo(page) {
    State.currentPage = page;
    closeSidebar();
    // Update active nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('onclick')?.includes("'\${page}'"));
    });
    const content = document.getElementById('pageContent');
    if (content) {
      content.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
      switch(page) {
        case 'dashboard': loadDashboard(); break;
        case 'journal': loadJournal(); break;
        case 'new-entry': loadNewEntry(); break;
        case 'mood': loadMoodTracker(); break;
        case 'analytics': loadAnalytics(); break;
        case 'ai-insights': loadAIInsights(); break;
        case 'calendar': loadCalendar(); break;
        case 'goals': loadGoals(); break;
        case 'search': loadSearch(); break;
        case 'profile': loadProfile(); break;
        default: loadDashboard();
      }
    }
  }
  
  // ============ DASHBOARD ============
  async function loadDashboard() {
    try {
      const [statsData, entries] = await Promise.all([
        get('/analytics/stats'),
        get('/journal?limit=5')
      ]);
      const stats = statsData.stats || {};
      const recentEntries = entries.entries || [];
      const moodColors = getMoodColors();
      
      const content = document.getElementById('pageContent');
      if (!content) return;
      content.innerHTML = \`
        <div class="fade-in">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
            <div>
              <h1 style="font-size:24px;font-weight:800;">Good \${getGreeting()}, \${State.user?.name?.split(' ')[0] || 'there'} 👋</h1>
              <p class="text-secondary" style="margin-top:4px;">Here's your mindful summary</p>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-secondary btn-sm" onclick="navigateTo('analytics')"><i class="fas fa-chart-bar"></i> Analytics</button>
              <button class="btn btn-primary btn-sm" onclick="navigateTo('new-entry')"><i class="fas fa-plus"></i> New Entry</button>
            </div>
          </div>
          
          <!-- Streak Banner -->
          \${stats.currentStreak > 0 ? \`
          <div style="background:linear-gradient(135deg,#f59e0b,#ef4444);border-radius:var(--radius-lg);padding:18px 22px;margin-bottom:22px;color:white;display:flex;align-items:center;gap:12px;">
            <span style="font-size:32px;">🔥</span>
            <div>
              <div style="font-size:20px;font-weight:800;">\${stats.currentStreak} Day Streak!</div>
              <div style="opacity:0.9;font-size:13px;">Keep it up! You're on a roll 🚀</div>
            </div>
            <div style="margin-left:auto;text-align:right;">
              <div style="font-size:13px;opacity:0.8;">Best streak</div>
              <div style="font-size:18px;font-weight:700;">\${stats.longestStreak || stats.currentStreak} days</div>
            </div>
          </div>
          \` : ''}
          
          <!-- Stats Grid -->
          <div class="grid-4" style="margin-bottom:24px;">
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--accent-light);color:var(--accent)"><i class="fas fa-book"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.totalEntries || 0}</div>
                <div class="stat-label">Total Entries</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--warning-light);color:var(--warning)"><i class="fas fa-fire"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.currentStreak || 0}</div>
                <div class="stat-label">Day Streak</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--success-light);color:var(--success)"><i class="fas fa-font"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${(stats.totalWords || 0).toLocaleString()}</div>
                <div class="stat-label">Words Written</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:#fce7f3;color:#be185d"><i class="fas fa-heart"></i></div>
              <div class="stat-info">
                <div class="stat-value" style="font-size:22px;">\${getMoodEmoji(stats.mostFrequentMood)}</div>
                <div class="stat-label">Top Mood: \${stats.mostFrequentMood || 'N/A'}</div>
              </div>
            </div>
          </div>
          
          <!-- Main Grid -->
          <div style="display:grid;grid-template-columns:1fr 340px;gap:20px;" class="dashboard-main">
            <!-- Recent Entries -->
            <div class="card">
              <div class="card-header">
                <div>
                  <div class="card-title">Recent Entries</div>
                  <div class="card-subtitle">\${recentEntries.length} latest journal entries</div>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="navigateTo('journal')">View All</button>
              </div>
              \${recentEntries.length === 0 ? \`
                <div class="empty-state">
                  <div class="empty-icon">📝</div>
                  <div class="empty-title">No entries yet</div>
                  <div class="empty-desc">Start your journaling journey today</div>
                  <button class="btn btn-primary" onclick="navigateTo('new-entry')"><i class="fas fa-plus"></i> Write First Entry</button>
                </div>
              \` : recentEntries.map(e => renderEntryCard(e, true)).join('')}
            </div>
            
            <!-- Sidebar widgets -->
            <div style="display:flex;flex-direction:column;gap:16px;">
              <!-- Weekly Activity -->
              <div class="card">
                <div class="card-header">
                  <div class="card-title">Weekly Activity</div>
                </div>
                <div class="chart-container">
                  <canvas id="weeklyChart" height="160"></canvas>
                </div>
              </div>
              
              <!-- Mood Distribution -->
              <div class="card">
                <div class="card-header">
                  <div class="card-title">Mood Overview</div>
                  <button class="btn btn-ghost btn-sm" onclick="navigateTo('mood')">Details</button>
                </div>
                <div class="chart-container">
                  <canvas id="moodPieChart" height="160"></canvas>
                </div>
              </div>
              
              <!-- Quick Actions -->
              <div class="card">
                <div class="card-title" style="margin-bottom:12px;">Quick Actions</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <button class="btn btn-secondary" onclick="navigateTo('new-entry')" style="justify-content:flex-start;gap:10px;"><i class="fas fa-pen" style="color:var(--accent)"></i> Write Today's Entry</button>
                  <button class="btn btn-secondary" onclick="navigateTo('mood')" style="justify-content:flex-start;gap:10px;"><i class="fas fa-heart" style="color:#be185d"></i> Log Mood</button>
                  <button class="btn btn-secondary" onclick="navigateTo('goals')" style="justify-content:flex-start;gap:10px;"><i class="fas fa-bullseye" style="color:var(--success)"></i> Update Goals</button>
                  <button class="btn btn-secondary" onclick="navigateTo('ai-insights')" style="justify-content:flex-start;gap:10px;"><i class="fas fa-brain" style="color:#8b5cf6"></i> Get AI Insights</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      \`;
      
      // Make dashboard responsive
      const style = document.createElement('style');
      style.textContent = '@media(max-width:768px){.dashboard-main{grid-template-columns:1fr !important;}}';
      document.head.appendChild(style);
      
      // Render charts
      await loadWeeklyChart(stats.weeklyActivity || []);
      await loadMoodPieChart(stats.moodDistribution || {});
      
    } catch(e) {
      console.error(e);
      showError('Failed to load dashboard: ' + e.message);
    }
  }
  
  async function loadWeeklyChart(weeklyData) {
    const ctx = document.getElementById('weeklyChart');
    if (!ctx) return;
    if (State.chartInstances.weekly) { State.chartInstances.weekly.destroy(); }
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const today = new Date().getDay();
    const labels = [];
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = (today - i + 7) % 7;
      labels.push(days[d]);
      const found = weeklyData.find(w => w.day_index == d);
      data.push(found ? found.count : 0);
    }
    State.chartInstances.weekly = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: 'rgba(99,102,241,0.7)',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() } },
          y: { grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { stepSize: 1, color: getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() }, beginAtZero: true }
        }
      }
    });
  }
  
  async function loadMoodPieChart(distribution) {
    const ctx = document.getElementById('moodPieChart');
    if (!ctx) return;
    if (State.chartInstances.moodPie) { State.chartInstances.moodPie.destroy(); }
    const entries = Object.entries(distribution);
    if (!entries.length) {
      ctx.parentElement.innerHTML = '<div class="text-muted text-sm" style="text-align:center;padding:20px">No mood data yet</div>';
      return;
    }
    const moodColorMap = { happy:'#fde68a', excited:'#fbcfe8', calm:'#bae6fd', productive:'#bbf7d0', neutral:'#cbd5e1', tired:'#ddd6fe', sad:'#bfdbfe', angry:'#fca5a5', stressed:'#fdba74' };
    State.chartInstances.moodPie = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: entries.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1)),
        datasets: [{ data: entries.map(([,v]) => v), backgroundColor: entries.map(([k]) => moodColorMap[k] || '#6366f1'), borderWidth: 2, borderColor: getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim() }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 }, color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() } } }, cutout: '65%' }
    });
  }
  
  // ============ JOURNAL LIST ============
  async function loadJournal() {
    try {
      const data = await get('/journal?limit=50');
      const entries = data.entries || [];
      const content = document.getElementById('pageContent');
      if (!content) return;
      
      let filterMood = '', filterCat = '', filterTag = '';
      
      function renderJournalPage() {
        let filtered = entries.filter(e => {
          if (filterMood && e.mood !== filterMood) return false;
          if (filterCat && e.category !== filterCat) return false;
          if (filterTag && !JSON.parse(e.tags || '[]').includes(filterTag)) return false;
          return true;
        });
        
        content.innerHTML = \`
          <div class="fade-in">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;flex-wrap:wrap;gap:12px;">
              <div>
                <h1 style="font-size:24px;font-weight:800;">Journal</h1>
                <p class="text-secondary" style="margin-top:4px;">\${filtered.length} of \${entries.length} entries</p>
              </div>
              <button class="btn btn-primary" onclick="navigateTo('new-entry')"><i class="fas fa-plus"></i> New Entry</button>
            </div>
            
            <!-- Filters -->
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
              <select class="form-input" style="width:auto;padding:8px 12px;font-size:13px;" onchange="filterMood=this.value;renderJournalPage()" id="moodFilter">
                <option value="">All Moods</option>
                \${['happy','excited','calm','productive','neutral','tired','sad','angry','stressed'].map(m => \`<option value="\${m}" \${filterMood===m?'selected':''}>\${getMoodEmoji(m)} \${m.charAt(0).toUpperCase()+m.slice(1)}</option>\`).join('')}
              </select>
              <select class="form-input" style="width:auto;padding:8px 12px;font-size:13px;" onchange="filterCat=this.value;renderJournalPage()" id="catFilter">
                <option value="">All Categories</option>
                \${['Personal','Study','Work','Fitness','Travel','Goals'].map(c => \`<option value="\${c}" \${filterCat===c?'selected':''}>\${c}</option>\`).join('')}
              </select>
              \${filterMood || filterCat ? \`<button class="btn btn-secondary btn-sm" onclick="filterMood='';filterCat='';renderJournalPage()"><i class="fas fa-times"></i> Clear</button>\` : ''}
            </div>
            
            <div style="display:flex;flex-direction:column;gap:12px;">
              \${filtered.length === 0 ? \`
                <div class="empty-state">
                  <div class="empty-icon">📝</div>
                  <div class="empty-title">No entries found</div>
                  <div class="empty-desc">Try adjusting your filters or create a new entry</div>
                  <button class="btn btn-primary" onclick="navigateTo('new-entry')"><i class="fas fa-plus"></i> New Entry</button>
                </div>
              \` : filtered.map(e => renderEntryCard(e)).join('')}
            </div>
          </div>
        \`;
      }
      renderJournalPage();
    } catch(e) {
      showError('Failed to load journal: ' + e.message);
    }
  }
  
  function renderEntryCard(entry, compact = false) {
    const tags = JSON.parse(entry.tags || '[]');
    const date = new Date(entry.created_at);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const plainText = entry.content.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ');
    
    return \`
      <div class="journal-card" onclick="openEntry('\${entry.id}')">
        \${entry.is_draft ? '<div class="draft-badge">Draft</div>' : ''}
        <div class="journal-card-header">
          <div class="journal-card-title">\${entry.title}</div>
          <div class="journal-card-actions" onclick="event.stopPropagation()">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="editEntry('\${entry.id}')" title="Edit"><i class="fas fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteEntry('\${entry.id}', event)" title="Delete"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <div class="journal-card-meta">
          <span><i class="fas fa-calendar fa-xs"></i> \${dateStr}</span>
          <span><i class="fas fa-clock fa-xs"></i> \${timeStr}</span>
          <span><i class="fas fa-font fa-xs"></i> \${entry.word_count || 0} words</span>
          \${entry.category ? \`<span><i class="fas fa-folder fa-xs"></i> \${entry.category}</span>\` : ''}
        </div>
        \${!compact ? \`<div class="journal-card-preview">\${plainText}</div>\` : ''}
        <div class="journal-card-footer">
          \${entry.mood ? \`<span class="mood-badge mood-\${entry.mood}">\${getMoodEmoji(entry.mood)} \${entry.mood.charAt(0).toUpperCase()+entry.mood.slice(1)}</span>\` : ''}
          \${tags.slice(0,3).map(t => \`<span class="tag">#\${t}</span>\`).join('')}
        </div>
      </div>
    \`;
  }
  
  async function openEntry(id) {
    try {
      const data = await get('/journal/' + id);
      const entry = data.entry;
      if (!entry) return;
      const tags = JSON.parse(entry.tags || '[]');
      const date = new Date(entry.created_at);
      const ai = entry.ai_analysis ? JSON.parse(entry.ai_analysis) : null;
      
      showModal(\`
        <div class="modal-header">
          <div>
            <div class="modal-title">\${entry.title}</div>
            <div class="text-sm text-muted" style="margin-top:4px;">\${date.toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
          </div>
          <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
          \${entry.mood ? \`<span class="mood-badge mood-\${entry.mood}">\${getMoodEmoji(entry.mood)} \${entry.mood.charAt(0).toUpperCase()+entry.mood.slice(1)}</span>\` : ''}
          \${entry.category ? \`<span class="badge badge-accent"><i class="fas fa-folder"></i> \${entry.category}</span>\` : ''}
          <span class="badge" style="background:var(--bg-input);color:var(--text-secondary);"><i class="fas fa-font"></i> \${entry.word_count || 0} words</span>
          \${tags.map(t => \`<span class="tag">#\${t}</span>\`).join('')}
        </div>
        <div style="font-size:15px;line-height:1.8;color:var(--text-primary);\${!entry.content.includes('<') ? 'white-space:pre-wrap;' : ''}">\${entry.content}</div>
        \${ai ? \`
          <div class="ai-card" style="margin-top:20px;">
            <div style="font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">🤖 AI Analysis</div>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:10px;">
              \${ai.emotionalState ? \`<div><span class="text-muted text-xs">Emotional State</span><div class="font-semibold" style="margin-top:2px;">\${ai.emotionalState}</div></div>\` : ''}
              \${ai.positivityScore !== undefined ? \`<div><span class="text-muted text-xs">Positivity</span><div class="font-semibold" style="margin-top:2px;">\${ai.positivityScore}/10</div></div>\` : ''}
              \${ai.stressLevel ? \`<div><span class="text-muted text-xs">Stress Level</span><div class="font-semibold" style="margin-top:2px;">\${ai.stressLevel}</div></div>\` : ''}
              \${ai.productivityScore !== undefined ? \`<div><span class="text-muted text-xs">Productivity</span><div class="font-semibold" style="margin-top:2px;">\${ai.productivityScore}/10</div></div>\` : ''}
            </div>
            \${ai.summary ? \`<p class="text-sm text-secondary" style="line-height:1.7;">\${ai.summary}</p>\` : ''}
          </div>
        \` : ''}
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal()">Close</button>
          <button class="btn btn-primary" onclick="closeModal();editEntry('\${entry.id}')"><i class="fas fa-pen"></i> Edit</button>
        </div>
      \`);
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function editEntry(id) {
    try {
      const data = await get('/journal/' + id);
      State.editingEntry = data.entry;
      navigateTo('new-entry');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function deleteEntry(id, e) {
    e.stopPropagation();
    if (!confirm('Delete this journal entry? This cannot be undone.')) return;
    try {
      await del('/journal/' + id);
      toast('Entry deleted', 'success');
      navigateTo(State.currentPage);
    } catch(e) { toast(e.message, 'error'); }
  }
  
  // ============ NEW / EDIT ENTRY ============
  function loadNewEntry() {
    const entry = State.editingEntry;
    const tags = entry ? JSON.parse(entry.tags || '[]') : [];
    const isEdit = !!entry;
    
    const content = document.getElementById('pageContent');
    if (!content) return;
    
    content.innerHTML = \`
      <div class="fade-in">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;flex-wrap:wrap;gap:12px;">
          <div>
            <h1 style="font-size:24px;font-weight:800;">\${isEdit ? 'Edit Entry' : 'New Journal Entry'}</h1>
            <p class="text-secondary" style="margin-top:4px;">\${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="text-xs text-muted" id="autoSaveStatus"></span>
            <button class="btn btn-secondary btn-sm" onclick="saveDraft()"><i class="fas fa-save"></i> Save Draft</button>
            <button class="btn btn-ghost btn-sm" onclick="navigateTo('journal')"><i class="fas fa-times"></i> Cancel</button>
          </div>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 320px;gap:20px;" class="editor-layout">
          <!-- Editor Panel -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <!-- Title -->
            <div class="card" style="padding:16px;">
              <input type="text" class="form-input" id="entryTitle" placeholder="Give your entry a title..." 
                style="font-size:22px;font-weight:700;border:none;background:transparent;padding:4px 0;"
                value="\${entry?.title || ''}" oninput="triggerAutoSave()">
            </div>
            
            <!-- Voice Recorder -->
            <div class="card" style="padding:16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                <div class="font-semibold text-sm">Voice Journaling</div>
                <span class="badge badge-accent" style="font-size:10px;">BETA</span>
              </div>
              <div class="voice-recorder" id="voiceRecorder">
                <button class="record-btn" id="recordBtn" onclick="toggleRecording()">
                  <i class="fas fa-microphone" id="recordIcon"></i>
                </button>
                <div id="voiceStatus" style="color:var(--text-muted);font-size:13px;margin-bottom:8px;">Click to start recording</div>
                <div class="record-waveform" id="waveform" style="display:none;">
                  <div class="wave-bar" style="height:20px;"></div>
                  <div class="wave-bar" style="height:30px;"></div>
                  <div class="wave-bar" style="height:20px;"></div>
                  <div class="wave-bar" style="height:35px;"></div>
                  <div class="wave-bar" style="height:20px;"></div>
                </div>
                <div id="voiceTimer" style="font-size:12px;color:var(--text-muted);margin-top:4px;"></div>
              </div>
            </div>
            
            <!-- Rich Text Editor -->
            <div class="card" style="padding:16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
                <div class="font-semibold text-sm">Content</div>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-secondary btn-sm" onclick="getAIWritingHelp()" id="aiHelpBtn"><i class="fas fa-magic"></i> AI Assist</button>
                </div>
              </div>
              <div class="editor-toolbar" id="editorToolbar">
                <button class="toolbar-btn" onclick="formatDoc('bold')" title="Bold"><i class="fas fa-bold"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('italic')" title="Italic"><i class="fas fa-italic"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('underline')" title="Underline"><i class="fas fa-underline"></i></button>
                <div class="toolbar-separator"></div>
                <button class="toolbar-btn" onclick="formatDoc('formatBlock','H1')" title="H1"><span style="font-weight:700;font-size:11px">H1</span></button>
                <button class="toolbar-btn" onclick="formatDoc('formatBlock','H2')" title="H2"><span style="font-weight:700;font-size:11px">H2</span></button>
                <button class="toolbar-btn" onclick="formatDoc('formatBlock','H3')" title="H3"><span style="font-weight:700;font-size:11px">H3</span></button>
                <div class="toolbar-separator"></div>
                <button class="toolbar-btn" onclick="formatDoc('insertUnorderedList')" title="Bullet List"><i class="fas fa-list-ul"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('insertOrderedList')" title="Numbered List"><i class="fas fa-list-ol"></i></button>
                <div class="toolbar-separator"></div>
                <button class="toolbar-btn" onclick="formatDoc('formatBlock','BLOCKQUOTE')" title="Quote"><i class="fas fa-quote-left"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('formatBlock','PRE')" title="Code"><i class="fas fa-code"></i></button>
                <div class="toolbar-separator"></div>
                <button class="toolbar-btn" onclick="formatDoc('justifyLeft')" title="Left"><i class="fas fa-align-left"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('justifyCenter')" title="Center"><i class="fas fa-align-center"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('justifyRight')" title="Right"><i class="fas fa-align-right"></i></button>
                <div class="toolbar-separator"></div>
                <button class="toolbar-btn" onclick="insertImage()" title="Insert Image"><i class="fas fa-image"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('undo')" title="Undo"><i class="fas fa-undo"></i></button>
                <button class="toolbar-btn" onclick="formatDoc('redo')" title="Redo"><i class="fas fa-redo"></i></button>
              </div>
              <div class="editor-content" id="editorContent" contenteditable="true" 
                oninput="updateWordCount();triggerAutoSave()"
                data-placeholder="Start writing your thoughts...">\${entry?.content || ''}</div>
              <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:var(--text-muted);">
                <span id="wordCountDisplay">0 words</span>
                <span id="charCount">0 chars</span>
              </div>
            </div>
            
            <!-- AI Writing Assistant -->
            <div class="ai-card" id="aiAssistPanel" style="display:none;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
                <div class="ai-icon" style="width:28px;height:28px;border-radius:7px;font-size:13px;margin-bottom:0"><i class="fas fa-brain"></i></div>
                <div class="font-semibold text-sm">AI Writing Assistant</div>
              </div>
              <div id="aiAssistContent" style="font-size:13.5px;line-height:1.7;color:var(--text-secondary);"></div>
            </div>
          </div>
          
          <!-- Side Panel -->
          <div style="display:flex;flex-direction:column;gap:14px;">
            <!-- Mood -->
            <div class="card" style="padding:16px;">
              <div class="font-semibold text-sm" style="margin-bottom:12px;"><i class="fas fa-heart" style="color:#be185d;margin-right:6px;"></i>How are you feeling?</div>
              <div class="mood-grid" id="moodGrid">
                \${renderMoodOptions(entry?.mood || '')}
              </div>
            </div>
            
            <!-- Category -->
            <div class="card" style="padding:16px;">
              <div class="font-semibold text-sm" style="margin-bottom:10px;"><i class="fas fa-folder" style="color:var(--accent);margin-right:6px;"></i>Category</div>
              <select class="form-input" id="entryCategory">
                \${['Personal','Study','Work','Fitness','Travel','Goals'].map(c => \`<option value="\${c}" \${entry?.category===c?'selected':''}>\${c}</option>\`).join('')}
              </select>
            </div>
            
            <!-- Tags -->
            <div class="card" style="padding:16px;">
              <div class="font-semibold text-sm" style="margin-bottom:10px;"><i class="fas fa-tags" style="color:var(--accent);margin-right:6px;"></i>Tags</div>
              <div id="tagsList" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                \${tags.map(t => \`<span class="tag" style="cursor:pointer;" onclick="removeTag('\${t}')">#\${t} <i class="fas fa-times" style="font-size:9px;"></i></span>\`).join('')}
              </div>
              <div style="display:flex;gap:6px;">
                <input type="text" class="form-input" id="tagInput" placeholder="Add tag..." 
                  style="font-size:13px;" onkeydown="if(event.key==='Enter'||event.key===','){event.preventDefault();addTag();}">
                <button class="btn btn-secondary btn-sm" onclick="addTag()"><i class="fas fa-plus"></i></button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;">
                \${['work','personal','health','gratitude','goals','reflection'].map(s => \`<span class="tag" style="cursor:pointer;font-size:10px;" onclick="addTagDirect('\${s}')">\${s}</span>\`).join('')}
              </div>
            </div>
            
            <!-- Submit -->
            <button class="btn btn-primary btn-lg" onclick="saveEntry()">
              <i class="fas fa-\${isEdit ? 'save' : 'paper-plane'}"></i> \${isEdit ? 'Update Entry' : 'Publish Entry'}
            </button>
            
            <!-- AI Mood Analysis -->
            <div class="card" style="padding:16px;">
              <div class="font-semibold text-sm" style="margin-bottom:10px;"><i class="fas fa-brain" style="color:#8b5cf6;margin-right:6px;"></i>AI Mood Analysis</div>
              <p class="text-sm text-muted" style="margin-bottom:10px;">Let AI analyze your writing for emotional insights</p>
              <button class="btn btn-secondary w-full" onclick="analyzeEntryMood()" id="analyzeBtn">
                <i class="fas fa-magic"></i> Analyze Entry
              </button>
              <div id="analysisResult" style="margin-top:12px;"></div>
            </div>
          </div>
        </div>
      </div>
      
      <style>
        .editor-layout { }
        @media(max-width:768px){ .editor-layout { grid-template-columns:1fr !important; } }
      </style>
    \`;
    
    updateWordCount();
    initTagsState(tags);
    
    if (!entry) State.editingEntry = null;
  }
  
  let currentTags = [];
  let selectedMood = '';
  
  function initTagsState(tags) {
    currentTags = [...tags];
    selectedMood = State.editingEntry?.mood || '';
  }
  
  function renderMoodOptions(selected = '') {
    const moods = [
      { id: 'happy', emoji: '😊', label: 'Happy' },
      { id: 'excited', emoji: '🤩', label: 'Excited' },
      { id: 'calm', emoji: '😌', label: 'Calm' },
      { id: 'productive', emoji: '💪', label: 'Productive' },
      { id: 'neutral', emoji: '😐', label: 'Neutral' },
      { id: 'tired', emoji: '😴', label: 'Tired' },
      { id: 'sad', emoji: '😢', label: 'Sad' },
      { id: 'angry', emoji: '😤', label: 'Angry' },
      { id: 'stressed', emoji: '😰', label: 'Stressed' }
    ];
    return moods.map(m => \`
      <div class="mood-option \${selected === m.id ? 'selected' : ''}" onclick="selectMood('\${m.id}')">
        <span class="mood-emoji">\${m.emoji}</span>
        <span class="mood-label">\${m.label}</span>
      </div>
    \`).join('');
  }
  
  function selectMood(mood) {
    selectedMood = selectedMood === mood ? '' : mood;
    document.getElementById('moodGrid').innerHTML = renderMoodOptions(selectedMood);
  }
  
  function addTag() {
    const input = document.getElementById('tagInput');
    const val = input.value.trim().replace(/[,#]/g, '');
    if (val && !currentTags.includes(val)) {
      currentTags.push(val);
      renderTagsList();
      input.value = '';
    }
  }
  
  function addTagDirect(tag) {
    if (!currentTags.includes(tag)) {
      currentTags.push(tag);
      renderTagsList();
    }
  }
  
  function removeTag(tag) {
    currentTags = currentTags.filter(t => t !== tag);
    renderTagsList();
  }
  
  function renderTagsList() {
    const el = document.getElementById('tagsList');
    if (el) el.innerHTML = currentTags.map(t => \`<span class="tag" style="cursor:pointer;" onclick="removeTag('\${t}')">#\${t} <i class="fas fa-times" style="font-size:9px;"></i></span>\`).join('');
  }
  
  function formatDoc(cmd, value = null) {
    document.execCommand(cmd, false, value);
    document.getElementById('editorContent')?.focus();
  }
  
  function insertImage() {
    const url = prompt('Enter image URL:');
    if (url) formatDoc('insertImage', url);
  }
  
  function updateWordCount() {
    const el = document.getElementById('editorContent');
    if (!el) return;
    const text = el.innerText || '';
    const words = text.trim().split(/\\s+/).filter(w => w).length;
    const chars = text.length;
    const wc = document.getElementById('wordCountDisplay');
    const cc = document.getElementById('charCount');
    if (wc) wc.textContent = words + ' words';
    if (cc) cc.textContent = chars + ' chars';
  }
  
  function triggerAutoSave() {
    clearTimeout(State.autoSaveTimer);
    const status = document.getElementById('autoSaveStatus');
    if (status) status.textContent = 'Unsaved changes...';
    State.autoSaveTimer = setTimeout(async () => {
      if (State.editingEntry) {
        await autoSaveEntry();
      }
    }, 3000);
  }
  
  async function autoSaveEntry() {
    const status = document.getElementById('autoSaveStatus');
    try {
      await saveEntryData(true);
      if (status) status.textContent = 'Auto-saved ✓';
      setTimeout(() => { if (status) status.textContent = ''; }, 2000);
    } catch(e) {
      if (status) status.textContent = 'Save failed';
    }
  }
  
  async function saveDraft() {
    try {
      await saveEntryData(true, true);
      toast('Draft saved!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function saveEntry() {
    try {
      await saveEntryData(false, false);
      toast(State.editingEntry ? 'Entry updated!' : 'Entry published!', 'success');
      State.editingEntry = null;
      navigateTo('journal');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function saveEntryData(isAutoSave = false, isDraft = null) {
    const title = document.getElementById('entryTitle')?.value?.trim();
    const content = document.getElementById('editorContent')?.innerHTML || '';
    const category = document.getElementById('entryCategory')?.value || 'Personal';
    
    if (!title) throw new Error('Please enter a title');
    
    const body = {
      title,
      content,
      mood: selectedMood || null,
      category,
      tags: currentTags,
      is_draft: isDraft !== null ? isDraft : (isAutoSave ? 1 : 0)
    };
    
    if (State.editingEntry) {
      await put('/journal/' + State.editingEntry.id, body);
    } else {
      const data = await post('/journal', body);
      if (!isAutoSave) State.editingEntry = data.entry;
    }
  }
  
  // AI Writing Assistant
  async function getAIWritingHelp() {
    const content = document.getElementById('editorContent')?.innerText || '';
    const title = document.getElementById('entryTitle')?.value || '';
    if (!content.trim() && !title.trim()) {
      toast('Write something first!', 'warning');
      return;
    }
    
    const btn = document.getElementById('aiHelpBtn');
    const panel = document.getElementById('aiAssistPanel');
    const aiContent = document.getElementById('aiAssistContent');
    
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width:12px;height:12px;"></div> Thinking...';
    panel.style.display = 'block';
    aiContent.innerHTML = '<div class="ai-typing"><span></span><span></span><span></span></div>';
    
    try {
      const data = await post('/ai/writing-assist', {
        title,
        content,
        type: 'expand'
      });
      aiContent.innerHTML = \`<p style="line-height:1.8;">\${data.result?.replace(/\\n/g, '<br>') || 'No suggestions available.'}</p>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button class="btn btn-primary btn-sm" onclick="insertAISuggestion()">Insert Suggestions</button>
          <button class="btn btn-secondary btn-sm" onclick="document.getElementById('aiAssistPanel').style.display='none'">Dismiss</button>
        </div>\`;
    } catch(e) {
      aiContent.innerHTML = \`<p class="text-danger">\${e.message}</p>\`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-magic"></i> AI Assist';
    }
  }
  
  function insertAISuggestion() {
    const panel = document.getElementById('aiAssistPanel');
    const content = document.getElementById('aiAssistContent');
    const text = content.querySelector('p')?.innerText || '';
    const editor = document.getElementById('editorContent');
    if (editor && text) {
      editor.innerHTML += '<br><br>' + text;
      updateWordCount();
    }
    panel.style.display = 'none';
    toast('Suggestions inserted!', 'success');
  }
  
  async function analyzeEntryMood() {
    const content = document.getElementById('editorContent')?.innerText || '';
    if (!content.trim()) { toast('Write something first!', 'warning'); return; }
    
    const btn = document.getElementById('analyzeBtn');
    const result = document.getElementById('analysisResult');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width:12px;height:12px;"></div> Analyzing...';
    result.innerHTML = '<div class="ai-typing" style="justify-content:center;margin:10px 0;"><span></span><span></span><span></span></div>';
    
    try {
      const data = await post('/ai/analyze-mood', { content });
      const a = data.analysis || {};
      result.innerHTML = \`
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
          <div style="text-align:center;padding:10px;background:var(--bg-input);border-radius:var(--radius-sm);">
            <div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:3px;">Positivity</div>
            <div style="font-size:22px;font-weight:800;color:var(--success)">\${a.positivityScore || '?'}/10</div>
          </div>
          <div style="text-align:center;padding:10px;background:var(--bg-input);border-radius:var(--radius-sm);">
            <div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:3px;">Stress</div>
            <div style="font-size:22px;font-weight:800;color:\${a.stressLevel==='High'?'var(--danger)':a.stressLevel==='Medium'?'var(--warning)':'var(--success)'}">\${a.stressLevel || '?'}</div>
          </div>
        </div>
        \${a.emotionalState ? \`<div class="badge badge-accent" style="margin-bottom:6px;">\${a.emotionalState}</div>\` : ''}
        \${a.summary ? \`<p class="text-xs text-secondary" style="line-height:1.6;">\${a.summary}</p>\` : ''}
      \`;
      if (a.suggestedMood && !selectedMood) {
        selectedMood = a.suggestedMood;
        document.getElementById('moodGrid').innerHTML = renderMoodOptions(selectedMood);
      }
    } catch(e) {
      result.innerHTML = \`<p class="text-xs text-danger">\${e.message}</p>\`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-magic"></i> Analyze Entry';
    }
  }
  
  // Voice Recording
  let recordingTimer = null;
  let recordingSeconds = 0;
  
  async function toggleRecording() {
    if (!State.isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        State.mediaRecorder = new MediaRecorder(stream);
        State.audioChunks = [];
        State.mediaRecorder.ondataavailable = e => State.audioChunks.push(e.data);
        State.mediaRecorder.onstop = processRecording;
        State.mediaRecorder.start();
        State.isRecording = true;
        
        document.getElementById('recordBtn').classList.add('recording');
        document.getElementById('recordIcon').className = 'fas fa-stop';
        document.getElementById('voiceRecorder').classList.add('recording');
        document.getElementById('voiceStatus').textContent = 'Recording...';
        document.getElementById('waveform').style.display = 'flex';
        
        recordingSeconds = 0;
        recordingTimer = setInterval(() => {
          recordingSeconds++;
          const mins = Math.floor(recordingSeconds/60).toString().padStart(2,'0');
          const secs = (recordingSeconds%60).toString().padStart(2,'0');
          document.getElementById('voiceTimer').textContent = mins + ':' + secs;
        }, 1000);
      } catch(e) {
        toast('Microphone access denied', 'error');
      }
    } else {
      State.mediaRecorder.stop();
      State.mediaRecorder.stream.getTracks().forEach(t => t.stop());
      State.isRecording = false;
      clearInterval(recordingTimer);
      document.getElementById('recordBtn').classList.remove('recording');
      document.getElementById('recordIcon').className = 'fas fa-microphone';
      document.getElementById('voiceRecorder').classList.remove('recording');
      document.getElementById('voiceStatus').textContent = 'Processing audio...';
      document.getElementById('waveform').style.display = 'none';
    }
  }
  
  async function processRecording() {
    const blob = new Blob(State.audioChunks, { type: 'audio/webm' });
    const status = document.getElementById('voiceStatus');
    
    try {
      status.textContent = 'Converting speech to text...';
      // Use Web Speech API as fallback
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const formData = new FormData();
          formData.append('audio', blob, 'recording.webm');
          const data = await api('POST', '/ai/speech-to-text', formData, true);
          
          const editor = document.getElementById('editorContent');
          if (editor && data.text) {
            editor.innerHTML += (editor.innerHTML ? '<br>' : '') + data.text;
            updateWordCount();
            toast('Voice transcribed successfully!', 'success');
          }
        } catch(e) {
          toast('Transcription failed: ' + e.message, 'error');
        }
        status.textContent = 'Click to start recording';
        document.getElementById('voiceTimer').textContent = '';
      };
      reader.readAsArrayBuffer(blob);
    } catch(e) {
      status.textContent = 'Click to start recording';
      document.getElementById('voiceTimer').textContent = '';
    }
  }
  
  // ============ MOOD TRACKER ============
  async function loadMoodTracker() {
    try {
      const data = await get('/mood?days=30');
      const logs = data.logs || [];
      const content = document.getElementById('pageContent');
      if (!content) return;
      
      content.innerHTML = \`
        <div class="fade-in">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
            <div>
              <h1 style="font-size:24px;font-weight:800;">Mood Tracker</h1>
              <p class="text-secondary" style="margin-top:4px;">Track and analyze your emotional well-being</p>
            </div>
            <button class="btn btn-primary" onclick="showLogMoodModal()"><i class="fas fa-plus"></i> Log Mood</button>
          </div>
          
          <!-- Quick Mood Log -->
          <div class="card" style="margin-bottom:20px;">
            <div class="card-title" style="margin-bottom:14px;">How are you feeling right now?</div>
            <div class="mood-grid">
              \${renderMoodButtons()}
            </div>
          </div>
          
          <div class="grid-2" style="margin-bottom:20px;">
            <!-- Mood Trend Chart -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">30-Day Mood Trend</div>
              </div>
              <div class="chart-container">
                <canvas id="moodTrendChart" height="200"></canvas>
              </div>
            </div>
            
            <!-- Mood Distribution -->
            <div class="card">
              <div class="card-header">
                <div class="card-title">Mood Distribution</div>
              </div>
              <div class="chart-container">
                <canvas id="moodDistChart" height="200"></canvas>
              </div>
            </div>
          </div>
          
          <!-- Mood History -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Mood History</div>
              <div class="text-sm text-muted">\${logs.length} entries</div>
            </div>
            <div id="moodHistoryList">
              \${logs.length === 0 ? \`
                <div class="empty-state">
                  <div class="empty-icon">💭</div>
                  <div class="empty-title">No mood data yet</div>
                  <div class="empty-desc">Start tracking your daily moods</div>
                </div>
              \` : logs.slice(0,20).map(log => \`
                <div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--border);">
                  <div style="font-size:28px;">\${getMoodEmoji(log.mood)}</div>
                  <div style="flex:1">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="mood-badge mood-\${log.mood}">\${log.mood.charAt(0).toUpperCase()+log.mood.slice(1)}</span>
                      <span class="text-xs text-muted">\${new Date(log.logged_at).toLocaleDateString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
                    </div>
                    \${log.note ? \`<div class="text-sm text-secondary" style="margin-top:3px;">\${log.note}</div>\` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:4px;">
                    \${Array.from({length:10}).map((_,i) => \`<div style="width:6px;height:\${6+(i<log.mood_score?8:0)}px;background:\${i<log.mood_score?getMoodColor(log.mood):'var(--border)'};border-radius:2px;"></div>\`).join('')}
                  </div>
                </div>
              \`).join('')}
            </div>
          </div>
        </div>
      \`;
      
      renderMoodTrendChart(logs);
      renderMoodDistChart(logs);
    } catch(e) { showError(e.message); }
  }
  
  function renderMoodButtons() {
    const moods = [
      { id: 'happy', emoji: '😊' }, { id: 'excited', emoji: '🤩' }, { id: 'calm', emoji: '😌' },
      { id: 'productive', emoji: '💪' }, { id: 'neutral', emoji: '😐' }, { id: 'tired', emoji: '😴' },
      { id: 'sad', emoji: '😢' }, { id: 'angry', emoji: '😤' }, { id: 'stressed', emoji: '😰' }
    ];
    return moods.map(m => \`
      <div class="mood-option" onclick="quickLogMood('\${m.id}')">
        <span class="mood-emoji">\${m.emoji}</span>
        <span class="mood-label">\${m.id.charAt(0).toUpperCase()+m.id.slice(1)}</span>
      </div>
    \`).join('');
  }
  
  async function quickLogMood(mood) {
    try {
      await post('/mood', { mood, note: '' });
      toast(\`Mood logged: \${getMoodEmoji(mood)} \${mood}\`, 'success');
      loadMoodTracker();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  function showLogMoodModal() {
    let note = '';
    let selectedM = '';
    showModal(\`
      <div class="modal-header">
        <div class="modal-title">Log Your Mood</div>
        <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
      </div>
      <div class="mood-grid" style="margin-bottom:16px;" id="moodModalGrid">
        \${renderMoodOptions('')}
      </div>
      <div class="form-group">
        <label class="form-label">Add a note (optional)</label>
        <textarea class="form-input" id="moodNoteInput" rows="3" placeholder="How are you feeling? What's on your mind?"></textarea>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="submitMoodLog()"><i class="fas fa-heart"></i> Log Mood</button>
      </div>
    \`);
    
    // Override selectMood for modal
    window._modalMood = '';
    document.querySelectorAll('#moodModalGrid .mood-option').forEach(el => {
      const moodId = el.getAttribute('onclick')?.match(/'([^']+)'/)?.[1];
      el.onclick = () => {
        window._modalMood = moodId;
        document.querySelectorAll('#moodModalGrid .mood-option').forEach(e => e.classList.remove('selected'));
        el.classList.add('selected');
      };
    });
  }
  
  async function submitMoodLog() {
    const mood = window._modalMood;
    const note = document.getElementById('moodNoteInput')?.value || '';
    if (!mood) { toast('Please select a mood', 'warning'); return; }
    try {
      await post('/mood', { mood, note });
      closeModal();
      toast(\`Mood logged: \${getMoodEmoji(mood)} \${mood}\`, 'success');
      loadMoodTracker();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  function renderMoodTrendChart(logs) {
    const ctx = document.getElementById('moodTrendChart');
    if (!ctx) return;
    if (State.chartInstances.moodTrend) State.chartInstances.moodTrend.destroy();
    
    const moodScoreMap = { happy:8, excited:9, calm:7, productive:8, neutral:5, tired:4, sad:3, angry:2, stressed:3 };
    const last14 = [];
    const scores = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      last14.push(d.toLocaleDateString('en-US', { month:'short', day:'numeric' }));
      const dayLogs = logs.filter(l => l.logged_at.startsWith(ds));
      const avg = dayLogs.length ? dayLogs.reduce((a,l) => a+(moodScoreMap[l.mood]||5), 0)/dayLogs.length : null;
      scores.push(avg);
    }
    
    State.chartInstances.moodTrend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: last14,
        datasets: [{
          label: 'Mood Score',
          data: scores,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.1)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#6366f1',
          pointRadius: 4,
          spanGaps: true
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 10, grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { stepSize: 2, color: '#94a3b8' } },
          x: { grid: { display: false }, ticks: { color: '#94a3b8', maxRotation: 45 } }
        }
      }
    });
  }
  
  function renderMoodDistChart(logs) {
    const ctx = document.getElementById('moodDistChart');
    if (!ctx) return;
    if (State.chartInstances.moodDist) State.chartInstances.moodDist.destroy();
    
    const dist = {};
    logs.forEach(l => { dist[l.mood] = (dist[l.mood] || 0) + 1; });
    const entries = Object.entries(dist).sort((a,b) => b[1]-a[1]);
    
    if (!entries.length) {
      ctx.parentElement.innerHTML = '<div class="empty-state"><div class="empty-icon">😶</div><div class="empty-title">No data</div></div>';
      return;
    }
    
    const moodColorMap = { happy:'#fde68a', excited:'#fbcfe8', calm:'#bae6fd', productive:'#bbf7d0', neutral:'#cbd5e1', tired:'#ddd6fe', sad:'#bfdbfe', angry:'#fca5a5', stressed:'#fdba74' };
    State.chartInstances.moodDist = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: entries.map(([k]) => k.charAt(0).toUpperCase()+k.slice(1)),
        datasets: [{ data: entries.map(([,v]) => v), backgroundColor: entries.map(([k]) => moodColorMap[k]||'#6366f1'), borderRadius: 6, borderSkipped: false }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: { grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { stepSize: 1, color: '#94a3b8' } }
        }
      }
    });
  }
  
  // ============ ANALYTICS ============
  async function loadAnalytics() {
    try {
      const [statsData, moodData] = await Promise.all([
        get('/analytics/stats'),
        get('/mood?days=30')
      ]);
      const stats = statsData.stats || {};
      const logs = moodData.logs || [];
      
      const content = document.getElementById('pageContent');
      if (!content) return;
      
      content.innerHTML = \`
        <div class="fade-in">
          <div style="margin-bottom:24px;">
            <h1 style="font-size:24px;font-weight:800;">Analytics</h1>
            <p class="text-secondary" style="margin-top:4px;">Deep insights into your journaling patterns</p>
          </div>
          
          <!-- Overview Stats -->
          <div class="grid-4" style="margin-bottom:24px;">
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--accent-light);color:var(--accent)"><i class="fas fa-book"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.totalEntries || 0}</div>
                <div class="stat-label">Total Entries</div>
                <div class="stat-change up"><i class="fas fa-trending-up"></i> This month</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--warning-light);color:var(--warning)"><i class="fas fa-fire"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.longestStreak || 0}</div>
                <div class="stat-label">Longest Streak</div>
                <div class="stat-change up"><i class="fas fa-star"></i> Best record</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--success-light);color:var(--success)"><i class="fas fa-align-left"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.avgWords || 0}</div>
                <div class="stat-label">Avg Words/Entry</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:var(--info-light);color:var(--info)"><i class="fas fa-calendar-check"></i></div>
              <div class="stat-info">
                <div class="stat-value">\${stats.thisMonthEntries || 0}</div>
                <div class="stat-label">Entries This Month</div>
              </div>
            </div>
          </div>
          
          <div class="grid-2" style="margin-bottom:20px;">
            <!-- Writing Frequency -->
            <div class="card">
              <div class="card-header"><div class="card-title">Writing Frequency (30 days)</div></div>
              <div class="chart-container">
                <canvas id="freqChart" height="220"></canvas>
              </div>
            </div>
            
            <!-- Mood Timeline -->
            <div class="card">
              <div class="card-header"><div class="card-title">Mood Timeline</div></div>
              <div class="chart-container">
                <canvas id="moodTimelineChart" height="220"></canvas>
              </div>
            </div>
          </div>
          
          <div class="grid-2" style="margin-bottom:20px;">
            <!-- Category Distribution -->
            <div class="card">
              <div class="card-header"><div class="card-title">Categories Breakdown</div></div>
              <div class="chart-container">
                <canvas id="catChart" height="200"></canvas>
              </div>
            </div>
            
            <!-- Word Count Trend -->
            <div class="card">
              <div class="card-header"><div class="card-title">Writing Volume Trend</div></div>
              <div class="chart-container">
                <canvas id="wordChart" height="200"></canvas>
              </div>
            </div>
          </div>
          
          <!-- Time of Day Analysis -->
          <div class="card" style="margin-bottom:20px;">
            <div class="card-header"><div class="card-title">Writing Patterns by Hour</div></div>
            <div class="chart-container">
              <canvas id="hourChart" height="160"></canvas>
            </div>
          </div>
        </div>
      \`;
      
      await renderAnalyticsCharts(stats, logs);
    } catch(e) { showError(e.message); }
  }
  
  async function renderAnalyticsCharts(stats, logs) {
    // Frequency chart
    const freqCtx = document.getElementById('freqChart');
    if (freqCtx) {
      if (State.chartInstances.freq) State.chartInstances.freq.destroy();
      const labels = [], data = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate()-i);
        labels.push(i % 5 === 0 ? d.toLocaleDateString('en-US',{month:'short',day:'numeric'}) : '');
        const dayStr = d.toISOString().split('T')[0];
        const found = (stats.dailyActivity || []).find(a => a.date === dayStr);
        data.push(found ? found.count : 0);
      }
      State.chartInstances.freq = new Chart(freqCtx, {
        type: 'bar',
        data: { labels, datasets: [{ data, backgroundColor: 'rgba(99,102,241,0.7)', borderRadius: 4, borderSkipped: false }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: { x: { grid: { display: false }, ticks: { color: '#94a3b8' } }, y: { grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { stepSize: 1, color: '#94a3b8' }, beginAtZero: true } } }
      });
    }
    
    // Mood timeline
    const moodCtx = document.getElementById('moodTimelineChart');
    if (moodCtx) {
      if (State.chartInstances.moodTimeline) State.chartInstances.moodTimeline.destroy();
      const moodScoreMap = { happy:8, excited:9, calm:7, productive:8, neutral:5, tired:4, sad:3, angry:2, stressed:3 };
      const labels = [], scores = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate()-i);
        const ds = d.toISOString().split('T')[0];
        labels.push(i % 5 === 0 ? d.toLocaleDateString('en-US',{month:'short',day:'numeric'}) : '');
        const dayLogs = logs.filter(l => l.logged_at?.startsWith(ds));
        scores.push(dayLogs.length ? dayLogs.reduce((a,l) => a+(moodScoreMap[l.mood]||5),0)/dayLogs.length : null);
      }
      State.chartInstances.moodTimeline = new Chart(moodCtx, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Mood', data: scores, borderColor: '#ec4899', backgroundColor: 'rgba(236,72,153,0.1)', tension: 0.4, fill: true, pointRadius: 3, spanGaps: true }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: { y: { min: 0, max: 10, grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { color: '#94a3b8' } }, x: { grid: { display: false }, ticks: { color: '#94a3b8' } } } }
      });
    }
    
    // Category chart
    const catCtx = document.getElementById('catChart');
    if (catCtx && stats.categoryDistribution) {
      if (State.chartInstances.cat) State.chartInstances.cat.destroy();
      const entries = Object.entries(stats.categoryDistribution);
      State.chartInstances.cat = new Chart(catCtx, {
        type: 'doughnut',
        data: { labels: entries.map(([k]) => k), datasets: [{ data: entries.map(([,v]) => v), backgroundColor: ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444'], borderWidth: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 }, color: '#94a3b8' } } }, cutout: '60%' }
      });
    }
    
    // Word count trend
    const wordCtx = document.getElementById('wordChart');
    if (wordCtx) {
      if (State.chartInstances.word) State.chartInstances.word.destroy();
      const labels = [], wordData = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate()-i);
        labels.push(d.toLocaleDateString('en-US',{month:'short',day:'numeric'}));
        const ds = d.toISOString().split('T')[0];
        const found = (stats.dailyWords || []).find(a => a.date === ds);
        wordData.push(found ? found.total_words : 0);
      }
      State.chartInstances.word = new Chart(wordCtx, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Words', data: wordData, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', tension: 0.4, fill: true, pointRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: { y: { grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { color: '#94a3b8' } }, x: { grid: { display: false }, ticks: { color: '#94a3b8', maxRotation: 45 } } } }
      });
    }
    
    // Hour analysis
    const hourCtx = document.getElementById('hourChart');
    if (hourCtx && stats.hourlyActivity) {
      if (State.chartInstances.hour) State.chartInstances.hour.destroy();
      const hours = Array.from({length:24},(_,i) => i);
      const hourData = hours.map(h => { const f = stats.hourlyActivity.find(a => a.hour === h); return f ? f.count : 0; });
      const hourLabels = hours.map(h => h === 0 ? '12am' : h < 12 ? h+'am' : h === 12 ? '12pm' : (h-12)+'pm');
      State.chartInstances.hour = new Chart(hourCtx, {
        type: 'bar',
        data: { labels: hourLabels, datasets: [{ data: hourData, backgroundColor: hourData.map(v => v > 0 ? 'rgba(99,102,241,0.7)' : 'rgba(148,163,184,0.1)'), borderRadius: 4, borderSkipped: false }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: { x: { grid: { display: false }, ticks: { color: '#94a3b8', maxRotation: 45 } }, y: { grid: { color: 'rgba(148,163,184,0.1)' }, ticks: { stepSize: 1, color: '#94a3b8' }, beginAtZero: true } } }
      });
    }
  }
  
  // ============ AI INSIGHTS ============
  async function loadAIInsights() {
    const content = document.getElementById('pageContent');
    if (!content) return;
    
    content.innerHTML = \`
      <div class="fade-in">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
          <div>
            <h1 style="font-size:24px;font-weight:800;">AI Insights</h1>
            <p class="text-secondary" style="margin-top:4px;">Powered by advanced AI analysis</p>
          </div>
          <button class="btn btn-primary" onclick="generateWeeklyReflection()" id="reflectionBtn">
            <i class="fas fa-brain"></i> Generate Weekly Reflection
          </button>
        </div>
        
        <div class="grid-2" style="margin-bottom:20px;">
          <div class="card" style="background:linear-gradient(135deg,rgba(99,102,241,0.08),rgba(139,92,246,0.08));border:1px solid rgba(99,102,241,0.2);">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <div style="width:42px;height:42px;background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;flex-shrink:0;"><i class="fas fa-heart-pulse"></i></div>
              <div>
                <div class="font-bold">Emotional Patterns</div>
                <div class="text-sm text-muted">AI-detected patterns in your writing</div>
              </div>
            </div>
            <div id="emotionalPatterns"><div class="ai-typing"><span></span><span></span><span></span></div></div>
          </div>
          
          <div class="card" style="background:linear-gradient(135deg,rgba(16,185,129,0.08),rgba(6,182,212,0.08));border:1px solid rgba(16,185,129,0.2);">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <div style="width:42px;height:42px;background:linear-gradient(135deg,#10b981,#06b6d4);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;flex-shrink:0;"><i class="fas fa-chart-line"></i></div>
              <div>
                <div class="font-bold">Productivity Insights</div>
                <div class="text-sm text-muted">Based on your journal entries</div>
              </div>
            </div>
            <div id="productivityInsights"><div class="ai-typing"><span></span><span></span><span></span></div></div>
          </div>
        </div>
        
        <!-- Weekly Reflection Section -->
        <div class="card" style="margin-bottom:20px;" id="weeklyReflectionCard">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
            <div style="width:42px;height:42px;background:linear-gradient(135deg,#f59e0b,#ef4444);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;flex-shrink:0;"><i class="fas fa-calendar-week"></i></div>
            <div>
              <div class="font-bold text-lg">Weekly Reflection</div>
              <div class="text-sm text-muted">AI-generated summary of your week</div>
            </div>
          </div>
          <div id="weeklyReflectionContent">
            <div style="text-align:center;padding:32px;color:var(--text-muted);">
              <i class="fas fa-brain" style="font-size:36px;opacity:0.3;margin-bottom:12px;display:block;"></i>
              <p>Click "Generate Weekly Reflection" to get personalized insights about your week</p>
            </div>
          </div>
        </div>
        
        <!-- Reflection Questions -->
        <div class="card" style="margin-bottom:20px;">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
            <div style="width:42px;height:42px;background:linear-gradient(135deg,#8b5cf6,#6366f1);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;flex-shrink:0;"><i class="fas fa-question-circle"></i></div>
            <div>
              <div class="font-bold">Daily Reflection Questions</div>
              <div class="text-sm text-muted">Thought-provoking prompts for today</div>
            </div>
          </div>
          <div id="reflectionQuestions"><div class="ai-typing"><span></span><span></span><span></span></div></div>
        </div>
        
        <!-- Mood Correlations -->
        <div class="card">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
            <div style="width:42px;height:42px;background:linear-gradient(135deg,#ec4899,#f43f5e);border-radius:10px;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;flex-shrink:0;"><i class="fas fa-link"></i></div>
            <div>
              <div class="font-bold">Mood Correlations</div>
              <div class="text-sm text-muted">What affects your mood</div>
            </div>
          </div>
          <div id="moodCorrelations"><div class="ai-typing"><span></span><span></span><span></span></div></div>
        </div>
      </div>
    \`;
    
    // Load AI data
    loadAIComponents();
  }
  
  async function loadAIComponents() {
    // Load emotional patterns
    try {
      const data = await get('/ai/patterns');
      document.getElementById('emotionalPatterns').innerHTML = renderPatterns(data);
    } catch(e) {
      document.getElementById('emotionalPatterns').innerHTML = \`<p class="text-sm text-muted">Unable to load patterns. Write more entries to get insights.</p>\`;
    }
    
    // Load productivity insights
    try {
      const data = await get('/ai/productivity');
      document.getElementById('productivityInsights').innerHTML = renderProductivity(data);
    } catch(e) {
      document.getElementById('productivityInsights').innerHTML = \`<p class="text-sm text-muted">Write more entries to get productivity insights.</p>\`;
    }
    
    // Load reflection questions
    try {
      const data = await post('/ai/reflection-questions', {});
      const qs = data.questions || [];
      document.getElementById('reflectionQuestions').innerHTML = qs.map((q, i) => \`
        <div style="display:flex;gap:12px;padding:12px 0;\${i < qs.length-1 ? 'border-bottom:1px solid var(--border);' : ''}">
          <div style="width:26px;height:26px;border-radius:50%;background:var(--accent-light);color:var(--accent);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">\${i+1}</div>
          <div>
            <p class="text-sm" style="line-height:1.6;">\${q}</p>
            <button class="btn btn-secondary btn-sm" style="margin-top:6px;" onclick="navigateTo('new-entry');setTimeout(()=>{const e=document.getElementById('entryTitle');if(e)e.value=\\\`\${q.replace(/'/g,"\\\\'")}\\\`;},500)">
              <i class="fas fa-pen"></i> Answer this
            </button>
          </div>
        </div>
      \`).join('');
    } catch(e) {
      document.getElementById('reflectionQuestions').innerHTML = \`<p class="text-sm text-muted">Could not load reflection questions.</p>\`;
    }
    
    // Load mood correlations
    try {
      const data = await get('/ai/correlations');
      document.getElementById('moodCorrelations').innerHTML = renderCorrelations(data);
    } catch(e) {
      document.getElementById('moodCorrelations').innerHTML = \`<p class="text-sm text-muted">Write more entries with moods to see correlations.</p>\`;
    }
  }
  
  function renderPatterns(data) {
    const patterns = data.patterns || [];
    if (!patterns.length) return '<p class="text-sm text-muted">No patterns detected yet. Keep journaling!</p>';
    return patterns.map(p => \`
      <div class="insight-panel \${p.type === 'positive' ? 'green' : p.type === 'negative' ? 'orange' : 'purple'}" style="margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <span>\${p.icon || '📊'}</span>
          <span class="font-semibold text-sm">\${p.title}</span>
        </div>
        <p class="text-sm text-secondary">\${p.description}</p>
      </div>
    \`).join('');
  }
  
  function renderProductivity(data) {
    const score = data.score || 0;
    const insights = data.insights || [];
    return \`
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px;">
        <div style="text-align:center;padding:14px 18px;background:var(--bg-input);border-radius:var(--radius);">
          <div style="font-size:32px;font-weight:800;color:var(--success)">\${score}/10</div>
          <div class="text-xs text-muted">Productivity Score</div>
        </div>
        <div style="flex:1">\${insights.slice(0,2).map(i => \`<p class="text-sm text-secondary" style="margin-bottom:6px;">• \${i}</p>\`).join('')}</div>
      </div>
    \`;
  }
  
  function renderCorrelations(data) {
    const corrs = data.correlations || [];
    if (!corrs.length) return '<p class="text-sm text-muted">Log more moods and entries to see correlations.</p>';
    return \`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;">\${corrs.map(c => \`
      <div style="padding:12px;background:var(--bg-input);border-radius:var(--radius-sm);">
        <div style="font-size:24px;margin-bottom:4px;">\${getMoodEmoji(c.mood)}</div>
        <div class="font-semibold text-sm">\${c.mood.charAt(0).toUpperCase()+c.mood.slice(1)}</div>
        <p class="text-xs text-muted" style="margin-top:4px;">\${c.description}</p>
      </div>
    \`).join('')}</div>\`;
  }
  
  async function generateWeeklyReflection() {
    const btn = document.getElementById('reflectionBtn');
    const container = document.getElementById('weeklyReflectionContent');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width:14px;height:14px;"></div> Generating...';
    container.innerHTML = '<div style="padding:24px;text-align:center;"><div class="ai-typing" style="justify-content:center;margin-bottom:12px;"><span></span><span></span><span></span></div><p class="text-sm text-muted">AI is analyzing your week...</p></div>';
    
    try {
      const data = await post('/ai/weekly-reflection', {});
      const r = data.reflection || {};
      container.innerHTML = \`
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin-bottom:16px;">
          <div class="insight-panel green">
            <div class="font-semibold text-sm" style="margin-bottom:8px;"><i class="fas fa-star" style="color:var(--warning);margin-right:4px;"></i>Key Achievements</div>
            \${(r.achievements||['No specific achievements found']).map(a => \`<p class="text-sm" style="margin-bottom:4px;">• \${a}</p>\`).join('')}
          </div>
          <div class="insight-panel orange">
            <div class="font-semibold text-sm" style="margin-bottom:8px;"><i class="fas fa-arrow-up" style="color:var(--warning);margin-right:4px;"></i>Areas for Improvement</div>
            \${(r.improvements||['Keep writing to get better insights']).map(a => \`<p class="text-sm" style="margin-bottom:4px;">• \${a}</p>\`).join('')}
          </div>
        </div>
        \${r.emotionalTrend ? \`
          <div class="insight-panel purple" style="margin-bottom:12px;">
            <div class="font-semibold text-sm" style="margin-bottom:6px;"><i class="fas fa-heart-pulse" style="margin-right:4px;"></i>Emotional Trends</div>
            <p class="text-sm text-secondary">\${r.emotionalTrend}</p>
          </div>
        \` : ''}
        \${r.summary ? \`
          <div class="insight-panel blue">
            <div class="font-semibold text-sm" style="margin-bottom:6px;"><i class="fas fa-brain" style="margin-right:4px;"></i>Weekly Summary</div>
            <p class="text-sm text-secondary" style="line-height:1.7;">\${r.summary}</p>
          </div>
        \` : ''}
      \`;
    } catch(e) {
      container.innerHTML = \`<p class="text-sm text-danger">\${e.message}</p>\`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-brain"></i> Generate Weekly Reflection';
    }
  }
  
  // ============ CALENDAR ============
  async function loadCalendar() {
    const content = document.getElementById('pageContent');
    if (!content) return;
    
    let currentDate = new Date(State.calendarDate);
    
    async function renderCalendarPage() {
      const month = currentDate.getMonth();
      const year = currentDate.getFullYear();
      const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      
      try {
        const data = await get(\`/analytics/calendar?month=\${month+1}&year=\${year}\`);
        const entriesByDate = data.entriesByDate || {};
        const moodByDate = data.moodByDate || {};
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month+1, 0);
        const startPad = firstDay.getDay();
        const totalDays = lastDay.getDate();
        const today = new Date();
        
        let calHtml = '';
        ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d => {
          calHtml += \`<div class="cal-day-header">\${d}</div>\`;
        });
        
        for (let i = 0; i < startPad; i++) {
          const prevDay = new Date(year, month, -startPad+i+1);
          calHtml += \`<div class="cal-day other-month">\${prevDay.getDate()}</div>\`;
        }
        
        for (let d = 1; d <= totalDays; d++) {
          const ds = \`\${year}-\${String(month+1).padStart(2,'0')}-\${String(d).padStart(2,'0')}\`;
          const isToday = today.getFullYear()===year && today.getMonth()===month && today.getDate()===d;
          const count = entriesByDate[ds] || 0;
          const mood = moodByDate[ds];
          const moodColor = mood ? getMoodColor(mood) : 'transparent';
          
          calHtml += \`<div class="cal-day \${isToday?'today':''} \${count>0?'has-entry':''}" onclick="showDayEntries('\${ds}')">
            <span>\${d}</span>
            \${mood ? \`<div class="mood-dot" style="background:\${moodColor}"></div>\` : ''}
          </div>\`;
        }
        
        content.innerHTML = \`
          <div class="fade-in">
            <div style="margin-bottom:24px;">
              <h1 style="font-size:24px;font-weight:800;">Calendar View</h1>
              <p class="text-secondary" style="margin-top:4px;">Your journal history at a glance</p>
            </div>
            
            <div class="card" style="margin-bottom:20px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
                <button class="btn btn-secondary btn-sm btn-icon" onclick="changeMonth(-1)"><i class="fas fa-chevron-left"></i></button>
                <div style="font-size:18px;font-weight:700;">\${monthName}</div>
                <button class="btn btn-secondary btn-sm btn-icon" onclick="changeMonth(1)"><i class="fas fa-chevron-right"></i></button>
              </div>
              <div class="calendar-header">\${calHtml.slice(0, calHtml.indexOf('<div class="cal-day'))}</div>
              <div class="calendar-grid">\${calHtml.slice(calHtml.indexOf('<div class="cal-day'))}</div>
              
              <div style="display:flex;align-items:center;gap:16px;margin-top:16px;font-size:12px;color:var(--text-muted);flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:5px;"><div style="width:10px;height:10px;border-radius:50%;background:var(--accent)"></div>Has entry</div>
                <div style="display:flex;align-items:center;gap:5px;"><div style="width:10px;height:10px;border-radius:var(--radius-sm);background:var(--accent-light);border:1px solid var(--accent)"></div>Today</div>
                <div style="display:flex;align-items:center;gap:5px;"><div style="width:10px;height:10px;border-radius:50%;background:#fde68a"></div>Mood indicator</div>
              </div>
            </div>
          </div>
        \`;
        
        // Split calendar properly
        const gridEl = content.querySelector('.calendar-grid');
        const headerEl = content.querySelector('.calendar-header');
        if (gridEl && headerEl) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = calHtml;
          headerEl.innerHTML = '';
          gridEl.innerHTML = '';
          let dayCount = 0;
          tempDiv.childNodes.forEach(node => {
            if (node.classList?.contains('cal-day-header')) headerEl.appendChild(node.cloneNode(true));
            else gridEl.appendChild(node.cloneNode(true));
          });
        }
      } catch(e) { showError(e.message); }
    }
    
    window.changeMonth = (delta) => {
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1);
      State.calendarDate = currentDate;
      renderCalendarPage();
    };
    
    window.showDayEntries = async (dateStr) => {
      try {
        const data = await get(\`/journal?date=\${dateStr}&limit=20\`);
        const entries = data.entries || [];
        showModal(\`
          <div class="modal-header">
            <div class="modal-title">\${new Date(dateStr+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
            <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
          </div>
          \${entries.length === 0 ? \`
            <div class="empty-state">
              <div class="empty-icon">📝</div>
              <div class="empty-title">No entries on this day</div>
              <button class="btn btn-primary" onclick="closeModal();navigateTo('new-entry')"><i class="fas fa-plus"></i> Write Entry</button>
            </div>
          \` : entries.map(e => renderEntryCard(e, true)).join('')}
          <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Close</button></div>
        \`);
      } catch(e) { toast(e.message, 'error'); }
    };
    
    await renderCalendarPage();
  }
  
  // ============ GOALS & HABITS ============
  async function loadGoals() {
    try {
      const [goalsData, habitsData] = await Promise.all([
        get('/goals'),
        get('/habits')
      ]);
      const goals = goalsData.goals || [];
      const habits = habitsData.habits || [];
      
      const content = document.getElementById('pageContent');
      if (!content) return;
      
      content.innerHTML = \`
        <div class="fade-in">
          <div style="margin-bottom:24px;">
            <h1 style="font-size:24px;font-weight:800;">Goals & Habits</h1>
            <p class="text-secondary" style="margin-top:4px;">Track your progress and build healthy habits</p>
          </div>
          
          <div class="tabs" id="goalsTabs">
            <button class="tab-btn active" onclick="switchTab('goals-tab', this)"><i class="fas fa-bullseye"></i> Goals</button>
            <button class="tab-btn" onclick="switchTab('habits-tab', this)"><i class="fas fa-check-circle"></i> Habits</button>
          </div>
          
          <!-- Goals Tab -->
          <div id="goals-tab" class="tab-panel active">
            <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
              <button class="btn btn-primary btn-sm" onclick="showAddGoalModal()"><i class="fas fa-plus"></i> Add Goal</button>
            </div>
            \${goals.length === 0 ? \`
              <div class="empty-state">
                <div class="empty-icon">🎯</div>
                <div class="empty-title">No goals yet</div>
                <div class="empty-desc">Set meaningful goals to stay motivated</div>
                <button class="btn btn-primary" onclick="showAddGoalModal()"><i class="fas fa-plus"></i> Create First Goal</button>
              </div>
            \` : \`<div class="grid-2" id="goalsList">\${goals.map(g => renderGoalCard(g)).join('')}</div>\`}
          </div>
          
          <!-- Habits Tab -->
          <div id="habits-tab" class="tab-panel">
            <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
              <button class="btn btn-primary btn-sm" onclick="showAddHabitModal()"><i class="fas fa-plus"></i> Add Habit</button>
            </div>
            \${habits.length === 0 ? \`
              <div class="empty-state">
                <div class="empty-icon">✅</div>
                <div class="empty-title">No habits yet</div>
                <div class="empty-desc">Build consistent habits for a better life</div>
                <button class="btn btn-primary" onclick="showAddHabitModal()"><i class="fas fa-plus"></i> Create First Habit</button>
              </div>
            \` : \`<div class="card" id="habitsList">\${renderHabitsTracker(habits)}</div>\`}
          </div>
        </div>
      \`;
    } catch(e) { showError(e.message); }
  }
  
  function renderGoalCard(goal) {
    const pct = Math.min(100, Math.round((goal.progress / (goal.target || 100)) * 100));
    const statusColor = goal.status === 'completed' ? 'success' : goal.status === 'paused' ? 'warning' : 'accent';
    return \`
      <div class="goal-card">
        <div class="goal-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:22px;">\${getCategoryIcon(goal.category)}</span>
            <div>
              <div class="goal-title">\${goal.title}</div>
              <div class="text-xs text-muted">\${goal.category} \${goal.target_date ? '• Due ' + formatDate(goal.target_date) : ''}</div>
            </div>
          </div>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="editGoalPrompt('\${goal.id}',\${JSON.stringify(goal).replace(/"/g,'&quot;')})"><i class="fas fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteGoal('\${goal.id}')"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        \${goal.description ? \`<p class="text-sm text-secondary" style="margin-bottom:10px;">\${goal.description}</p>\` : ''}
        <div class="goal-progress-bar">
          <div class="goal-progress-fill" style="width:\${pct}%"></div>
        </div>
        <div class="goal-meta">
          <span>\${goal.progress} / \${goal.target} \${goal.unit}</span>
          <span class="font-bold text-\${statusColor}">\${pct}%</span>
        </div>
        <div style="margin-top:12px;display:flex;gap:6px;align-items:center;">
          <input type="range" min="0" max="\${goal.target}" value="\${goal.progress}" 
            style="flex:1;accent-color:var(--accent);"
            onchange="updateGoalProgress('\${goal.id}', this.value)">
        </div>
      </div>
    \`;
  }
  
  function renderHabitsTracker(habits) {
    const today = new Date().toISOString().split('T')[0];
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate()-i);
      last7.push(d.toISOString().split('T')[0]);
    }
    const dayLabels = last7.map(d => new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}));
    
    return habits.map(h => {
      const completions = JSON.parse(h.completions || '[]');
      return \`
        <div class="habit-row">
          <div class="habit-icon" style="background:\${h.color || '#6366f1'}22">
            <span style="color:\${h.color || '#6366f1'}">\${h.icon || '✓'}</span>
          </div>
          <div class="habit-info">
            <div class="habit-name">\${h.name}</div>
            <div class="habit-streak">\${h.streak || 0} day streak 🔥</div>
          </div>
          <div class="habit-days">
            \${last7.map((d, i) => {
              const done = completions.includes(d);
              const isToday = d === today;
              return \`<div class="habit-day-dot \${done?'completed':''} \${isToday?'today-dot':''}" 
                title="\${dayLabels[i]}"
                onclick="toggleHabitDay('\${h.id}','\${d}',this)">\${isToday ? (done ? '✓' : '') : (done ? '✓' : dayLabels[i][0])}</div>\`;
            }).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteHabit('\${h.id}')"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      \`;
    }).join('');
  }
  
  async function toggleHabitDay(habitId, date, el) {
    const done = el.classList.contains('completed');
    try {
      if (done) {
        await del(\`/habits/\${habitId}/complete/\${date}\`);
        el.classList.remove('completed');
        el.textContent = new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'})[0];
      } else {
        await post(\`/habits/\${habitId}/complete\`, { date });
        el.classList.add('completed');
        el.textContent = '✓';
      }
    } catch(e) { toast(e.message, 'error'); }
  }
  
  function showAddGoalModal() {
    showModal(\`
      <div class="modal-header">
        <div class="modal-title">Create New Goal</div>
        <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
      </div>
      <div class="form-group">
        <label class="form-label">Goal Title</label>
        <input type="text" class="form-input" id="goalTitle" placeholder="e.g., Read 12 books this year">
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-input" id="goalDesc" rows="2" placeholder="What do you want to achieve?"></textarea>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Category</label>
          <select class="form-input" id="goalCategory">
            \${['Personal','Study','Work','Fitness','Travel','Goals'].map(c => \`<option>\${c}</option>\`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Target Date</label>
          <input type="date" class="form-input" id="goalDate">
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Target</label>
          <input type="number" class="form-input" id="goalTarget" value="100" min="1">
        </div>
        <div class="form-group">
          <label class="form-label">Unit</label>
          <input type="text" class="form-input" id="goalUnit" value="%" placeholder="%">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="submitAddGoal()"><i class="fas fa-bullseye"></i> Create Goal</button>
      </div>
    \`);
  }
  
  async function submitAddGoal() {
    const title = document.getElementById('goalTitle')?.value?.trim();
    if (!title) { toast('Please enter a goal title', 'warning'); return; }
    try {
      await post('/goals', {
        title,
        description: document.getElementById('goalDesc')?.value || '',
        category: document.getElementById('goalCategory')?.value || 'Personal',
        target_date: document.getElementById('goalDate')?.value || null,
        target: parseInt(document.getElementById('goalTarget')?.value || '100'),
        unit: document.getElementById('goalUnit')?.value || '%'
      });
      closeModal();
      toast('Goal created!', 'success');
      loadGoals();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function updateGoalProgress(id, value) {
    try {
      await patch('/goals/' + id + '/progress', { progress: parseInt(value) });
      toast('Progress updated!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function deleteGoal(id) {
    if (!confirm('Delete this goal?')) return;
    try {
      await del('/goals/' + id);
      toast('Goal deleted', 'success');
      loadGoals();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  function showAddHabitModal() {
    const colors = ['#6366f1','#8b5cf6','#ec4899','#ef4444','#f59e0b','#10b981','#06b6d4','#3b82f6'];
    let selectedColor = colors[0];
    showModal(\`
      <div class="modal-header">
        <div class="modal-title">Create New Habit</div>
        <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
      </div>
      <div class="form-group">
        <label class="form-label">Habit Name</label>
        <input type="text" class="form-input" id="habitName" placeholder="e.g., Morning meditation">
      </div>
      <div class="form-group">
        <label class="form-label">Icon (Emoji)</label>
        <input type="text" class="form-input" id="habitIcon" placeholder="🧘" maxlength="2" value="✓">
      </div>
      <div class="form-group">
        <label class="form-label">Color</label>
        <div class="color-swatches" id="colorSwatches">
          \${colors.map(c => \`<div class="color-swatch \${c===selectedColor?'selected':''}" style="background:\${c}" onclick="selectHabitColor('\${c}')"></div>\`).join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="submitAddHabit()"><i class="fas fa-check-circle"></i> Create Habit</button>
      </div>
    \`);
    window._habitColor = selectedColor;
  }
  
  function selectHabitColor(color) {
    window._habitColor = color;
    document.querySelectorAll('.color-swatch').forEach(el => {
      el.classList.toggle('selected', el.style.background === color);
    });
  }
  
  async function submitAddHabit() {
    const name = document.getElementById('habitName')?.value?.trim();
    if (!name) { toast('Please enter a habit name', 'warning'); return; }
    try {
      await post('/habits', {
        name,
        icon: document.getElementById('habitIcon')?.value || '✓',
        color: window._habitColor || '#6366f1'
      });
      closeModal();
      toast('Habit created!', 'success');
      loadGoals();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function deleteHabit(id) {
    if (!confirm('Delete this habit?')) return;
    try {
      await del('/habits/' + id);
      toast('Habit deleted', 'success');
      loadGoals();
    } catch(e) { toast(e.message, 'error'); }
  }
  
  // ============ SEARCH ============
  async function loadSearch() {
    const content = document.getElementById('pageContent');
    if (!content) return;
    
    content.innerHTML = \`
      <div class="fade-in">
        <div style="margin-bottom:24px;">
          <h1 style="font-size:24px;font-weight:800;">Search</h1>
          <p class="text-secondary" style="margin-top:4px;">Find anything in your journal</p>
        </div>
        
        <div class="card" style="margin-bottom:20px;">
          <div style="position:relative;margin-bottom:12px;">
            <i class="fas fa-search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--text-muted);"></i>
            <input type="text" class="form-input" id="searchInput" placeholder="Search entries, moods, tags..." 
              style="padding-left:42px;font-size:16px;padding-top:12px;padding-bottom:12px;"
              value="\${State.searchQuery}" oninput="performSearch(this.value)">
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;" id="searchFilters">
            <select class="form-input" style="width:auto;padding:6px 10px;font-size:12px;" id="searchMoodFilter" onchange="performSearch(document.getElementById('searchInput').value)">
              <option value="">Any mood</option>
              \${['happy','excited','calm','productive','neutral','tired','sad','angry','stressed'].map(m => \`<option value="\${m}">\${getMoodEmoji(m)} \${m.charAt(0).toUpperCase()+m.slice(1)}</option>\`).join('')}
            </select>
            <select class="form-input" style="width:auto;padding:6px 10px;font-size:12px;" id="searchCatFilter" onchange="performSearch(document.getElementById('searchInput').value)">
              <option value="">Any category</option>
              \${['Personal','Study','Work','Fitness','Travel','Goals'].map(c => \`<option>\${c}</option>\`).join('')}
            </select>
            <input type="date" class="form-input" style="width:auto;padding:6px 10px;font-size:12px;" id="searchDateFrom" onchange="performSearch(document.getElementById('searchInput').value)">
            <input type="date" class="form-input" style="width:auto;padding:6px 10px;font-size:12px;" id="searchDateTo" onchange="performSearch(document.getElementById('searchInput').value)">
          </div>
        </div>
        
        <div id="searchResults">
          <div class="empty-state">
            <div class="empty-icon">🔍</div>
            <div class="empty-title">Search your journal</div>
            <div class="empty-desc">Type to search across all your entries</div>
          </div>
        </div>
      </div>
    \`;
    
    if (State.searchQuery) performSearch(State.searchQuery);
  }
  
  let searchDebounceTimer = null;
  async function performSearch(query) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(async () => {
      const mood = document.getElementById('searchMoodFilter')?.value || '';
      const category = document.getElementById('searchCatFilter')?.value || '';
      const dateFrom = document.getElementById('searchDateFrom')?.value || '';
      const dateTo = document.getElementById('searchDateTo')?.value || '';
      
      const resultsEl = document.getElementById('searchResults');
      if (!query.trim() && !mood && !category) {
        resultsEl.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">Search your journal</div><div class="empty-desc">Type to search across all your entries</div></div>';
        return;
      }
      
      resultsEl.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
      
      try {
        let url = \`/journal/search?q=\${encodeURIComponent(query)}\`;
        if (mood) url += \`&mood=\${mood}\`;
        if (category) url += \`&category=\${category}\`;
        if (dateFrom) url += \`&dateFrom=\${dateFrom}\`;
        if (dateTo) url += \`&dateTo=\${dateTo}\`;
        
        const data = await get(url);
        const results = data.entries || [];
        
        resultsEl.innerHTML = results.length === 0 ? \`
          <div class="empty-state">
            <div class="empty-icon">😕</div>
            <div class="empty-title">No results found</div>
            <div class="empty-desc">Try different keywords or adjust filters</div>
          </div>
        \` : \`
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">\${results.length} result\${results.length!==1?'s':''}</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            \${results.map(e => renderSearchResult(e, query)).join('')}
          </div>
        \`;
      } catch(e) {
        resultsEl.innerHTML = \`<p class="text-danger">\${e.message}</p>\`;
      }
    }, 300);
  }
  
  function renderSearchResult(entry, query) {
    const tags = JSON.parse(entry.tags || '[]');
    const plainText = entry.content.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, ' ');
    const highlight = (text) => {
      if (!query) return text;
      try {
        const safe = query.split('').map(ch => ch.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')).join('');
        const regex = new RegExp('(' + safe + ')', 'gi');
        return text.replace(regex, '<mark style="background:rgba(99,102,241,0.2);border-radius:2px;padding:0 2px;">$1</mark>');
      } catch(e) { return text; }
    };
    return \`
      <div class="search-result-item" onclick="openEntry('\${entry.id}')">
        <div style="flex:1">
          <div style="font-weight:700;margin-bottom:4px;">\${highlight(entry.title)}</div>
          <div class="text-xs text-muted" style="margin-bottom:6px;">\${new Date(entry.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})} • \${entry.word_count || 0} words</div>
          <p class="text-sm text-secondary" style="line-height:1.5;">\${highlight(plainText.slice(0,180))}...</p>
          <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
            \${entry.mood ? \`<span class="mood-badge mood-\${entry.mood}">\${getMoodEmoji(entry.mood)} \${entry.mood}</span>\` : ''}
            \${tags.slice(0,3).map(t => \`<span class="tag">#\${t}</span>\`).join('')}
          </div>
        </div>
        <i class="fas fa-chevron-right text-muted"></i>
      </div>
    \`;
  }
  
  // ============ PROFILE ============
  async function loadProfile() {
    const content = document.getElementById('pageContent');
    if (!content) return;
    const user = State.user || {};
    
    content.innerHTML = \`
      <div class="fade-in">
        <div style="margin-bottom:24px;">
          <h1 style="font-size:24px;font-weight:800;">Profile & Settings</h1>
          <p class="text-secondary" style="margin-top:4px;">Manage your account and preferences</p>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;" class="profile-grid">
          <!-- Profile Info -->
          <div style="grid-column:1/-1;">
            <div class="card" style="margin-bottom:20px;">
              <div class="profile-header">
                <div class="profile-avatar-large">\${user.avatar ? \`<img src="\${user.avatar}" alt="">\` : (user.name?.[0]||'U').toUpperCase()}</div>
                <div>
                  <h2 style="font-size:22px;font-weight:800;">\${user.name||'User'}</h2>
                  <p class="text-secondary">\${user.email||''}</p>
                  <p class="text-muted text-sm" style="margin-top:4px;">Member since \${new Date(user.created_at||Date.now()).toLocaleDateString('en-US',{month:'long',year:'numeric'})}</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Edit Profile -->
          <div class="card">
            <div class="card-title" style="margin-bottom:16px;"><i class="fas fa-user-edit" style="color:var(--accent);margin-right:8px;"></i>Edit Profile</div>
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input type="text" class="form-input" id="profileName" value="\${user.name||''}">
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" class="form-input" id="profileEmail" value="\${user.email||''}">
            </div>
            <div class="form-group">
              <label class="form-label">Bio</label>
              <textarea class="form-input" id="profileBio" rows="3" placeholder="Tell us about yourself...">\${user.bio||''}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Timezone</label>
              <select class="form-input" id="profileTimezone">
                \${['UTC','America/New_York','America/Los_Angeles','Europe/London','Asia/Tokyo','Asia/Shanghai'].map(tz => \`<option value="\${tz}" \${user.timezone===tz?'selected':''}>\${tz}</option>\`).join('')}
              </select>
            </div>
            <button class="btn btn-primary w-full" onclick="saveProfile()"><i class="fas fa-save"></i> Save Profile</button>
          </div>
          
          <!-- Settings -->
          <div class="card">
            <div class="card-title" style="margin-bottom:16px;"><i class="fas fa-cog" style="color:var(--accent);margin-right:8px;"></i>Settings</div>
            
            <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border);">
              <div>
                <div class="font-semibold text-sm">Dark Mode</div>
                <div class="text-xs text-muted">Toggle dark/light theme</div>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" \${State.theme==='dark'?'checked':''} onchange="toggleTheme()">
                <span class="toggle-slider"></span>
              </label>
            </div>
            
            <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border);">
              <div>
                <div class="font-semibold text-sm">Daily Reminders</div>
                <div class="text-xs text-muted">Remind me to journal daily</div>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" \${user.reminder_enabled?'checked':''} onchange="toggleReminder(this.checked)">
                <span class="toggle-slider"></span>
              </label>
            </div>
            
            \${user.reminder_enabled ? \`
            <div class="form-group" style="margin-top:12px;">
              <label class="form-label">Reminder Time</label>
              <input type="time" class="form-input" id="reminderTime" value="\${user.reminder_time||'20:00'}">
            </div>
            \` : ''}
            
            <div style="margin-top:16px;">
              <div class="form-group">
                <label class="form-label">Change Password</label>
                <input type="password" class="form-input" id="newPassword" placeholder="New password">
              </div>
              <button class="btn btn-secondary w-full" onclick="changePassword()"><i class="fas fa-lock"></i> Update Password</button>
            </div>
          </div>
        </div>
        
        <style>
          .profile-grid { }
          @media(max-width:768px){ .profile-grid { grid-template-columns:1fr !important; } }
          .toggle-switch { position:relative;display:inline-block;width:46px;height:26px; }
          .toggle-switch input { opacity:0;width:0;height:0; }
          .toggle-slider { position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:var(--border);border-radius:999px;transition:.3s; }
          .toggle-slider:before { position:absolute;content:"";height:18px;width:18px;left:4px;bottom:4px;background:white;border-radius:50%;transition:.3s; }
          input:checked + .toggle-slider { background:var(--accent); }
          input:checked + .toggle-slider:before { transform:translateX(20px); }
        </style>
        
        <!-- Danger Zone -->
        <div class="card" style="margin-top:20px;border-color:var(--danger);">
          <div class="card-title" style="color:var(--danger);margin-bottom:12px;"><i class="fas fa-exclamation-triangle"></i> Danger Zone</div>
          <p class="text-sm text-secondary" style="margin-bottom:12px;">These actions are permanent and cannot be undone.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-danger btn-sm" onclick="exportData()"><i class="fas fa-download"></i> Export My Data</button>
            <button class="btn btn-danger btn-sm" onclick="confirmDeleteAccount()"><i class="fas fa-user-times"></i> Delete Account</button>
          </div>
        </div>
      </div>
    \`;
  }
  
  async function saveProfile() {
    try {
      const data = await put('/auth/profile', {
        name: document.getElementById('profileName')?.value,
        email: document.getElementById('profileEmail')?.value,
        bio: document.getElementById('profileBio')?.value,
        timezone: document.getElementById('profileTimezone')?.value
      });
      State.user = data.user;
      toast('Profile updated!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function changePassword() {
    const pw = document.getElementById('newPassword')?.value;
    if (!pw || pw.length < 8) { toast('Password must be at least 8 characters', 'warning'); return; }
    try {
      await put('/auth/password', { password: pw });
      toast('Password changed!', 'success');
      document.getElementById('newPassword').value = '';
    } catch(e) { toast(e.message, 'error'); }
  }
  
  async function toggleReminder(enabled) {
    try {
      await put('/auth/profile', { reminder_enabled: enabled ? 1 : 0 });
      State.user.reminder_enabled = enabled ? 1 : 0;
    } catch(e) {}
  }
  
  async function exportData() {
    try {
      const data = await get('/journal?limit=9999');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'mindscribe-export.json'; a.click();
      toast('Data exported!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  }
  
  function confirmDeleteAccount() {
    if (confirm('Are you absolutely sure you want to delete your account? This will permanently delete all your data.')) {
      toast('Account deletion requested. Contact support to confirm.', 'warning');
    }
  }
  
  // ============ MODAL SYSTEM ============
  function showModal(html) {
    let overlay = document.getElementById('globalModal');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'globalModal';
      overlay.className = 'modal-overlay';
      overlay.innerHTML = '<div class="modal" id="modalContent"></div>';
      overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
      document.body.appendChild(overlay);
    }
    document.getElementById('modalContent').innerHTML = html;
    overlay.classList.add('visible');
  }
  
  function closeModal() {
    const overlay = document.getElementById('globalModal');
    if (overlay) overlay.classList.remove('visible');
  }
  
  // ============ NOTIFICATIONS ============
  function showNotifications() {
    showModal(\`
      <div class="modal-header">
        <div class="modal-title">Notifications</div>
        <button class="modal-close" onclick="closeModal()"><i class="fas fa-times"></i></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        \${[
          { icon: 'fa-fire', color: 'var(--warning)', title: 'Keep your streak!', text: "Don't forget to journal today", time: '2h ago' },
          { icon: 'fa-brain', color: '#8b5cf6', title: 'AI Insight Ready', text: 'Your weekly reflection is available', time: '1d ago' },
          { icon: 'fa-bullseye', color: 'var(--success)', title: 'Goal Progress', text: 'You are 70% towards your fitness goal', time: '2d ago' }
        ].map(n => \`
          <div style="display:flex;gap:12px;padding:12px;background:var(--bg-input);border-radius:var(--radius-sm);">
            <div style="width:36px;height:36px;border-radius:50%;background:\${n.color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <i class="fas \${n.icon}" style="color:\${n.color}"></i>
            </div>
            <div>
              <div class="font-semibold text-sm">\${n.title}</div>
              <div class="text-xs text-secondary">\${n.text}</div>
              <div class="text-xs text-muted" style="margin-top:3px;">\${n.time}</div>
            </div>
          </div>
        \`).join('')}
      </div>
      <div class="modal-footer"><button class="btn btn-secondary" onclick="closeModal()">Close</button></div>
    \`);
  }
  
  // ============ TAB SWITCHER ============
  function switchTab(tabId, btn) {
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(tabId)?.classList.add('active');
    btn.classList.add('active');
  }
  
  // ============ HELPERS ============
  function getMoodEmoji(mood) {
    const map = { happy:'😊', excited:'🤩', calm:'😌', productive:'💪', neutral:'😐', tired:'😴', sad:'😢', angry:'😤', stressed:'😰' };
    return map[mood] || '😐';
  }
  
  function getMoodColor(mood) {
    const map = { happy:'#fde68a', excited:'#fbcfe8', calm:'#bae6fd', productive:'#bbf7d0', neutral:'#cbd5e1', tired:'#ddd6fe', sad:'#bfdbfe', angry:'#fca5a5', stressed:'#fdba74' };
    return map[mood] || '#6366f1';
  }
  
  function getMoodColors() { return { happy:'#fde68a', excited:'#fbcfe8', calm:'#bae6fd', productive:'#bbf7d0', neutral:'#cbd5e1', tired:'#ddd6fe', sad:'#bfdbfe', angry:'#fca5a5', stressed:'#fdba74' }; }
  
  function getCategoryIcon(cat) {
    const map = { Personal:'👤', Study:'📚', Work:'💼', Fitness:'🏋️', Travel:'✈️', Goals:'🎯' };
    return map[cat] || '📝';
  }
  
  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }
  
  function formatDate(d) {
    if (!d) return '';
    return new Date(d+'T12:00:00').toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
  }
  
  function showError(msg) {
    const content = document.getElementById('pageContent');
    if (content) content.innerHTML = \`
      <div class="empty-state">
        <div class="empty-icon">❌</div>
        <div class="empty-title">Something went wrong</div>
        <div class="empty-desc">\${msg}</div>
        <button class="btn btn-primary" onclick="navigateTo('dashboard')">Go to Dashboard</button>
      </div>
    \`;
  }
  
  // ============ INIT ============
  initApp();
  </script>
</body>
</html>`;
}

export default app
