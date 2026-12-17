import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import compareStringNumbers from '../src/utils/compareStringNumbers';
import numericRegex, { parseNumericValue } from '../src/utils/numericRegex';

describe('parseNumericValue', () => {
  test('keeps finite numeric values', () => {
    assert.equal(parseNumericValue(42), 42);
    assert.equal(parseNumericValue(-3.5), -3.5);
  });

  test('extracts the first numeric token from strings', () => {
    assert.equal(parseNumericValue('151.6 FPS'), 151.6);
    assert.equal(parseNumericValue('TDP 450W'), 450);
    assert.equal(parseNumericValue('-12.5C'), -12.5);
    assert.equal(parseNumericValue('0'), 0);
  });

  test('returns null when no finite number exists', () => {
    for (const value of [null, undefined, '', 'N/A', true, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(parseNumericValue(value), null);
    }
  });
});

describe('compareStringNumbers', () => {
  test('orders values by numeric magnitude', () => {
    assert.ok(compareStringNumbers('151.6 FPS', '99.9 FPS') > 0);
    assert.ok(compareStringNumbers('30 W', '200 W') < 0);
    assert.equal(compareStringNumbers('120 FPS', '120.0 FPS'), 0);
  });

  test('treats missing numbers as zero', () => {
    assert.equal(compareStringNumbers('N/A', '100'), -100);
    assert.equal(compareStringNumbers(undefined, null), 0);
  });
});

describe('numericRegex', () => {
  test('matches signed integers and decimals', () => {
    assert.equal(numericRegex.test('450W'), true);
    assert.equal(numericRegex.test('-12.5C'), true);
    assert.equal(numericRegex.test('N/A'), false);
  });
});
