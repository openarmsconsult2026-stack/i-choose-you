import { describe, it, expect } from 'vitest';
import { parseCardText, buildSearchQuery } from '../card-parser';

describe('parseCardText', () => {
  it('extracts name, set number, and HP from typical card text', () => {
    const result = parseCardText(
      'Charizard\nHP 330\nFlare Blitz\n123/456'
    );
    expect(result.name).toBe('Charizard');
    expect(result.setNumber).toBe('123/456');
    expect(result.hp).toBe('330');
  });

  it('handles alt set codes like SV049 and TG15', () => {
    const result = parseCardText('Pikachu\n100 HP\nSV049');
    expect(result.name).toBe('Pikachu');
    expect(result.setNumber).toBe('SV049');
    expect(result.hp).toBe('100');
  });

  it('handles HP-first format ("100 HP" vs "HP 100")', () => {
    const result = parseCardText('Mewtwo\n150 HP');
    expect(result.hp).toBe('150');
  });

  it('returns nulls when nothing is parseable', () => {
    const result = parseCardText('');
    expect(result.name).toBeNull();
    expect(result.setNumber).toBeNull();
    expect(result.hp).toBeNull();
  });

  it('skips copyright lines as card name', () => {
    const result = parseCardText(
      '\u00a9 2024 Pokemon\nGardevoir\nHP 310\n62/198'
    );
    // Should pick Gardevoir, not the copyright line
    expect(result.name).toBe('Gardevoir');
  });

  it('handles whitespace in set numbers like "12 / 34"', () => {
    const result = parseCardText('Bulbasaur\n12 / 34');
    expect(result.setNumber).toBe('12/34');
  });
});

describe('buildSearchQuery', () => {
  it('returns the number portion of a set number when available', () => {
    const query = buildSearchQuery({ name: 'Charizard', setNumber: '123/456', hp: '330' });
    expect(query).toBe('123');
  });

  it('falls back to name when no set number exists', () => {
    const query = buildSearchQuery({ name: 'Pikachu', setNumber: null, hp: '100' });
    expect(query).toBe('Pikachu');
  });

  it('returns null when neither name nor set number exists', () => {
    const query = buildSearchQuery({ name: null, setNumber: null, hp: null });
    expect(query).toBeNull();
  });
});
