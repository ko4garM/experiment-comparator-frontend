import { describe, it, expect } from 'vitest';

import {
    normalizeServerUrl,
    validateName,
    parseValues,
    validateCriterion,
    createExperiment,
} from '../src/validation.js';

describe('normalizeServerUrl', () => {
    it.each([
        ['localhost:8080', 'http://localhost:8080'],
        ['127.0.0.1:8080', 'http://127.0.0.1:8080'],
        ['http://localhost:8080/', 'http://localhost:8080'],
        ['  localhost:8080  ', 'http://localhost:8080'],
        ['https://example.com', 'https://example.com'],
    ])('normalizes %s', (input, expected) => {
        expect(normalizeServerUrl(input)).toBe(expected);
    });

    it.each([
        '',
        '   ',
        'invalid address',
        'ftp://example.com',
        'http://localhost:99999',
        'http://localhost:8080/api',
        'http://localhost:8080/?test=1',
        'http://localhost:8080/#section',
        'http://user:password@localhost:8080',
    ])('rejects invalid address: %s', (input) => {
        expect(() => normalizeServerUrl(input)).toThrow();
    });
});

describe('validateName', () => {
    it('accepts a valid name', () => {
        expect(validateName('Experiment A')).toBe('Experiment A');
    });

    it('trims whitespace', () => {
        expect(validateName('  Experiment A  ')).toBe('Experiment A');
    });

    it('accepts Russian characters', () => {
        expect(validateName('Эксперимент')).toBe('Эксперимент');
    });

    it('accepts a name with 100 characters', () => {
        const name = 'а'.repeat(100);

        expect(validateName(name)).toBe(name);
    });

    it.each([
        '',
        '   ',
        'a'.repeat(101),
    ])('rejects an invalid name', (name) => {
        expect(() => validateName(name)).toThrow();
    });
});

describe('parseValues', () => {
    it('parses integer values', () => {
        expect(parseValues('10, 20, 30')).toEqual([
            10, 20, 30,
        ]);
    });

    it('parses fractional values', () => {
        expect(parseValues('1.5, 2.75, 3.25')).toEqual([
            1.5, 2.75, 3.25,
        ]);
    });

    it('parses negative values', () => {
        expect(parseValues('-10, -20, -30')).toEqual([
            -10, -20, -30,
        ]);
    });

    it('parses zero values', () => {
        expect(parseValues('0, 0, 0')).toEqual([0, 0, 0]);
    });

    it('accepts a single value', () => {
        expect(parseValues('42')).toEqual([42]);
    });

    it('ignores surrounding whitespace', () => {
        expect(parseValues(' 10 , 20 , 30 ')).toEqual([
            10, 20, 30,
        ]);
    });

    it('supports scientific notation', () => {
        expect(parseValues('1e3, 2e-2')).toEqual([
            1000, 0.02,
        ]);
    });

    it('accepts 10000 measurements', () => {
        const input = Array(10000).fill('1').join(',');

        expect(parseValues(input)).toHaveLength(10000);
    });

    it('rejects more than 10000 measurements', () => {
        const input = Array(10001).fill('1').join(',');

        expect(() => parseValues(input)).toThrow();
    });

    it.each([
        '',
        '   ',
        '10, abc, 30',
        '10,,30',
        '10,20,',
        ',10,20',
        'NaN',
        'Infinity',
        '-Infinity',
        '1e999',
        '0xFF',
    ])('rejects invalid measurements: %s', (input) => {
        expect(() => parseValues(input)).toThrow();
    });
});

describe('validateCriterion', () => {
    it('accepts lower_is_better', () => {
        expect(validateCriterion('lower_is_better'))
            .toBe('lower_is_better');
    });

    it('accepts higher_is_better', () => {
        expect(validateCriterion('higher_is_better'))
            .toBe('higher_is_better');
    });

    it.each([
        '',
        'invalid',
        'LOWER_IS_BETTER',
    ])('rejects invalid criterion: %s', (criterion) => {
        expect(() => validateCriterion(criterion)).toThrow();
    });
});

describe('createExperiment', () => {
    it('creates a valid experiment object', () => {
        expect(
            createExperiment('  Experiment A  ', '10,20,30'),
        ).toEqual({
            name: 'Experiment A',
            values: [10, 20, 30],
        });
    });

    it('rejects an invalid name', () => {
        expect(() => createExperiment('', '10,20,30'))
            .toThrow();
    });

    it('rejects invalid measurements', () => {
        expect(() => createExperiment('Experiment A', 'abc'))
            .toThrow();
    });
});