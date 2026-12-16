/** Skala Hawkinsa: ręczny wybór na dany dzień i jeden krok wyżej. Zapis lokalny na urządzeniu. */
export const HAWKINS_LEVELS = [
  { level: 700, name: 'Oświecenie', hint: 'Nic nie dodawaj.' },
  { level: 600, name: 'Spokój', hint: 'Zostań w ciszy chwilę dłużej.' },
  { level: 540, name: 'Radość', hint: 'Podziel się nią z kimś.' },
  { level: 500, name: 'Miłość', hint: 'Zrób coś dla kogoś bez liczenia.' },
  { level: 400, name: 'Rozum', hint: 'Zejdź z głowy do serca: za co jesteś wdzięczny?' },
  { level: 350, name: 'Akceptacja', hint: 'Dobry stan do decyzji. Wybierz jedną.' },
  { level: 310, name: 'Ochota', hint: 'Wykorzystaj to: zacznij najtrudniejsze.' },
  { level: 250, name: 'Neutralność', hint: 'Powiedz „chętnie” zamiast „może być”.' },
  { level: 200, name: 'Odwaga', hint: 'Zrób jeden mały krok teraz.' },
  { level: 175, name: 'Duma', hint: 'Nie musisz nic udowadniać. Obniż ważność.' },
  { level: 150, name: 'Gniew', hint: 'Wahadło cię trzyma. Rozładuj w ruchu, nie w kłótni.' },
  { level: 125, name: 'Pragnienie', hint: 'Puść „muszę mieć”. Zostaw samo „wybieram”.' },
  { level: 100, name: 'Strach', hint: 'Nazwij, czego się boisz, i zrób dwuminutowy krok.' },
  { level: 75, name: 'Żal', hint: 'Pozwól sobie to poczuć. Potem napisz do kogoś bliskiego.' },
  { level: 50, name: 'Apatia', hint: 'Wstań, woda, dziesięć minut na dworze.' },
  { level: 30, name: 'Wina', hint: 'Napraw, co się da. Resztę odpuść.' },
  { level: 20, name: 'Wstyd', hint: 'Nie zostawaj z tym sam. Porozmawiaj z kimś zaufanym.' },
] as const;

const key = (userId: string) => `vanguard_hawkins_${userId}`;

export function readHawkins(userId: string, today: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as { date?: string; level?: number } | null;
    return saved?.date === today ? HAWKINS_LEVELS.find((item) => item.level === saved.level) ?? null : null;
  } catch {
    return null;
  }
}

export function saveHawkins(userId: string, today: string, level: number) {
  localStorage.setItem(key(userId), JSON.stringify({ date: today, level }));
}
