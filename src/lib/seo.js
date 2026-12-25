export const HOME = {
  path: '/',
  title: 'KlarFlow — Local-First Daily Focus & Time-Blocking',
  description: 'Plan your Top 3, block your day and focus. No account, no uploads: your tasks stay in your browser. Works offline.',
}

export const PAGES = [
  { path: '/things-3-alternative-windows', title: 'Things 3 Alternative for Windows & Web — Local-First & One-Time',
    description: 'A calm Things-style daily planner that runs in any browser on Windows, Mac, Linux and mobile. No account needed.',
    faq: [
      ['Is KlarFlow a copy of Things 3?', 'No. Things is made by Cultured Code for Apple devices. KlarFlow is an independent app, not affiliated with them, for people who want a similarly calm planner in the browser.'],
      ['Does it run on Windows?', 'Yes. Open it in Edge, Chrome or Firefox. In Edge and Chrome you can also install it as an app from the address bar.'],
      ['What does it cost?', 'The app you see here is free to use. A Pro version is planned at €24 one-time, with no subscription. It cannot be bought yet.'],
      ['Can I import from Things?', 'There is no direct Things importer. You can add tasks by hand, and import or export KlarFlow backups as JSON.'],
    ] },
  { path: '/offline-daily-planner', title: 'Offline Daily Planner — No Login, 100% In Browser',
    description: 'Plan your day without a login or a connection. Tasks and notes are stored only in your browser.',
    faq: [
      ['Does it really work offline?', 'Yes. After your first visit the app is cached on your device, so it opens and works without a connection.'],
      ['Where are my tasks saved?', 'In your browser’s local storage on this device. They are not uploaded to a server.'],
      ['Can I lose my data?', 'Yes, if you clear browser data or lose the device. Export a JSON backup regularly from the Review tab.'],
      ['Do devices sync?', 'Not yet. Move data with JSON export and import. Encrypted sync is a planned Pro feature.'],
    ] },
  { path: '/time-blocking-app', title: 'Minimalist 24h Time-Blocking Web App',
    description: 'Block your tasks on a clean 07:00–21:00 timeline in 24-hour format, then start a focus timer.',
    faq: [
      ['What is time-blocking?', 'You give each task a fixed slot in your day, so you decide in advance when the work happens.'],
      ['How do I block a task?', 'Open Timeline, pick a start hour next to a task and press Block.'],
      ['Which hours are covered?', 'Start times run from 07:00 to 21:00, shown in 24-hour format.'],
      ['Does it sync with my calendar?', 'No. KlarFlow does not connect to external calendars.'],
    ] },
  { path: '/adhd-friendly-planner', title: 'Calm Top-3 Daily Planner — Zero Overwhelm',
    description: 'A quiet planner built around three priorities, a daily load meter and a simple focus timer.',
    faq: [
      ['Why only three priorities?', 'A short list makes it easier to decide what to start. Other tasks can wait under Today or Inbox.'],
      ['Is this a medical tool?', 'No. KlarFlow is a planner, not a treatment or diagnostic tool. Some people with ADHD like short lists and timers; needs differ.'],
      ['What if I plan too much?', 'The load meter turns amber when planned time exceeds your daily capacity, so you can move something out.'],
      ['Are there streaks or notifications?', 'No streaks and no push notifications. A soft chime plays when a timer ends while the app is open.'],
    ] },
  { path: '/gdpr-safe-productivity-app', title: 'GDPR-Safe Local-First Productivity Workspace',
    description: 'A privacy-friendly productivity workspace: no account, no analytics, no tracking cookies, no task uploads.',
    faq: [
      ['What data leaves my device?', 'None of your tasks, notes or focus history. Your browser does request the app files from the web host, which may log your IP address.'],
      ['Are there cookies or analytics?', 'The app sets no cookies and loads no analytics, ads or third-party fonts.'],
      ['Does this make my company GDPR compliant?', 'No app can do that alone. Local storage reduces data sharing, but your own policies and device security still matter.'],
      ['How do I delete everything?', 'Open Review and choose Clear All Data.'],
    ] },
]
