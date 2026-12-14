import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi,
} from 'vitest';

import {
    checkHealth,
    calculateStatistics,
    compareExperiments,
} from '../src/api.js';

const SERVER_URL = 'http://localhost:8080';

const EXPERIMENT_A = {
    name: 'Algorithm A',
    values: [100, 110, 120],
};

const EXPERIMENT_B = {
    name: 'Algorithm B',
    values: [80, 90, 100],
};

const STATISTICS_RESPONSE = {
    name: 'Algorithm A',
    statistics: {
        count: 3,
        mean: 110,
        median: 110,
        min: 100,
        max: 120,
        range: 20,
        variance: 66.66666666666667,
        std_dev: 8.16496580927726,
    },
};

const COMPARISON_RESPONSE = {
    experiment_a: STATISTICS_RESPONSE,

    experiment_b: {
        name: 'Algorithm B',
        statistics: {
            count: 3,
            mean: 90,
            median: 90,
            min: 80,
            max: 100,
            range: 20,
            variance: 66.66666666666667,
            std_dev: 8.16496580927726,
        },
    },

    comparison: {
        criterion: 'lower_is_better',
        mean_difference: -20,
        absolute_difference: 20,
        relative_change: -18.181818181818183,
        median_difference: -20,
        std_dev_difference: 0,
        winner: 'experiment_b',
    },
};

function mockResponse(data, status = 200) {
    fetch.mockResolvedValue(
        new Response(JSON.stringify(data), {
            status,
            headers: {
                'Content-Type': 'application/json',
            },
        }),
    );
}

beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('checkHealth', () => {
    it('checks server availability', async () => {
        mockResponse({ status: 'ok' });

        const result = await checkHealth(SERVER_URL);

        expect(result).toEqual({ status: 'ok' });

        expect(fetch).toHaveBeenCalledWith(
            `${SERVER_URL}/health`,
            expect.objectContaining({
                signal: expect.any(AbortSignal),
            }),
        );
    });

    it('normalizes the server address', async () => {
        mockResponse({ status: 'ok' });

        await checkHealth('localhost:8080');

        expect(fetch).toHaveBeenCalledWith(
            `${SERVER_URL}/health`,
            expect.any(Object),
        );
    });

    it('rejects an unexpected health status', async () => {
        mockResponse({ status: 'unknown' });

        await expect(checkHealth(SERVER_URL))
            .rejects.toThrow('Сервер вернул неизвестный статус');
    });
});

describe('calculateStatistics', () => {
    it('returns server statistics', async () => {
        mockResponse(STATISTICS_RESPONSE);

        const result = await calculateStatistics(
            SERVER_URL,
            EXPERIMENT_A,
        );

        expect(result).toEqual(STATISTICS_RESPONSE);
    });

    it('sends a POST request with JSON data', async () => {
        mockResponse(STATISTICS_RESPONSE);

        await calculateStatistics(
            SERVER_URL,
            EXPERIMENT_A,
        );

        expect(fetch).toHaveBeenCalledWith(
            `${SERVER_URL}/api/v1/statistics`,
            expect.objectContaining({
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                },

                body: JSON.stringify(EXPERIMENT_A),
            }),
        );
    });
});

describe('compareExperiments', () => {
    it('returns the comparison result', async () => {
        mockResponse(COMPARISON_RESPONSE);

        const result = await compareExperiments(
            SERVER_URL,
            EXPERIMENT_A,
            EXPERIMENT_B,
            'lower_is_better',
        );

        expect(result).toEqual(COMPARISON_RESPONSE);

        expect(result.comparison.winner)
            .toBe('experiment_b');
    });

    it.each([
        'lower_is_better',
        'higher_is_better',
    ])('sends comparison criterion: %s', async (criterion) => {
        mockResponse(COMPARISON_RESPONSE);

        await compareExperiments(
            SERVER_URL,
            EXPERIMENT_A,
            EXPERIMENT_B,
            criterion,
        );

        expect(fetch).toHaveBeenCalledWith(
            `${SERVER_URL}/api/v1/compare`,
            expect.objectContaining({
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json',
                },

                body: JSON.stringify({
                    experiment_a: EXPERIMENT_A,
                    experiment_b: EXPERIMENT_B,
                    criterion,
                }),
            }),
        );
    });

    it('preserves a null relative change', async () => {
        const response = {
            ...COMPARISON_RESPONSE,

            comparison: {
                ...COMPARISON_RESPONSE.comparison,
                relative_change: null,
            },
        };

        mockResponse(response);

        const result = await compareExperiments(
            SERVER_URL,
            {
                name: 'Zero baseline',
                values: [0],
            },
            EXPERIMENT_B,
            'higher_is_better',
        );

        expect(result.comparison.relative_change).toBeNull();
    });
});

describe('API error handling', () => {
    it('handles an unavailable server', async () => {
        fetch.mockRejectedValue(
            new TypeError('Failed to fetch'),
        );

        await expect(checkHealth(SERVER_URL))
            .rejects.toThrow('Не удалось подключиться к серверу');
    });

    it('handles a request timeout', async () => {
        const error = new Error('Request timed out');

        error.name = 'TimeoutError';

        fetch.mockRejectedValue(error);

        await expect(checkHealth(SERVER_URL))
            .rejects.toThrow('Превышено время ожидания ответа сервера');
    });

    it.each([400, 413, 422, 500])(
        'handles HTTP error %i',
        async (status) => {
            mockResponse({
                error: 'test_error',
                message: 'Test server error',
            }, status);

            await expect(
                calculateStatistics(SERVER_URL, EXPERIMENT_A),
            ).rejects.toThrow('Test server error');
        },
    );

    it('handles HTTP errors without a message', async () => {
        mockResponse({}, 500);

        await expect(checkHealth(SERVER_URL))
            .rejects.toThrow('Ошибка HTTP 500');
    });

    it('handles invalid JSON responses', async () => {
        fetch.mockResolvedValue(
            new Response('Invalid JSON', {
                status: 200,
            }),
        );

        await expect(checkHealth(SERVER_URL))
            .rejects.toThrow('Сервер вернул некорректный ответ');
    });

    it('rejects an invalid server address before sending a request', async () => {
        await expect(checkHealth(''))
            .rejects.toThrow('Введите адрес сервера');

        expect(fetch).not.toHaveBeenCalled();
    });
});