// OpenAI API servisi
export interface OpenAIConfig {
    apiKey: string;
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

// OpenAI API çağrısı yapan fonksiyon
export async function callOpenAI(
    config: OpenAIConfig,
    request: ChatCompletionRequest
): Promise<ChatCompletionResponse> {
    const { apiKey, model, maxTokens = 1000, temperature = 0.7 } = config;

    if (!apiKey) {
        throw new Error('OpenAI API anahtarı bulunamadı');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: request.messages,
            max_tokens: request.max_tokens || maxTokens,
            temperature: request.temperature || temperature,
            stream: request.stream || false
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API hatası: ${response.status} - ${errorText}`);
    }

    return await response.json();
}

// Streaming yanıt için fonksiyon
export async function callOpenAIStream(
    config: OpenAIConfig,
    request: ChatCompletionRequest,
    onChunk: (content: string) => void
): Promise<void> {
    const { apiKey, model, maxTokens = 1000, temperature = 0.7 } = config;

    if (!apiKey) {
        throw new Error('OpenAI API anahtarı bulunamadı');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: request.messages,
            max_tokens: request.max_tokens || maxTokens,
            temperature: request.temperature || temperature,
            stream: true
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API hatası: ${response.status} - ${errorText}`);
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

// Varsayılan OpenAI konfigürasyonu
export function getDefaultOpenAIConfig(): OpenAIConfig {
    return {
        apiKey: import.meta.env.VITE_OPENAI_API_KEY || '',
        model: import.meta.env.VITE_OPENAI_MODEL || 'gpt-4o-mini',
        maxTokens: parseInt(import.meta.env.VITE_OPENAI_MAX_TOKENS || '1000'),
        temperature: parseFloat(import.meta.env.VITE_OPENAI_TEMPERATURE || '0.7')
    };
}

// API anahtarı kontrolü
export function checkOpenAIConfig(): { isValid: boolean; error?: string } {
    const config = getDefaultOpenAIConfig();

    if (!config.apiKey || config.apiKey === 'your-openai-api-key-here' || config.apiKey.trim() === '') {
        return {
            isValid: false,
            error: 'OpenAI API anahtarı bulunamadı. Lütfen .env dosyasında VITE_OPENAI_API_KEY değerini ayarlayın.'
        };
    }

    return { isValid: true };
}
