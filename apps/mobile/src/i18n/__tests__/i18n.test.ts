import { describe, expect, it } from 'vitest';
import { t, TRANSLATIONS } from '../index';

describe('EN/FR localization', () => {
  it('provides complete matching key sets for English and French', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const frKeys = Object.keys(TRANSLATIONS.fr).sort();
    expect(frKeys).toEqual(enKeys);
    expect(t('fr', 'budgetsTitle')).toBe('Budgets mensuels');
    expect(t('en', 'budgetsTitle')).toBe('Monthly Budgets');
  });
});
