import { describe, expect, it } from 'vitest';
import { answerGuidedQuestion, applyGuidedAnswer, buildMealFingerprint, selectGuidedQuestions, type MealDraftItem } from './nutritionTracker';

function draftItem(
  id: string,
  name: string,
  questionCandidates: MealDraftItem['questionCandidates'] = [],
): MealDraftItem {
  return {
    id,
    name,
    grams: 100,
    calories: 100,
    protein: 10,
    carbs: 10,
    fat: 2,
    confidence: 'medium',
    source: 'llm',
    questionCandidates,
  };
}

describe('nutrition tracker domain', () => {
  it('asks at most three questions in descending calorie impact', () => {
    const items = [
      draftItem('vegetables', 'Warzywa', [
        { id: 'hidden-oil', prompt: 'Ile oliwy?', impactKcal: 180, options: [] },
      ]),
      draftItem('rice', 'Ryż basmati', [
        { id: 'rice-portion', prompt: 'Ile ryżu?', impactKcal: 130, options: [] },
      ]),
      draftItem('chicken', 'Kurczak', [
        { id: 'chicken-preparation', prompt: 'Jak przygotowany?', impactKcal: 90, options: [] },
        { id: 'seasoning', prompt: 'Jakie przyprawy?', impactKcal: 5, options: [] },
      ]),
    ];

    expect(selectGuidedQuestions(items, 3).map((question) => question.id)).toEqual([
      'hidden-oil',
      'rice-portion',
      'chicken-preparation',
    ]);
  });

  it('builds a stable fingerprint independent of item order and Polish accents', () => {
    const items = [
      draftItem('v', 'Warzywa'),
      draftItem('c', 'Kurczak'),
      draftItem('r', 'Ryż basmati'),
    ];

    expect(buildMealFingerprint(items)).toBe('kurczak|ryz-basmati|warzywa');
    expect(buildMealFingerprint([...items].reverse())).toBe('kurczak|ryz-basmati|warzywa');
  });

  it('rescales the selected item when a portion answer changes grams', () => {
    const items = [draftItem('rice', 'Ryż')];
    const result = applyGuidedAnswer(items, {
      id: 'portion', itemId: 'rice', prompt: 'Ile ryżu?', impactKcal: 120, options: [],
    }, { id: 'large', label: 'Dużo', grams: 150 });

    expect(result[0]).toEqual(expect.objectContaining({
      grams: 150, calories: 150, protein: 15, carbs: 15, fat: 3,
    }));
  });

  it('leaves the estimate unchanged for the unknown answer', () => {
    const items = [draftItem('rice', 'Ryż')];
    const result = applyGuidedAnswer(items, {
      id: 'portion', itemId: 'rice', prompt: 'Ile ryżu?', impactKcal: 120, options: [],
    }, { id: 'unknown', label: 'Nie wiem' });

    expect(result).toEqual(items);
  });

  it('keeps macros coherent when a guided answer changes calories only', () => {
    const items = [draftItem('meal', 'Posiłek')];
    const [result] = applyGuidedAnswer(items, {
      id: 'preparation', itemId: 'meal', prompt: 'Jak przygotowany?', impactKcal: 100, options: [],
    }, { id: 'fried', label: 'Smażony', calories: 150 });

    expect(result).toEqual(expect.objectContaining({
      calories: 150, protein: 15, carbs: 15, fat: 3,
    }));
  });

  it('uses exact whole-portion macros supplied by a guided answer', () => {
    const items = [draftItem('meal', 'Posiłek')];
    const [result] = applyGuidedAnswer(items, {
      id: 'preparation', itemId: 'meal', prompt: 'Jak przygotowany?', impactKcal: 100, options: [],
    }, {
      id: 'fried', label: 'Smażony', grams: 120, calories: 190,
      protein: 12, carbs: 14, fat: 9,
    });

    expect(result).toEqual(expect.objectContaining({
      grams: 120, calories: 190, protein: 12, carbs: 14, fat: 9,
    }));
  });
});

describe('answerGuidedQuestion', () => {
  const question = { id: 'sauce', itemId: 'rice', prompt: 'Jaki sos?', impactKcal: 120, options: [] };
  const other = { id: 'oil', itemId: 'rice', prompt: 'Czy był olej?', impactKcal: 60, options: [] };

  it('stosuje odpowiedź i usuwa to pytanie, zostawiając pozostałe', () => {
    const items = [draftItem('rice', 'Ryż', [question, other])];
    const [result] = answerGuidedQuestion(items, question, { id: 'cream', label: 'Śmietanowy', calories: 180 });
    expect(result.calories).toBe(180);
    expect(result.questionCandidates?.map((candidate) => candidate.id)).toEqual(['oil']);
  });

  it('„nie wiem” nie zmienia liczb, ale pytanie znika i nie wraca', () => {
    const items = [draftItem('rice', 'Ryż', [question])];
    const [result] = answerGuidedQuestion(items, question, { id: 'unknown', label: 'Nie wiem' });
    expect(result.calories).toBe(100);
    expect(selectGuidedQuestions([result])).toEqual([]);
  });
});
