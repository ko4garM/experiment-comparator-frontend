import './style.css';

import {
    checkHealth,
    calculateStatistics,
    compareExperiments,
} from './api.js';

import {
    createExperiment,
    validateCriterion,
} from './validation.js';

import {
    saveServerUrl,
    loadServerUrl,
} from './storage.js';

const STATISTICS_FIELDS = [
    ['count', 'Количество измерений'],
    ['mean', 'Среднее арифметическое'],
    ['median', 'Медиана'],
    ['min', 'Минимум'],
    ['max', 'Максимум'],
    ['range', 'Размах'],
    ['variance', 'Дисперсия'],
    ['std_dev', 'Стандартное отклонение'],
];

const COMPARISON_FIELDS = [
    ['mean_difference', 'Разница средних'],
    ['absolute_difference', 'Абсолютная разница средних'],
    ['relative_change', 'Относительное изменение'],
    ['median_difference', 'Разница медиан'],
    ['std_dev_difference', 'Разница стандартных отклонений'],
];

const numberFormatter = new Intl.NumberFormat('ru-RU', {
    maximumSignificantDigits: 8,
});

// DOM elements

const connectionForm = document.getElementById('connection-form');
const serverUrlInput = document.getElementById('server-url');
const connectionStatus = document.getElementById('connection-status');

const statisticsTab = document.getElementById('statistics-tab');
const comparisonTab = document.getElementById('comparison-tab');

const statisticsSection = document.getElementById('statistics-section');
const comparisonSection = document.getElementById('comparison-section');

const statisticsForm = document.getElementById('statistics-form');
const comparisonForm = document.getElementById('comparison-form');

const statisticsMessage = document.getElementById('statistics-message');
const comparisonMessage = document.getElementById('comparison-message');

const statisticsResult = document.getElementById('statistics-result');
const comparisonResult = document.getElementById('comparison-result');

const submitButtons = document.querySelectorAll(
    'button[type="submit"]',
);

// Common helpers

function getValue(id) {
    return document.getElementById(id).value;
}

function setMessage(element, message, type = '') {
    element.textContent = message;
    element.className = 'message';

    if (type) {
        element.classList.add(type);
    }
}

function formatNumber(value) {
    if (value === null || !Number.isFinite(value)) {
        return '—';
    }

    const absolute = Math.abs(value);

    if (absolute >= 1e9 || (absolute > 0 && absolute < 1e-6)) {
        return value.toExponential(6);
    }

    return numberFormatter.format(value);
}

function getServerUrl() {
    const url = loadServerUrl();

    if (!url) {
        throw new Error('Сначала укажите адрес сервера');
    }

    return url;
}

function setBusy(busy) {
    submitButtons.forEach((button) => {
        button.disabled = busy;
    });
}

async function runAction(messageElement, loadingMessage, action) {
    setBusy(true);

    setMessage(messageElement, loadingMessage);

    try {
        await action();
    } catch (error) {
        setMessage(
            messageElement,
            error.message || 'Произошла неизвестная ошибка',
            'error',
        );
    } finally {
        setBusy(false);
    }
}

// Navigation

function switchTab(tab) {
    const isStatistics = tab === 'statistics';

    statisticsSection.hidden = !isStatistics;
    comparisonSection.hidden = isStatistics;

    statisticsTab.classList.toggle('active', isStatistics);
    comparisonTab.classList.toggle('active', !isStatistics);

    statisticsTab.setAttribute(
        'aria-pressed',
        String(isStatistics),
    );

    comparisonTab.setAttribute(
        'aria-pressed',
        String(!isStatistics),
    );
}

statisticsTab.addEventListener('click', () => {
    switchTab('statistics');
});

comparisonTab.addEventListener('click', () => {
    switchTab('comparison');
});

// Server connection

function initializeConnection() {
    try {
        const savedUrl = loadServerUrl();

        if (savedUrl) {
            serverUrlInput.value = savedUrl;

            setMessage(
                connectionStatus,
                `Сохранённый адрес: ${savedUrl}. Проверьте подключение.`,
            );
        }
    } catch {
        setMessage(
            connectionStatus,
            'Не удалось прочитать сохранённый адрес сервера',
            'error',
        );
    }
}

connectionForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    await runAction(
        connectionStatus,
        'Проверка подключения...',
        async () => {
            const previousUrl = loadServerUrl();
            const url = saveServerUrl(serverUrlInput.value);

            serverUrlInput.value = url;

            if (previousUrl !== url) {
                statisticsResult.hidden = true;
                comparisonResult.hidden = true;

                setMessage(statisticsMessage, '');
                setMessage(comparisonMessage, '');
            }

            await checkHealth(url);

            setMessage(
                connectionStatus,
                `Сервер доступен: ${url}`,
                'success',
            );
        },
    );
});

// Table rendering

function appendTableRow(tableBody, values) {
    const row = document.createElement('tr');

    values.forEach((value) => {
        const cell = document.createElement('td');

        cell.textContent = String(value);

        row.appendChild(cell);
    });

    tableBody.appendChild(row);
}

// Statistics rendering

function renderStatistics(result) {
    const nameElement = document.getElementById(
        'statistics-result-name',
    );

    const tableBody = document.getElementById(
        'statistics-result-body',
    );

    nameElement.textContent = result.name;

    tableBody.replaceChildren();

    STATISTICS_FIELDS.forEach(([key, label]) => {
        appendTableRow(tableBody, [
            label,
            formatNumber(result.statistics[key]),
        ]);
    });

    statisticsResult.hidden = false;
}

// Statistics form

statisticsForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    statisticsResult.hidden = true;

    await runAction(
        statisticsMessage,
        'Выполняется статистический анализ...',
        async () => {
            const serverUrl = getServerUrl();

            const experiment = createExperiment(
                getValue('statistics-name'),
                getValue('statistics-values'),
            );

            const result = await calculateStatistics(
                serverUrl,
                experiment,
            );

            renderStatistics(result);

            setMessage(
                statisticsMessage,
                'Статистический анализ выполнен',
                'success',
            );
        },
    );
});

// Comparison rendering

function renderComparison(result) {
    const experimentA = result.experiment_a;
    const experimentB = result.experiment_b;
    const comparison = result.comparison;

    document.getElementById('result-name-a').textContent =
        experimentA.name;

    document.getElementById('result-name-b').textContent =
        experimentB.name;

    const statisticsBody = document.getElementById(
        'comparison-statistics-body',
    );

    statisticsBody.replaceChildren();

    STATISTICS_FIELDS.forEach(([key, label]) => {
        appendTableRow(statisticsBody, [
            label,
            formatNumber(experimentA.statistics[key]),
            formatNumber(experimentB.statistics[key]),
        ]);
    });

    const comparisonBody = document.getElementById(
        'comparison-result-body',
    );

    comparisonBody.replaceChildren();

    COMPARISON_FIELDS.forEach(([key, label]) => {
        let value = formatNumber(comparison[key]);

        if (key === 'relative_change') {
            value = comparison[key] === null
                ? 'Не определено'
                : `${value}%`;
        }

        appendTableRow(comparisonBody, [label, value]);
    });

    let winner;

    switch (comparison.winner) {
        case 'experiment_a':
            winner = experimentA.name;
            break;

        case 'experiment_b':
            winner = experimentB.name;
            break;

        case 'tie':
            winner = 'Ничья';
            break;

        default:
            winner = 'Не определён';
    }

    document.getElementById('winner-result').textContent = winner;

    comparisonResult.hidden = false;
}

// Comparison form

comparisonForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    comparisonResult.hidden = true;

    await runAction(
        comparisonMessage,
        'Выполняется сравнение экспериментов...',
        async () => {
            const serverUrl = getServerUrl();

            const experimentA = createExperiment(
                getValue('experiment-a-name'),
                getValue('experiment-a-values'),
            );

            const experimentB = createExperiment(
                getValue('experiment-b-name'),
                getValue('experiment-b-values'),
            );

            const criterion = validateCriterion(
                getValue('criterion'),
            );

            const result = await compareExperiments(
                serverUrl,
                experimentA,
                experimentB,
                criterion,
            );

            renderComparison(result);

            setMessage(
                comparisonMessage,
                'Сравнение экспериментов выполнено',
                'success',
            );
        },
    );
});

// Initialization

initializeConnection();
switchTab('statistics');