/**
 * Tymczasowe wyłączenie ekranów podsumowań na czas oglądania nowego wyglądu.
 * Działa tylko w trybie deweloperskim z VITE_PAUSE_SUMMARIES=1 w .env.local.
 */
export const summariesPaused = import.meta.env.DEV && import.meta.env.VITE_PAUSE_SUMMARIES === '1';
