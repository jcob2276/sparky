import { createContext, useContext } from 'react';

/** Akcje z paska aplikacji, które nagłówki ekranów pokazują na telefonie. */
export interface ScreenActions { onSearch: () => void; theme: string; onToggleTheme: () => void }

export const ScreenActionsContext = createContext<ScreenActions | null>(null);
export const useScreenActions = () => useContext(ScreenActionsContext);
