import { normalizeServerUrl } from './validation.js';

const REQUEST_TIMEOUT = 10000;

async function request(serverUrl, path, options = {}) {
    const baseUrl = normalizeServerUrl(serverUrl);

    let response;

    try {
        response = await fetch(`${baseUrl}${path}`, {
            ...options,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        });
    } catch (error) {
        if (error.name === 'TimeoutError') {
            throw new Error(
                'Превышено время ожидания ответа сервера',
            );
        }

        throw new Error(
            'Не удалось подключиться к серверу. ' +
            'Проверьте адрес и состояние Docker-контейнера',
        );
    }

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error('Сервер вернул некорректный ответ');
    }

    if (!response.ok) {
        throw new Error(
            data?.message || `Ошибка HTTP ${response.status}`,
        );
    }

    return data;
}

export async function checkHealth(serverUrl) {
    const result = await request(serverUrl, '/health');

    if (result?.status !== 'ok') {
        throw new Error('Сервер вернул неизвестный статус');
    }

    return result;
}

export function calculateStatistics(serverUrl, experiment) {
    return request(serverUrl, '/api/v1/statistics', {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json',
        },

        body: JSON.stringify(experiment),
    });
}

export function compareExperiments(
    serverUrl,
    experimentA,
    experimentB,
    criterion,
) {
    return request(serverUrl, '/api/v1/compare', {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json',
        },

        body: JSON.stringify({
            experiment_a: experimentA,
            experiment_b: experimentB,
            criterion,
        }),
    });
}