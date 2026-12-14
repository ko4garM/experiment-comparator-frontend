import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi,
} from 'vitest';

import {
    saveServerUrl,
    loadServerUrl,
    clearServerUrl,
} from '../src/storage.js';

const STORAGE_KEY = 'experiment-comparator.server-url';

describe('Server URL storage', () => {
    let storage;

    beforeEach(() => {
        storage = new Map();

        vi.stubGlobal('localStorage', {
            getItem: vi.fn((key) => {
                return storage.get(key) ?? null;
            }),

            setItem: vi.fn((key, value) => {
                storage.set(key, String(value));
            }),

            removeItem: vi.fn((key) => {
                storage.delete(key);
            }),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('returns an empty string when no address is saved', () => {
        expect(loadServerUrl()).toBe('');
    });

    it('saves a server address', () => {
        saveServerUrl('http://localhost:8080');

        expect(localStorage.setItem).toHaveBeenCalledWith(
            STORAGE_KEY,
            'http://localhost:8080',
        );
    });

    it('normalizes an address before saving', () => {
        expect(saveServerUrl('localhost:8080'))
            .toBe('http://localhost:8080');

        expect(storage.get(STORAGE_KEY))
            .toBe('http://localhost:8080');
    });

    it('loads a previously saved address', () => {
        saveServerUrl('localhost:8080');

        expect(loadServerUrl())
            .toBe('http://localhost:8080');
    });

    it('replaces a previously saved address', () => {
        saveServerUrl('localhost:8080');
        saveServerUrl('localhost:9090');

        expect(loadServerUrl())
            .toBe('http://localhost:9090');
    });

    it('rejects an invalid address', () => {
        expect(() => saveServerUrl('invalid address'))
            .toThrow();

        expect(localStorage.setItem)
            .not.toHaveBeenCalled();
    });

    it('preserves the previous address after invalid input', () => {
        saveServerUrl('localhost:8080');

        expect(() => saveServerUrl(''))
            .toThrow();

        expect(loadServerUrl())
            .toBe('http://localhost:8080');
    });

    it('removes a saved address', () => {
        saveServerUrl('localhost:8080');

        clearServerUrl();

        expect(localStorage.removeItem)
            .toHaveBeenCalledWith(STORAGE_KEY);

        expect(loadServerUrl()).toBe('');
    });
});