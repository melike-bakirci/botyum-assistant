import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import turkishTranslations from './locales/tr.json';
import englishTranslations from './locales/en.json';

const LANGUAGE_RESOURCES = {
    tr: {
        translation: turkishTranslations
    },
    en: {
        translation: englishTranslations
    }
};

const DEFAULT_LANGUAGE = 'tr';
const FALLBACK_LANGUAGE = 'tr';

// Language storage keys
const LANGUAGE_STORAGE_KEYS = {
    MANUAL_CHANGE: 'manual-language-change',
    PREFERRED_LANGUAGE: 'preferred-language'
} as const;

// Function to get the initial language
const getInitialLanguage = (): string => {
    try {
        // Check if user has manually changed language
        const manualChange = localStorage.getItem(LANGUAGE_STORAGE_KEYS.MANUAL_CHANGE);
        if (manualChange === 'true') {
            const preferredLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEYS.PREFERRED_LANGUAGE);
            if (preferredLanguage && ['tr', 'en'].includes(preferredLanguage)) {
                return preferredLanguage;
            }
        }

        // Check browser language
        const browserLanguage = navigator.language.split('-')[0];
        if (['tr', 'en'].includes(browserLanguage)) {
            return browserLanguage;
        }

        return DEFAULT_LANGUAGE;
    } catch (error) {
        console.warn('Could not access localStorage for language preference:', error);
        return DEFAULT_LANGUAGE;
    }
};

i18n
    .use(initReactI18next)
    .init({
        resources: LANGUAGE_RESOURCES,
        lng: getInitialLanguage(),
        fallbackLng: FALLBACK_LANGUAGE,
        interpolation: {
            escapeValue: false
        },
        detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage']
        }
    });

export default i18n;
