/**
 * Menu kontekstowe jak w macOS: otwiera się natychmiast, a przy zamknięciu znika
 * fade'em; wybrana pozycja najpierw mignie (2×50 ms). Akcja wykonuje się od razu,
 * bo animujemy tylko martwą kopię menu, przez którą przechodzą kliknięcia.
 */
const GHOST_LIFETIME_MS = 300;

/** Do `onClickCapture` na menu: oznacza pozycję, która ma mignąć. */
export function markChosenMenuItem(event: { target: EventTarget }) {
  if (event.target instanceof Element) event.target.closest('button, a')?.setAttribute('data-chosen', '');
}

/** Do sprzątania layout effectu: kopia pojawia się tylko, gdy menu naprawdę znika. */
export function fadeOutMenu(panel: HTMLElement) {
  if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ghost = panel.cloneNode(true) as HTMLElement;
  // cloneNode gubi wybór w <select> i przewinięcie, a kopia ma wyglądać identycznie.
  const selects = ghost.querySelectorAll('select');
  panel.querySelectorAll('select').forEach((select, index) => { selects[index].value = select.value; });
  const { scrollTop } = panel;
  queueMicrotask(() => {
    if (panel.isConnected) return;
    ghost.removeAttribute('role');
    ghost.removeAttribute('aria-label');
    ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('inert', '');
    ghost.classList.add('mac-menu-ghost');
    document.body.appendChild(ghost);
    ghost.scrollTop = scrollTop;
    window.setTimeout(() => ghost.remove(), GHOST_LIFETIME_MS);
  });
}
