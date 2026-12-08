/**
 * Application Query Keys Registry (SSOT)
 *
 * Central registry for all react-query cache keys.
 * Using strongly-typed functions prevents silent cache invalidation bugs due to typos.
 */

// ── GOAL SPINE KEYS ──
export const goalSpineKeys = {
  all: ['goalSpine'] as const,
  week: (userId: string, weekStart: string) => [...goalSpineKeys.all, userId, 'week', weekStart] as const,
  sprint: (userId: string) => [...goalSpineKeys.all, userId, 'sprint'] as const,
  longTerm: (userId: string) => [...goalSpineKeys.all, userId, 'longTerm'] as const,
  sprintReview: (userId: string, personalYear: number, sprintNumber: number) => [...goalSpineKeys.all, userId, 'sprintReview', personalYear, sprintNumber] as const,
  monthReview: (userId: string, monthStart: string) => [...goalSpineKeys.all, userId, 'monthReview', monthStart] as const,
  latestKpiValues: (userId: string, sortedIds: string[]) => [...goalSpineKeys.all, userId, 'latestKpiValues', sortedIds] as const,
  review: (userId: string, weekStart: string) => [...goalSpineKeys.all, userId, 'review', weekStart] as const,
  weekFacts: (userId: string, weekStart: string) => [...goalSpineKeys.all, userId, 'weekFacts', weekStart] as const,
  reviewLatestCompletedDate: (userId: string) => [...goalSpineKeys.all, userId, 'reviewLatestCompletedDate'] as const,
  full: (userId: string, weekStart: string, currentToday: string) => [...goalSpineKeys.all, userId, 'full', weekStart, currentToday] as const,
  projectKpis: (userId: string, weekStart: string, sortedIds: string[]) => [...goalSpineKeys.all, userId, 'projectKpis', weekStart, sortedIds] as const,
  projectKpisFor: (userId: string, projectId: string) => [...goalSpineKeys.all, userId, 'projectKpisFor', projectId] as const,
  forUser: (userId: string) => [...goalSpineKeys.all, userId] as const,
};

// ── REVIEW CYCLE KEYS (zaległe przeglądy: tydzień, miesiąc, sprint) ──
export const reviewCycleKeys = {
  all: ['reviewCycle'] as const,
  due: (userId: string, today: string) => [...reviewCycleKeys.all, userId, 'due', today] as const,
  context: (userId: string, dueKey: string) => [...reviewCycleKeys.all, userId, 'context', dueKey] as const,
  monthOverview: (userId: string, periodStart: string) => [...reviewCycleKeys.all, userId, 'monthOverview', periodStart] as const,
};

// ── BIOMETRICS KEYS ──
export const biometricsKeys = {
  all: ['biometrics'] as const,
  dailyStrainOura: (userId: string) => [...biometricsKeys.all, 'dailyStrainOura', userId] as const,
  ouraNight: (userId: string, date: string, bedtimeStart?: string | null, bedtimeEnd?: string | null) => [...biometricsKeys.all, 'ouraNight', userId, date, bedtimeStart ?? null, bedtimeEnd ?? null] as const,
  ouraContext: (userId: string, date: string, bedtimeStart?: string | null) => [...biometricsKeys.all, 'ouraContext', userId, date, bedtimeStart ?? null] as const,
  ouraHistory30: (userId: string) => [...biometricsKeys.all, 'ouraHistory30', userId] as const,
  ouraRecent: (userId: string, days: number) => [...biometricsKeys.all, 'ouraRecent', userId, days] as const,
  weeklyPulse: (userId: string, since: string) => [...biometricsKeys.all, 'weeklyPulse', userId, since] as const,
  sleepDrivers: (userId: string) => [...biometricsKeys.all, 'sleepDrivers', userId] as const,
  runningLoad: (userId: string | undefined, today: string) => [...biometricsKeys.all, 'runningLoad', 'hr-v2', userId, today] as const,
  ouraBaselines: (userId: string, asOf: string | null) => [...biometricsKeys.all, 'ouraBaselines', userId, asOf] as const,
  sleepRegularity: (userId: string, today: string) => [...biometricsKeys.all, 'sleepRegularity', userId, today] as const,
};


