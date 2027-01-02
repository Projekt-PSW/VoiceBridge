import { fetchSupportedLanguages } from './api.js';
import { pickDefaultLanguage } from './input-rules.js';

let pending = null;

export function ensureLanguages() {
    if (!pending) {
        pending = fetchSupportedLanguages().catch(error => {
            pending = null;
            throw error;
        });
    }
    return pending;
}

export function fillLanguageSelect(select, languages) {
    if (!select) return;

    select.innerHTML = '';
    languages.forEach(lang => {
        const option = document.createElement('option');
        option.value = lang.code;
        option.textContent = lang.name;
        select.appendChild(option);
    });

    select.value = pickDefaultLanguage(languages.map(lang => lang.code), navigator.language);
}
