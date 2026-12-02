/**
 * Typowa masa jednej sztuki jadalnej części (bez skórki, pestek, skorupki), na podstawie domowych porcji USDA
 * (np. „1 medium banana, 118 g”). Służy do podpowiedzi „1 szt”, gdy AI zgaduje masę sztuki z wagą ze skórką.
 */
interface PieceWeight {
  pattern: RegExp;
  label: string;
  grams: number;
  note?: string;
}

const PIECES: PieceWeight[] = [
  { pattern: /\bbanan/i, label: 'banan', grams: 118, note: 'bez skórki' },
  { pattern: /\bjab[łl]k/i, label: 'jabłko', grams: 180, note: 'bez ogryzka' },
  { pattern: /\bgrusz/i, label: 'gruszka', grams: 175 },
  { pattern: /\bpomara[nń]cz/i, label: 'pomarańcza', grams: 130, note: 'bez skórki' },
  { pattern: /\bmandaryn/i, label: 'mandarynka', grams: 75, note: 'bez skórki' },
  { pattern: /\bkiwi/i, label: 'kiwi', grams: 70, note: 'bez skórki' },
  { pattern: /\bjaj(ko|ka|ek|ec)\b|\bjajecz.*\bjaj/i, label: 'jajko', grams: 50 },
  { pattern: /\bpomidor(?!ki)/i, label: 'pomidor', grams: 120 },
  { pattern: /\bmarchew/i, label: 'marchewka', grams: 60 },
  { pattern: /\bkromk/i, label: 'kromka chleba', grams: 35 },
  { pattern: /\btortill/i, label: 'tortilla', grams: 60 },
  { pattern: /\bavokado/i, label: 'awokado', grams: 150, note: 'bez pestki' },
];

export interface PieceHint {
  label: string;
  /** Typowa masa jednej sztuki (g). */
  grams: number;
  note?: string;
  /** Ile sztuk to jest przy podanej masie (zaokrąglone do 0,5). */
  pieces: number;
}

export function typicalPiece(name: string): Omit<PieceHint, 'pieces'> | null {
  const found = PIECES.find((piece) => piece.pattern.test(name));
  return found ? { label: found.label, grams: found.grams, note: found.note } : null;
}

/**
 * Podpowiedź, gdy masa wygląda na wagę ze skórką albo za dużą sztukę (≥ 35% powyżej typowej dla jednej sztuki).
 * Dla wielu sztuk (np. 3 jajka = 150 g) milczy, bo masa jest wielokrotnością typowej.
 */
export function pieceWeightHint(name: string, grams: number): PieceHint | null {
  const piece = typicalPiece(name);
  if (!piece || !(grams > 0)) return null;
  const ratio = grams / piece.grams;
  const nearWhole = Math.abs(ratio - Math.round(ratio)) <= 0.25;
  if (ratio < 1.35 || (ratio >= 1.75 && nearWhole)) return null;
  return { ...piece, pieces: Math.round(ratio * 2) / 2 };
}