// ── CALENDAR KEYS ──
export const calendarKeys = {
  all: ['calendar'] as const,
  events: (userId: string, rangeStart: string, rangeEnd: string) =>
    [...calendarKeys.all, 'events', userId, rangeStart, rangeEnd] as const,
  /** Agenda dnia (Dziś, Zadania): w rodzinie kalendarza, więc każda mutacja wydarzeń ją odświeża. */
  agenda: (userId: string | undefined, day: string) => [...calendarKeys.all, 'agenda', userId, day] as const,
};

// ── MEDICAL KEYS ──
export const medicalKeys = {
  /** Sugestie profilaktyczne (ukryj/odłóż): jeden klucz dla Kartoteki, ponownych badań i Laboratorium. */
  preventionActions: (userId: string | undefined) => ['medical-prevention-actions', userId] as const,
};

// ── DASHBOARD KEYS ──
export const dashboardKeys = {
  all: ['dashboard'] as const,
  main: (userId: string) => [...dashboardKeys.all, 'main', userId] as const,
  layout: (userId: string) => [...dashboardKeys.all, 'layout', userId] as const,
};

export const healthspanKeys = {
  all: ['healthspan'] as const,
  profile: (userId: string, date: string) => [...healthspanKeys.all, userId, date] as const,
};

// ── NUDGE KEYS ──
export const nudgeKeys = {
  all: ['nudge'] as const,
  counts: (userId: string) => [...nudgeKeys.all, 'counts', userId] as const,
};

// ── CLOSER KEYS ──
export const closerKeys = {
  all: ['closer'] as const,
  week: (userId: string, weekStart: string) => [...closerKeys.all, 'week', userId, weekStart] as const,
  day: (userId: string, date: string) => [...closerKeys.all, 'day', userId, date] as const,
  library: (userId: string) => [...closerKeys.all, 'library', userId] as const,
  call: (userId: string, id: string) => [...closerKeys.all, 'call', userId, id] as const,
};

// ── LEARNING KEYS ──
export const learningKeys = {
  all: ['learning'] as const,
  month: (userId: string, monthStart: string, today: string) => [...learningKeys.all, 'month', userId, monthStart, today] as const,
  pocket: (userId: string) => [...learningKeys.all, 'pocket', userId] as const,
  skills: (userId: string) => [...learningKeys.all, 'skills', userId] as const,
  history: (userId: string) => [...learningKeys.all, 'history', userId] as const,
  library: (userId: string) => [...learningKeys.all, 'library', userId] as const,
};

// ── TODO KEYS ──
export const todoKeys = {
  all: ['todo'] as const,
  dailyWins: (userId: string, date: string) => [...todoKeys.all, 'dailyWins', userId, date] as const,
  sections: (userId: string) => [...todoKeys.all, 'sections', userId] as const,
  items: (userId: string) => [...todoKeys.all, 'items', userId] as const,
  stale: (userId: string) => [...todoKeys.all, 'stale', userId] as const,
  projects: (userId: string) => [...todoKeys.all, 'projects', userId] as const,
  dreams: (userId: string) => [...todoKeys.all, 'dreams', userId] as const,
  smartLists: (userId: string) => [...todoKeys.all, 'smartLists', userId] as const,
  /** Kopie `todo_items` w kalendarzu: w rodzinie `todo`, więc każda zmiana zadania je odświeża. */
  calendar: (userId: string | undefined) => [...todoKeys.all, 'calendar', userId] as const,
  calendarInbox: (userId: string | undefined) => [...todoKeys.calendar(userId), 'inbox'] as const,
  calendarScheduled: (userId: string | undefined, rangeStart: string, rangeEnd: string) =>
    [...todoKeys.calendar(userId), 'scheduled', rangeStart, rangeEnd] as const,
};

// ── DESKTOP KEYS ──
export const desktopKeys = {
  all: ['desktop'] as const,
  dashboard: (userId: string) => [...desktopKeys.all, 'dashboard', userId] as const,
};

// ── NOTES KEYS ──
export const wikiSourcesKeys = {
  all: ['wiki-sources'] as const,
  page: (userId: string, pageId: string) => [...wikiSourcesKeys.all, userId, pageId] as const,
};

