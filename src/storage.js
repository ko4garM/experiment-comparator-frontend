import { normalizeServerUrl } from './validation.js';

const SERVER_URL_KEY = 'experiment-comparator.server-url';

export function saveServerUrl(value) {
    const url = normalizeServerUrl(value);

    localStorage.setItem(SERVER_URL_KEY, url);

    return url;
}

export function loadServerUrl() {
    return localStorage.getItem(SERVER_URL_KEY) ?? '';
}

export function clearServerUrl() {
    localStorage.removeItem(SERVER_URL_KEY);
}
