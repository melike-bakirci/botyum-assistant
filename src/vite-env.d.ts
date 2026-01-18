/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_AZ_GPT41MINI_API_KEY: string
    readonly VITE_AZ_GPT41MINI_API_ENDPOINT: string
    readonly VITE_OPENAI_API_KEY: string
    readonly VITE_OPENAI_TEMPERATURE: string
    readonly VITE_OPENAI_MAX_TOKENS: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