export const notesKeys = {
  all: ['notes'] as const,
  list: (userId: string) => [...notesKeys.all, 'list', userId] as const,
  trash: (userId: string) => [...notesKeys.all, 'trash', userId] as const,
  attachments: (noteId: string) => [...notesKeys.all, 'attachments', noteId] as const,
  folders: (userId: string) => [...notesKeys.all, 'folders', userId] as const,
};

// ── STATS OVERVIEW KEYS ──
export const statsOverviewKeys = {
  all: ['statsOverview'] as const,
  forUser: (userId: string) => [...statsOverviewKeys.all, userId] as const,
};

// ── LINKS KEYS ──
export const linksKeys = {
  all: ['links-inbox'] as const,
  list: (userId: string) => [...linksKeys.all, userId] as const,
};

// ── ACTION CENTER KEYS ──
export const actionCenterKeys = {
  all: ['action-center'] as const,
  count: (userId: string) => [...actionCenterKeys.all, 'count', userId] as const,
  clarifications: (userId: string) => [...actionCenterKeys.all, 'clarifications', userId] as const,
  proposals: (userId: string) => [...actionCenterKeys.all, 'proposals', userId] as const,
};

// ── FOOD ENTRY LISTS KEYS ──
export const foodEntryListsKeys = {
  all: ['food-entry-lists'] as const,
  favorites: (userId: string) => [...foodEntryListsKeys.all, 'favorites', userId] as const,
  recent: (userId: string) => [...foodEntryListsKeys.all, 'recent', userId] as const,
  todayTotals: (userId: string) => [...foodEntryListsKeys.all, 'today', userId] as const,
  targets: (userId: string) => [...foodEntryListsKeys.all, 'targets', userId] as const,
};

// ── MEAL PLAN KEYS ──
export const mealPlanKeys = {
  preferences:(userId:string)=>['health-meal-preferences',userId] as const,
  all: ['meal-plan'] as const,
  date: (userId: string, date: string) => [...mealPlanKeys.all, userId, date] as const,
  products: (userId: string) => [...mealPlanKeys.all, 'products', userId] as const,
};

// ── USER SETTINGS KEYS ──
export const userSettingsKeys = {
  all: ['user-settings'] as const,
  detail: (userId: string) => [...userSettingsKeys.all, userId] as const,
  sessions: (userId: string) => [...userSettingsKeys.detail(userId), 'sessions'] as const,
  mcpTokens: (userId: string) => [...userSettingsKeys.detail(userId), 'mcpTokens'] as const,
  mcpProposals: (userId: string) => [...userSettingsKeys.detail(userId), 'mcpProposals'] as const,
  mcpGrants: (userId: string) => [...userSettingsKeys.detail(userId), 'mcpGrants'] as const,
};

// ── SHUTDOWN KEYS ──
export const shutdownKeys = {
  all: ['shutdown'] as const,
  data: (userId: string, date: string) => [...shutdownKeys.all, 'data', userId, date] as const,
};

// ── FINANCE KEYS ──
export const lifeObligationKeys = {
  all: ['life-obligations'] as const,
  list: (userId: string) => [...lifeObligationKeys.all, 'list', userId] as const,
};

export const financeKeys = {
  all: ['finance'] as const,
  bundle: (userId: string) => [...financeKeys.all, 'bundle', userId] as const,
  holdings: (userId: string) => [...financeKeys.all, 'holdings', userId] as const,
  bank: (userId: string) => [...financeKeys.all, 'bank', userId] as const,
  categoryBudgets: (userId: string) => [...financeKeys.all, 'category-budgets', userId] as const,
  quotes: (tickers: string[]) => [...financeKeys.all, 'quotes', ...tickers] as const,
  holdingEvents: (userId: string) => [...financeKeys.all, 'holding-events', userId] as const,
  priceHistory: (tickers: string[]) => [...financeKeys.all, 'price-history', ...tickers] as const,
};

// ── SLAJD (deklaracja „dokąd zmierzam") ──
export const realitySlideKeys = {
  active: (userId: string) => ['realitySlide', userId, 'active'] as const,
};
