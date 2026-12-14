const MAX_NAME_LENGTH = 100;
const MAX_VALUES_COUNT = 10000;

const VALID_CRITERIA = [
    'lower_is_better',
    'higher_is_better',
];

export function normalizeServerUrl(value) {
    let address = value.trim();

    if (!address) {
        throw new Error('Введите адрес сервера');
    }

    if (!address.includes('://')) {
        address = `http://${address}`;
    }

    let url;

    try {
        url = new URL(address);
    } catch {
        throw new Error('Некорректный адрес сервера');
    }

    if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Допускаются только HTTP и HTTPS');
    }

    if (
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.pathname !== '/'
    ) {
        throw new Error('Укажите только адрес и порт сервера');
    }

    return url.origin;
}

export function validateName(value) {
    const name = value.trim();

    if (
        name.length === 0 ||
        Array.from(name).length > MAX_NAME_LENGTH
    ) {
        throw new Error(
            'Название должно содержать от 1 до 100 символов',
        );
    }

    return name;
}

export function parseValues(value) {
    if (!value.trim()) {
        throw new Error('Введите измерения эксперимента');
    }

    const parts = value.split(',');

    if (parts.length > MAX_VALUES_COUNT) {
        throw new Error(
            'Допускается не более 10000 измерений',
        );
    }

    return parts.map((part) => {
        const trimmed = part.trim();

        const numberPattern =
            /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

        if (!numberPattern.test(trimmed)) {
            throw new Error(
                `Некорректное измерение: "${trimmed}"`,
            );
        }

        const number = Number(trimmed);

        if (!Number.isFinite(number)) {
            throw new Error(
                'Измерения должны быть конечными числами',
            );
        }

        return number;
    });
}

export function validateCriterion(criterion) {
    if (!VALID_CRITERIA.includes(criterion)) {
        throw new Error('Некорректный критерий сравнения');
    }

    return criterion;
}

export function createExperiment(name, values) {
    return {
        name: validateName(name),
        values: parseValues(values),
    };
}