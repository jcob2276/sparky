import { useState } from 'react';
import { Plus, Repeat2, X } from 'lucide-react';
import { ControlInput, Pressable } from '../../../ui/ControlPrimitives';
import { MAX_ALTERNATIVES, exerciseKey } from '../../../../lib/health/exerciseSettings';
import ExerciseThumb from '../ExerciseThumb';
import { useExerciseSearch } from '../useExerciseSearch';
import { suggestAlternatives } from '../../../../lib/health/exerciseAlternativeSuggestions';

interface Props {
  self: string;
  value: string[];
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
}

/** Zamienniki ćwiczenia: lista z usuwaniem i wyszukiwarka do dodawania (bez otwierania drugiego okna). */
export default function ExerciseAlternativesEditor({ self, value, onAdd, onRemove }: Props) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const { matches } = useExerciseSearch(query, searching);
  const taken = new Set([exerciseKey(self), ...value.map(exerciseKey)]);
  const suggestions = query.trim() ? matches.filter((m) => !taken.has(exerciseKey(m.name))).slice(0, 5) : [];
  const full = value.length >= MAX_ALTERNATIVES;
  const similar = full || searching ? [] : suggestAlternatives(self, value, 3);

  return (
    <div className="space-y-2">
      {value.length === 0 && !searching && (
        <p className="text-xs text-text-muted">Ćwiczenia, którymi zastąpisz to, gdy sprzęt jest zajęty.</p>
      )}
      {value.map((name) => (
        <div key={name} className="flex items-center gap-3 rounded-xl bg-surface-2 px-2 py-1.5">
          <ExerciseThumb name={name} size="sm" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-primary">{name}</span>
          <Pressable aria-label={`Usuń zamiennik ${name}`} onClick={() => onRemove(name)} className="grid h-9 w-9 place-items-center rounded-full text-text-muted">
            <X size={16} />
          </Pressable>
        </div>
      ))}
      {similar.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-2xs font-semibold text-text-muted">Podobne — stuknij, żeby dodać</p>
          <div className="flex flex-wrap gap-1.5">
            {similar.map((alt) => (
              <Pressable
                key={alt}
                onClick={() => onAdd(alt)}
                aria-label={`Dodaj zamiennik ${alt}`}
                className="flex min-h-9 items-center gap-1 rounded-full border border-border-custom px-3 text-xs font-semibold text-text-primary active:scale-95"
              >
                <Plus size={13} className="text-primary" aria-hidden="true" /> {alt}
              </Pressable>
            ))}
          </div>
        </div>
      )}
      {searching ? (
        <div className="space-y-1">
          <ControlInput
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Szukaj ćwiczenia"
            aria-label="Szukaj zamiennika"
            className="h-11 w-full rounded-xl border border-border-custom bg-surface px-3 text-sm"
          />
          {suggestions.map((match) => (
            <Pressable
              key={match.name}
              onClick={() => { onAdd(match.name); setQuery(''); setSearching(false); }}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left active:bg-surface-2"
            >
              <ExerciseThumb name={match.name} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm text-text-primary">{match.name}</span>
              <Plus size={16} className="text-primary" />
            </Pressable>
          ))}
        </div>
      ) : (
        !full && (
          <Pressable onClick={() => setSearching(true)} className="flex h-11 w-full items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary">
            <Plus size={16} /> Dodaj zamiennik
          </Pressable>
        )
      )}
      <p className="flex items-start gap-1.5 text-2xs text-text-muted">
        <Repeat2 size={12} className="mt-0.5 shrink-0" />
        Działa w obie strony. W treningu zamienisz ćwiczenie jednym stuknięciem z menu ⋯.
      </p>
    </div>
  );
}
