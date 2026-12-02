import { describe, expect, it } from 'vitest';
import { countPlants, plantsInName } from './plantFoods';

describe('plantsInName', () => {
  it('finds several plants in one dish name', () => {
    expect(plantsInName('Surówka z marchewki i jabłka')).toEqual(expect.arrayContaining(['marchew', 'jabłko']));
  });

  it('does not count refined products or animal foods', () => {
    expect(plantsInName('Kotlet w panierce, smażony (schabowy/kurczak)')).toEqual([]);
    expect(plantsInName('Twix')).toEqual([]);
    expect(plantsInName('Napój proteinowy o smaku waniliowym')).toEqual([]);
  });

  it('does not mistake green beans for beans or cherry tomatoes for nothing', () => {
    expect(plantsInName('Fasolka szparagowa')).toEqual(['fasolka szparagowa']);
    expect(plantsInName('Pomidorki koktajlowe')).toEqual(['pomidor']);
  });

  it('matches whole-word stems only', () => {
    expect(plantsInName('Port wino')).toEqual([]);
  });
});

describe('countPlants', () => {
  it('counts each plant once across the week, sorted', () => {
    const list = countPlants(['Banan', 'Banan', 'Jajecznica z cebulą i szczypiorkiem', 'Owsianka z jabłkiem', 'Tortilla pszenna']);
    expect(list).toEqual(['banan', 'cebula', 'jabłko', 'owies', 'szczypiorek']);
  });
});
