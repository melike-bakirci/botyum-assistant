import React, { createContext, useContext, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// LocalizedText tipi tanımı
export interface LocalizedText {
    tr: string;
    en: string;
}

// LanguageContext tipi
interface LanguageContextType {
    t: (text: LocalizedText | string, options?: Record<string, unknown>) => string;
    currentLanguage: string;
    changeLanguage: (language: string) => void;
}

// Context oluşturma
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Provider props tipi
interface LanguageProviderProps {
    children: ReactNode;
}

// Provider bileşeni
export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
    const { t: i18nT, i18n } = useTranslation();

    // LocalizedText objesi için özel t fonksiyonu
    const t = (text: LocalizedText | string, options?: Record<string, unknown>): string => {
        if (typeof text === 'string') {
            return i18nT(text, options);
        }

        // LocalizedText objesi ise mevcut dile göre çeviri döndür
        const currentLang = i18n.language;
        let result = '';
        if (currentLang === 'tr') {
            result = text.tr;
        } else if (currentLang === 'en') {
            result = text.en;
        } else {
            // Varsayılan olarak Türkçe döndür
            result = text.tr;
        }

        // Parametreleri değiştir
        if (options) {
            Object.keys(options).forEach(key => {
                result = result.replace(new RegExp(`{${key}}`, 'g'), String(options[key]));
            });
        }

        return result;
    };

    const changeLanguage = (language: string) => {
        i18n.changeLanguage(language);
        localStorage.setItem('manual-language-change', 'true');
        localStorage.setItem('preferred-language', language);
    };

    const value: LanguageContextType = {
        t,
        currentLanguage: i18n.language,
        changeLanguage
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};

// useLanguage hook'u
export const useLanguage = (): LanguageContextType => {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};
