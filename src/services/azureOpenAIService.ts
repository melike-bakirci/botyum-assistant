// Azure OpenAI API servisi
export interface AzureOpenAIConfig {
    apiKey: string;
    endpoint: string;
    model: string;
    maxTokens?: number;
    temperature?: number;
}

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface ChatCompletionRequest {
    messages: ChatMessage[];
    max_tokens?: number;
    temperature?: number;
    stream?: boolean;
}

export interface ChatCompletionResponse {
    choices: Array<{
        message: {
            content: string;
        };
    }>;
}

// Azure OpenAI API çağrısı yapan fonksiyon
export async function callAzureOpenAI(
    config: AzureOpenAIConfig,
    request: ChatCompletionRequest
): Promise<ChatCompletionResponse> {
    const { apiKey, endpoint, maxTokens = 1000, temperature = 0.7 } = config;

    if (!apiKey || !endpoint) {
        throw new Error('Azure OpenAI API anahtarı veya endpoint bulunamadı');
    }

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey
        },
        body: JSON.stringify({
            messages: request.messages,
            max_tokens: request.max_tokens || maxTokens,
            temperature: request.temperature || temperature,
            stream: request.stream || false
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Azure OpenAI API hatası: ${response.status} - ${errorText}`);
    }

    return await response.json();
}

// Streaming yanıt için fonksiyon
export async function callAzureOpenAIStream(
    config: AzureOpenAIConfig,
    request: ChatCompletionRequest,
    onChunk: (content: string) => void
): Promise<void> {
    const { apiKey, endpoint, maxTokens = 1000, temperature = 0.7 } = config;

    if (!apiKey || !endpoint) {
        throw new Error('Azure OpenAI API anahtarı veya endpoint bulunamadı');
    }

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey
        },
        body: JSON.stringify({
            messages: request.messages,
            max_tokens: request.max_tokens || maxTokens,
            temperature: request.temperature || temperature,
            stream: true
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Azure OpenAI API hatası: ${response.status} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
        throw new Error('Response body reader not available');
    }

    const decoder = new TextDecoder();

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
            if (line.startsWith('data: ')) {
                const data = line.slice(6);

                if (data === '[DONE]') {
                    return;
                }

                try {
                    const parsed = JSON.parse(data);
                    const content = parsed.choices[0]?.delta?.content || '';

                    if (content) {
                        onChunk(content);
                    }
                } catch {
                    // JSON parse hatası - devam et
                    continue;
                }
            }
        }
    }
}

// Varsayılan Azure OpenAI konfigürasyonu
export function getDefaultAzureOpenAIConfig(): AzureOpenAIConfig {
    return {
        apiKey: import.meta.env.VITE_AZ_GPT41MINI_API_KEY || '',
        endpoint: import.meta.env.VITE_AZ_GPT41MINI_API_ENDPOINT || '',
        model: 'gpt-4.1-mini',
        maxTokens: parseInt(import.meta.env.VITE_OPENAI_MAX_TOKENS || '1000'),
        temperature: parseFloat(import.meta.env.VITE_OPENAI_TEMPERATURE || '0.7')
    };
}

// API anahtarı kontrolü
export function checkAzureOpenAIConfig(): { isValid: boolean; error?: string } {
    const config = getDefaultAzureOpenAIConfig();

    if (!config.apiKey || config.apiKey === 'xxx' || config.apiKey.trim() === '') {
        return {
            isValid: false,
            error: 'Azure OpenAI API anahtarı bulunamadı. Lütfen .env dosyasında VITE_AZ_GPT41MINI_API_KEY değerini ayarlayın.'
        };
    }

    if (!config.endpoint || config.endpoint.trim() === '') {
        return {
            isValid: false,
            error: 'Azure OpenAI endpoint bulunamadı. Lütfen .env dosyasında VITE_AZ_GPT41MINI_API_ENDPOINT değerini ayarlayın.'
        };
    }

    return { isValid: true };
}
