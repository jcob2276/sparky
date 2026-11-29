import { assertEquals, assertRejects } from 'https://deno.land/std@0.208.0/assert/mod.ts';
import { describeSavedMeals, readSavedMealPreps } from './mealPrep.ts';

const meal = { id: 'a', name: 'Skyr pitny', items: [{ name: 'Skyr', grams: 200 }] };

Deno.test('readSavedMealPreps drops malformed times, extra ids and oversized steps', () => {
  const allowed = new Set(['a']);
  assertEquals(readSavedMealPreps({ meals: [
    { id: 'a', prepMinutes: 0, steps: ['Wymieszaj.'] },
    { id: 'other', prepMinutes: 5, steps: ['Obcy.'] },
    { id: 'a', prepMinutes: 5, steps: ['x'.repeat(181)] },
  ] }, allowed), []);
  assertEquals(readSavedMealPreps({ meals: [{ id: 'a', prepMinutes: 5, steps: ['Wymieszaj skyr.'] }] }, allowed), [
    { id: 'a', prepMinutes: 5, steps: ['Wymieszaj skyr.'] },
  ]);
});

Deno.test('describeSavedMeals rejects a bad list and returns validated steps', async () => {
  await assertRejects(() => describeSavedMeals([], 'test-key'), Error);
  const original = globalThis.fetch;
  globalThis.fetch = () => Promise.resolve(Response.json({
    choices: [{ message: { content: JSON.stringify({ meals: [{ id: 'a', prepMinutes: 5, steps: ['Wymieszaj skyr.'] }] }) } }],
  }));
  try {
    const result = await describeSavedMeals([meal], 'test-key');
    assertEquals(result.success, true);
    assertEquals(result.preps, [{ id: 'a', prepMinutes: 5, steps: ['Wymieszaj skyr.'] }]);
  } finally {
    globalThis.fetch = original;
  }
});
