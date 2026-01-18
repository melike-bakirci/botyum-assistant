import React, { useState, useRef, useEffect, useCallback } from 'react'
import './WorkAssistant.css'
import { useLanguage } from '../contexts/LanguageContext'
import {
    getDefaultOpenAIConfig,
    checkOpenAIConfig,
    callOpenAIStream,
    type ChatMessage
} from '../services/openAIService'

// Web Speech API tip tanımları
declare global {
    interface Window {
        SpeechRecognition: typeof SpeechRecognition
        webkitSpeechRecognition: typeof SpeechRecognition
    }
}

// Web Speech API tipleri
interface SpeechRecognition extends EventTarget {
    continuous: boolean
    interimResults: boolean
    lang: string
    maxAlternatives: number
    grammar: unknown
    start(): void
    stop(): void
    abort(): void
    onstart: ((this: SpeechRecognition, ev: Event) => void) | null
    onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null
    onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null
    onend: ((this: SpeechRecognition, ev: Event) => void) | null
}

interface SpeechRecognitionEvent extends Event {
    resultIndex: number
    results: SpeechRecognitionResultList
}

interface SpeechRecognitionErrorEvent extends Event {
    error: string
}

interface SpeechRecognitionResultList {
    length: number
    item(index: number): SpeechRecognitionResult
    [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
    isFinal: boolean
    length: number
    item(index: number): SpeechRecognitionAlternative
    [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
    transcript: string
    confidence: number
}

interface Message {
    id: string
    content: string
    isUser: boolean
    timestamp: Date
}

interface Settings {
    model: string
    systemMessage: string
    temperature: number
    maxTokens: number
}

interface ChatHistory {
    id: string
    userMessage: string
    aiResponse: string
    timestamp: Date
}

function WorkAssistant() {
    const { t, currentLanguage, changeLanguage } = useLanguage()
    const [messages, setMessages] = useState<Message[]>([])
    const [inputValue, setInputValue] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showSettings, setShowSettings] = useState(false)
    const [showHistory, setShowHistory] = useState(false)
    const [isListening, setIsListening] = useState(false)
    const [transcript, setTranscript] = useState('')
    const [isSupported, setIsSupported] = useState(true)
    const [isSpeakerEnabled, setIsSpeakerEnabled] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const [lastAiResponse, setLastAiResponse] = useState<string>('')
    const [showSpeakerDropdown, setShowSpeakerDropdown] = useState(false)
    const [speechMode, setSpeechMode] = useState<'browser' | 'ai'>(() => {
        const savedMode = localStorage.getItem('ai-assistant-speech-mode')
        return (savedMode as 'browser' | 'ai') || 'browser'
    })
    const [showMicrophoneDropdown, setShowMicrophoneDropdown] = useState(false)
    const [microphoneMode, setMicrophoneMode] = useState<'browser' | 'ai'>(() => {
        const savedMode = localStorage.getItem('ai-assistant-microphone-mode')
        return (savedMode as 'browser' | 'ai') || 'browser'
    })
    const [showLanguageDropdown, setShowLanguageDropdown] = useState(false)
    const [showModeDropdown, setShowModeDropdown] = useState(false)
    const [selectedMode, setSelectedMode] = useState<string>(() => {
        const savedMode = localStorage.getItem('ai-assistant-selected-mode')
        return savedMode || 'ai'
    })


    const recognitionRef = useRef<SpeechRecognition | null>(null)
    const finalTranscriptRef = useRef('')
    const speechSynthesisRef = useRef<SpeechSynthesis | null>(null)
    const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
    const streamingSpeechQueueRef = useRef<string[]>([])
    const isStreamingSpeechRef = useRef(false)
    const aiMediaRecorderRef = useRef<MediaRecorder | null>(null)
    const aiInterimRecognitionRef = useRef<SpeechRecognition | null>(null)

    // Konuşma algılama zamanlayıcısı için ref'ler
    const speechTimeoutRef = useRef<number | null>(null)
    const lastSpeechTimeRef = useRef<number>(0)

    const [chatHistory, setChatHistory] = useState<ChatHistory[]>(() => {
        const savedHistory = localStorage.getItem('ai-assistant-history')
        if (savedHistory) {
            return JSON.parse(savedHistory).map((item: ChatHistory) => ({
                ...item,
                timestamp: new Date(item.timestamp)
            }))
        }
        return []
    })

    // localStorage'dan ayarları yükle veya varsayılan değerleri kullan
    const [settings, setSettings] = useState<Settings>(() => {
        const savedSettings = localStorage.getItem('ai-assistant-settings')
        if (savedSettings) {
            return JSON.parse(savedSettings)
        }
        return {
            model: 'gpt-4o-mini',
            systemMessage: 'Sen yardımcı bir AI asistanısın.',
            temperature: parseFloat(import.meta.env.VITE_OPENAI_TEMPERATURE || '0.7'),
            maxTokens: parseInt(import.meta.env.VITE_OPENAI_MAX_TOKENS || '1000')
        }
    })

    // OpenAI konfigürasyonunu kontrol et
    useEffect(() => {
        const config = getDefaultOpenAIConfig()
        const checkResult = checkOpenAIConfig()

        console.log('OpenAI Config check:', {
            apiKeyExists: !!config.apiKey,
            apiKeyLength: config.apiKey?.length || 0,
            model: config.model,
            isValid: checkResult.isValid
        })

        if (!checkResult.isValid) {
            console.warn('OpenAI konfigürasyonu geçersiz:', checkResult.error)
        }
    }, [])

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    // Textarea yüksekliğini otomatik ayarla
    const adjustTextareaHeight = () => {
        const textarea = textareaRef.current
        if (textarea) {
            textarea.style.height = 'auto'
            textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px'
        }
    }

    // Web Speech API desteğini kontrol et
    useEffect(() => {
        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognitionAPI) {
            setIsSupported(false)
            console.warn('Web Speech API desteklenmiyor')
            return
        }

        // Ana Speech Recognition nesnesini oluştur
        recognitionRef.current = new SpeechRecognitionAPI()
        const recognition = recognitionRef.current

        if (recognition) {
            // Ayarları yapılandır
            recognition.continuous = true
            recognition.interimResults = true
            recognition.lang = 'tr-TR'
            recognition.maxAlternatives = 1
            recognition.grammar = null

            // Event listeners
            recognition.onstart = () => {
                setIsListening(true)
                setTranscript('')
                finalTranscriptRef.current = ''
                startSpeechTimeout()
            }

            recognition.onresult = (event: SpeechRecognitionEvent) => {
                let interimTranscript = ''

                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript
                    if (event.results[i].isFinal) {
                        finalTranscriptRef.current += transcript + ' '
                    } else {
                        interimTranscript += transcript
                    }
                }

                const currentTranscript = finalTranscriptRef.current + interimTranscript
                setTranscript(currentTranscript)

                if (currentTranscript.trim()) {
                    resetSpeechTimeout()
                }
            }

            recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
                console.error('Speech recognition error:', event.error)
                setIsListening(false)
                setTranscript('')
                finalTranscriptRef.current = ''

                if (event.error === 'not-allowed') {
                    alert(t('workAssistant.errors.microphoneAccessDenied'))
                } else if (event.error === 'no-speech') {
                    alert(t('workAssistant.errors.noSpeechDetected'))
                }
            }

            recognition.onend = () => {
                setIsListening(false)
                setTranscript('')
                finalTranscriptRef.current = ''
                clearSpeechTimeout()
            }
        }

        return () => {
            if (recognition) {
                recognition.stop()
            }
            clearSpeechTimeout()
        }
    }, [t])

    // Speech Synthesis API'yi başlat
    useEffect(() => {
        speechSynthesisRef.current = window.speechSynthesis

        const loadVoices = () => {
            if (speechSynthesisRef.current) {
                speechSynthesisRef.current.getVoices()
            }
        }

        loadVoices()

        if (speechSynthesisRef.current) {
            speechSynthesisRef.current.onvoiceschanged = loadVoices
        }

        const handleBeforeUnload = () => {
            if (speechSynthesisRef.current) {
                speechSynthesisRef.current.cancel()
            }
        }

        window.addEventListener('beforeunload', handleBeforeUnload)

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload)
            if (speechSynthesisRef.current) {
                speechSynthesisRef.current.cancel()
            }
        }
    }, [])

    // Dil tespit fonksiyonu
    const detectLanguage = (text: string): string => {
        const turkishPattern = /[çğıöşüÇĞIİÖŞÜ]|(bir|ve|ile|bu|şu|o|ben|sen|biz|siz|onlar|var|yok|evet|hayır|teşekkür|merhaba)/i
        const englishPattern = /\b(the|and|or|but|in|on|at|to|for|of|with|by|from|up|down|I|you|he|she|it|we|they|am|is|are|was|were|be|been|have|has|had|do|does|did|will|would|could|should|may|might|must|can|a|an|yes|no|not|very|much|many)\b/i

        const turkishCharCount = (text.match(/[çğıöşüÇĞIİÖŞÜ]/g) || []).length
        const englishWordCount = (text.match(englishPattern) || []).length
        const turkishWordCount = (text.match(turkishPattern) || []).length

        if (turkishCharCount > 0 || turkishWordCount > englishWordCount) {
            return 'tr-TR'
        } else if (englishWordCount > 0) {
            return 'en-US'
        } else {
            return 'tr-TR'
        }
    }

    // Konuşma algılama zamanlayıcısını başlat
    const startSpeechTimeout = useCallback(() => {
        if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current)
        }

        speechTimeoutRef.current = window.setTimeout(() => {
            if (isListening) {
                console.log('1 saniye konuşma algılanmadı, mikrofon kapatılıyor...')
                if (microphoneMode === 'ai') {
                    stopAIMicrophoneAndSend()
                } else {
                    const recognition = recognitionRef.current
                    if (recognition) {
                        recognition.stop()
                        if (transcript.trim()) {
                            const finalTranscript = transcript.trim()
                            setTranscript('')
                            finalTranscriptRef.current = ''
                            setTimeout(() => {
                                handleSubmit(new Event('submit') as unknown as React.FormEvent, finalTranscript)
                            }, 100)
                        } else {
                            setTranscript('')
                            finalTranscriptRef.current = ''
                        }
                    }
                }
            }
        }, 1000)
    }, [isListening, microphoneMode, transcript])

    // Konuşma algılandığında zamanlayıcıyı sıfırla
    const resetSpeechTimeout = useCallback(() => {
        lastSpeechTimeRef.current = Date.now()
        if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current)
        }
        if (isListening) {
            startSpeechTimeout()
        }
    }, [isListening, startSpeechTimeout])

    // Konuşma zamanlayıcısını temizle
    const clearSpeechTimeout = () => {
        if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current)
            speechTimeoutRef.current = null
        }
    }

    // Seslendirme fonksiyonları
    const speakText = (text: string) => {
        if (speechMode === 'ai') {
            speakWithAI(text)
        } else {
            speakWithBrowser(text)
        }
    }

    const speakStreamingText = (text: string) => {
        if (!isSpeakerEnabled) return

        if (speechMode === 'ai') {
            streamingSpeechQueueRef.current.push(text)
            processStreamingSpeechQueue()
        } else {
            speakWithBrowser(text)
        }
    }

    const processStreamingSpeechQueue = async () => {
        if (isStreamingSpeechRef.current || streamingSpeechQueueRef.current.length === 0) return

        isStreamingSpeechRef.current = true

        while (streamingSpeechQueueRef.current.length > 0) {
            const text = streamingSpeechQueueRef.current.shift()
            if (text) {
                try {
                    await speakWithAI(text)
                } catch (error) {
                    console.error('Streaming speech error:', error)
                }
            }
        }

        isStreamingSpeechRef.current = false
    }

    const speakWithBrowser = (text: string) => {
        if (!speechSynthesisRef.current) return

        stopSpeaking()

        const utterance = new SpeechSynthesisUtterance(text)
        const detectedLang = detectLanguage(text)
        utterance.lang = detectedLang
        utterance.rate = 0.9
        utterance.pitch = 1.0
        utterance.volume = 1.0

        const voices = speechSynthesisRef.current.getVoices()
        let selectedVoice = null

        if (detectedLang === 'tr-TR') {
            selectedVoice = voices.find(voice =>
                voice.lang.startsWith('tr') ||
                voice.name.toLowerCase().includes('turkish') ||
                voice.name.toLowerCase().includes('türkçe')
            )
        } else if (detectedLang === 'en-US') {
            selectedVoice = voices.find(voice =>
                voice.lang.startsWith('en') ||
                voice.name.toLowerCase().includes('english')
            )
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice
        }

        utterance.onstart = () => {
            setIsSpeaking(true)
            currentUtteranceRef.current = utterance
        }

        utterance.onend = () => {
            setIsSpeaking(false)
            currentUtteranceRef.current = null
        }

        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error)
            setIsSpeaking(false)
            currentUtteranceRef.current = null
        }

        speechSynthesisRef.current.speak(utterance)
    }

    const speakWithAI = async (text: string) => {
        try {
            if (text.trim().length < 3) return

            setIsSpeaking(true)

            const response = await fetch('https://api.openai.com/v1/audio/speech', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'tts-1',
                    input: text,
                    voice: 'shimmer',
                    response_format: 'opus'
                })
            })

            if (!response.ok) {
                throw new Error(`OpenAI TTS API error: ${response.status}`)
            }

            const audioBlob = await response.blob()
            const audioUrl = URL.createObjectURL(audioBlob)
            const audio = new Audio(audioUrl)

            audio.style.display = 'none'
            document.body.appendChild(audio)

            return new Promise<void>((resolve, reject) => {
                audio.onended = () => {
                    setIsSpeaking(false)
                    URL.revokeObjectURL(audioUrl)
                    document.body.removeChild(audio)
                    resolve()
                }

                audio.onerror = () => {
                    setIsSpeaking(false)
                    URL.revokeObjectURL(audioUrl)
                    document.body.removeChild(audio)
                    console.error('Audio playback error')
                    reject(new Error('Audio playback failed'))
                }

                audio.play().catch(reject)
            })

        } catch (error) {
            console.error('OpenAI TTS Error:', error)
            setIsSpeaking(false)
            speakWithBrowser(text)
        }
    }

    const stopSpeaking = () => {
        if (speechSynthesisRef.current) {
            speechSynthesisRef.current.cancel()
        }

        const audioElements = document.querySelectorAll('audio')
        audioElements.forEach(audio => {
            audio.pause()
            audio.currentTime = 0
        })

        streamingSpeechQueueRef.current = []
        isStreamingSpeechRef.current = false

        setIsSpeaking(false)
        currentUtteranceRef.current = null
    }

    const replayLastResponse = () => {
        if (lastAiResponse) {
            if (isSpeaking) {
                stopSpeaking()
                setTimeout(() => {
                    speakText(lastAiResponse)
                }, 100)
            } else {
                speakText(lastAiResponse)
            }
        }
    }

    const transcribeWithAI = async (audioBlob: Blob): Promise<string> => {
        try {
            const formData = new FormData()
            formData.append('file', audioBlob, 'audio.webm')
            formData.append('model', 'whisper-1')
            formData.append('language', 'tr')

            const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`
                },
                body: formData
            })

            if (!response.ok) {
                throw new Error(`OpenAI Whisper API error: ${response.status}`)
            }

            const data = await response.json()
            return data.text || ''
        } catch (error) {
            console.error('OpenAI Whisper Error:', error)
            throw error
        }
    }

    const toggleMicrophone = () => {
        if (microphoneMode === 'ai') {
            if (isListening) {
                stopAIMicrophoneAndSend()
            } else {
                startAIMicrophone()
            }
        } else {
            if (!isSupported) {
                alert(t('workAssistant.errors.speechNotSupported'))
                return
            }

            const recognition = recognitionRef.current
            if (!recognition) return

            if (isListening) {
                recognition.stop()
                if (transcript.trim()) {
                    const finalTranscript = transcript.trim()
                    setTranscript('')
                    finalTranscriptRef.current = ''
                    setTimeout(() => {
                        handleSubmit(new Event('submit') as unknown as React.FormEvent, finalTranscript)
                    }, 100)
                } else {
                    setTranscript('')
                    finalTranscriptRef.current = ''
                }
            } else {
                try {
                    recognition.start()
                } catch (error) {
                    console.error('Mikrofon başlatılamadı:', error)
                    alert(t('workAssistant.errors.microphoneStartError'))
                }
            }
        }
    }

    const startAIMicrophone = () => {
        if (isListening) {
            stopAIMicrophone()
        } else {
            startAIMicrophoneRecording()
        }
    }

    const startAIMicrophoneRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            setIsListening(true)
            setTranscript(t('workAssistant.aiListening'))

            startSpeechTimeout()

            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            })

            aiMediaRecorderRef.current = mediaRecorder

            const chunks: Blob[] = []
            const recordingStartTime = Date.now()
            let interimText = ''

            const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition
            let interimRecognition: SpeechRecognition | null = null

            if (SpeechRecognitionAPI) {
                interimRecognition = new SpeechRecognitionAPI()
                if (interimRecognition) {
                    aiInterimRecognitionRef.current = interimRecognition

                    interimRecognition.continuous = true
                    interimRecognition.interimResults = true
                    interimRecognition.lang = 'tr-TR'
                    interimRecognition.maxAlternatives = 1

                    interimRecognition.onresult = (event: SpeechRecognitionEvent) => {
                        let interimTranscript = ''

                        for (let i = event.resultIndex; i < event.results.length; i++) {
                            const transcriptText = event.results[i][0].transcript
                            if (event.results[i].isFinal) {
                                interimText += transcriptText + ' '
                            } else {
                                interimTranscript += transcriptText
                            }
                        }

                        const currentTranscript = interimText + interimTranscript
                        setTranscript(currentTranscript)

                        if (currentTranscript.trim()) {
                            resetSpeechTimeout()
                        }
                    }

                    interimRecognition.onerror = () => {
                        // Interim recognition hatalarını sessizce yoksay
                    }

                    interimRecognition.start()
                }
            }

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data)
                }
            }

            mediaRecorder.onstop = async () => {
                try {
                    if (interimRecognition) {
                        interimRecognition.stop()
                    }

                    const audioBlob = new Blob(chunks, { type: 'audio/webm' })

                    const recordingDuration = Date.now() - recordingStartTime
                    if (recordingDuration < 500) {
                        setTranscript('')
                        setIsListening(false)
                        stream.getTracks().forEach(track => track.stop())
                        aiMediaRecorderRef.current = null
                        aiInterimRecognitionRef.current = null
                        return
                    }

                    const transcribedText = await transcribeWithAI(audioBlob)

                    if (transcribedText.trim()) {
                        setTranscript('')
                        setTimeout(() => {
                            handleSubmit(new Event('submit') as unknown as React.FormEvent, transcribedText.trim())
                        }, 100)
                    } else {
                        setTranscript('')
                        alert(t('workAssistant.errors.noSpeechDetected'))
                    }
                } catch (error) {
                    console.error('AI transcription error:', error)
                    setTranscript('')
                    alert(t('workAssistant.errors.aiTranscriptionError'))
                } finally {
                    setIsListening(false)
                    stream.getTracks().forEach(track => track.stop())
                    aiMediaRecorderRef.current = null
                    aiInterimRecognitionRef.current = null
                    clearSpeechTimeout()
                }
            }

            setTimeout(() => {
                if (mediaRecorder.state === 'recording') {
                    mediaRecorder.stop()
                }
            }, 10000)

            mediaRecorder.start()

        } catch (error) {
            console.error('AI microphone error:', error)
            setIsListening(false)
            setTranscript('')
            alert(t('workAssistant.errors.microphoneError'))
        }
    }

    const stopAIMicrophone = () => {
        setIsListening(false)
        setTranscript('')
        finalTranscriptRef.current = ''
        clearSpeechTimeout()
    }

    const stopAIMicrophoneAndSend = () => {
        setIsListening(false)

        if (aiMediaRecorderRef.current && aiMediaRecorderRef.current.state === 'recording') {
            aiMediaRecorderRef.current.stop()
        }

        if (aiInterimRecognitionRef.current) {
            aiInterimRecognitionRef.current.stop()
        }

        const currentTranscript = transcript.trim()

        if (currentTranscript) {
            setTranscript('')
            finalTranscriptRef.current = ''
            setTimeout(() => {
                handleSubmit(new Event('submit') as unknown as React.FormEvent, currentTranscript)
            }, 100)
        } else {
            setTranscript('')
            finalTranscriptRef.current = ''
        }

        aiMediaRecorderRef.current = null
        aiInterimRecognitionRef.current = null
        clearSpeechTimeout()
    }

    const saveSettings = () => {
        localStorage.setItem('ai-assistant-settings', JSON.stringify(settings))
        setShowSettings(false)
    }

    const resetSettings = () => {
        const defaultSettings = {
            model: 'gpt-4o-mini',
            systemMessage: 'Sen yardımcı bir AI asistanısın.',
            temperature: parseFloat(import.meta.env.VITE_OPENAI_TEMPERATURE || '0.7'),
            maxTokens: parseInt(import.meta.env.VITE_OPENAI_MAX_TOKENS || '1000')
        }
        setSettings(defaultSettings)
        localStorage.removeItem('ai-assistant-settings')
    }

    const toggleSidebar = useCallback(() => {
        setIsSidebarOpen(prev => !prev)
    }, [])

    const handleModeChange = (mode: string) => {
        setSelectedMode(mode)
        localStorage.setItem('ai-assistant-selected-mode', mode)
        setShowModeDropdown(false)

        // Yeni sohbet başlat - mesajları temizle
        setMessages([])
        setInputValue('')
        setIsLoading(false)
        setShowHistory(false)
        setIsSidebarOpen(false)
        setLastAiResponse('')
    }


    const startNewChat = () => {
        setMessages([])
        setInputValue('')
        setIsLoading(false)
        setShowHistory(false)
        setIsSidebarOpen(false)
        setLastAiResponse('')
    }

    const saveToHistory = (userMessage: string, aiResponse: string) => {
        const newHistoryItem: ChatHistory = {
            id: Date.now().toString(),
            userMessage,
            aiResponse,
            timestamp: new Date()
        }

        const updatedHistory = [newHistoryItem, ...chatHistory]
        setChatHistory(updatedHistory)
        localStorage.setItem('ai-assistant-history', JSON.stringify(updatedHistory))
    }

    const clearHistory = () => {
        setChatHistory([])
        localStorage.removeItem('ai-assistant-history')
    }

    const deleteHistoryItem = (id: string) => {
        const updatedHistory = chatHistory.filter(item => item.id !== id)
        setChatHistory(updatedHistory)
        localStorage.setItem('ai-assistant-history', JSON.stringify(updatedHistory))
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    useEffect(() => {
        adjustTextareaHeight()
    }, [inputValue])

    // Klavye kısayolları
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.ctrlKey && event.key === 'b') {
                event.preventDefault()
                toggleSidebar()
            }

            if (event.ctrlKey && event.key === 'm') {
                event.preventDefault()
                toggleMicrophone()
            }

            if (event.ctrlKey && event.key === 'k') {
                event.preventDefault()
                if (!isSpeakerEnabled) {
                    setIsSpeakerEnabled(true)
                } else {
                    setIsSpeakerEnabled(false)
                    stopSpeaking()
                }
            }

            if (event.ctrlKey && event.key === 'r') {
                event.preventDefault()
                replayLastResponse()
            }
        }

        window.addEventListener('keydown', handleKeyDown)

        return () => {
            window.removeEventListener('keydown', handleKeyDown)
        }
    }, [isListening, isSpeakerEnabled, transcript, isSupported, toggleSidebar])

    // Dropdown'ları dışarı tıklandığında kapat
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Element
            if (!target.closest('.speaker-dropdown-container')) {
                setShowSpeakerDropdown(false)
            }
            if (!target.closest('.microphone-dropdown-container')) {
                setShowMicrophoneDropdown(false)
            }
            if (!target.closest('.language-dropdown-container')) {
                setShowLanguageDropdown(false)
            }
        }

        if (showSpeakerDropdown || showMicrophoneDropdown || showLanguageDropdown) {
            document.addEventListener('mousedown', handleClickOutside)
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [showSpeakerDropdown, showMicrophoneDropdown, showLanguageDropdown])

    const formatMessageContent = (content: string) => {
        return content.split('\n').map((line, index) => (
            <React.Fragment key={index}>
                {line}
                {index < content.split('\n').length - 1 && <br />}
            </React.Fragment>
        ))
    }

    const handleSubmit = async (e: React.FormEvent, customMessage?: string) => {
        e.preventDefault()
        const messageToSend = customMessage || inputValue.trim() || transcript.trim()
        if (!messageToSend) return

        const checkResult = checkOpenAIConfig()
        if (!checkResult.isValid) {
            const errorMessage: Message = {
                id: Date.now().toString(),
                content: checkResult.error || 'OpenAI konfigürasyonu geçersiz.',
                isUser: false,
                timestamp: new Date()
            }
            setMessages([errorMessage])
            return
        }

        const userMessage: Message = {
            id: Date.now().toString(),
            content: messageToSend,
            isUser: true,
            timestamp: new Date()
        }

        setMessages([userMessage])
        setInputValue('')
        setTranscript('')
        finalTranscriptRef.current = ''
        setIsLoading(true)

        const aiMessageId = (Date.now() + 1).toString()
        const aiMessage: Message = {
            id: aiMessageId,
            content: '',
            isUser: false,
            timestamp: new Date()
        }
        setMessages(prev => [...prev, aiMessage])

        try {
            const config = getDefaultOpenAIConfig()
            const chatMessages: ChatMessage[] = [
                {
                    role: 'system',
                    content: settings.systemMessage
                },
                {
                    role: 'user',
                    content: messageToSend
                }
            ]

            let fullResponse = ''
            let sentenceBuffer = ''

            await callOpenAIStream(
                config,
                {
                    messages: chatMessages,
                    max_tokens: settings.maxTokens,
                    temperature: settings.temperature,
                    stream: true
                },
                (content: string) => {
                    fullResponse += content
                    sentenceBuffer += content

                    setMessages(prev => prev.map(msg =>
                        msg.id === aiMessageId
                            ? { ...msg, content: fullResponse }
                            : msg
                    ))

                    const sentenceEndings = ['.', '!', '?', '\n']
                    const hasSentenceEnd = sentenceEndings.some(ending => sentenceBuffer.includes(ending))

                    if (hasSentenceEnd && isSpeakerEnabled) {
                        const sentences = sentenceBuffer.split(/(?<=[.!?\n])/).filter(s => s.trim())

                        if (sentences.length > 1) {
                            const completedSentences = sentences.slice(0, -1).join('').trim()
                            if (completedSentences) {
                                speakStreamingText(completedSentences)
                            }
                            sentenceBuffer = sentences[sentences.length - 1]
                        }
                    }
                }
            )

            setLastAiResponse(fullResponse)

            if (isSpeakerEnabled && sentenceBuffer.trim()) {
                speakStreamingText(sentenceBuffer.trim())
            }

            saveToHistory(messageToSend, fullResponse)
        } catch (error) {
            console.error('OpenAI API Error:', error)

            let errorContent = t('workAssistant.errors.apiError')

            if (error instanceof Error) {
                if (error.message.includes('401')) {
                    errorContent = 'OpenAI API anahtarı geçersiz veya eksik. Lütfen .env dosyasında VITE_OPENAI_API_KEY değerini kontrol edin.'
                } else if (error.message.includes('429')) {
                    errorContent = 'API istek limiti aşıldı. Lütfen bir süre bekleyip tekrar deneyin.'
                } else if (error.message.includes('500')) {
                    errorContent = 'OpenAI sunucu hatası. Lütfen daha sonra tekrar deneyin.'
                } else if (error.message.includes('network')) {
                    errorContent = 'Ağ bağlantı hatası. İnternet bağlantınızı kontrol edin.'
                } else {
                    errorContent = `Hata: ${error.message}`
                }
            }

            const errorMessage: Message = {
                id: aiMessageId,
                content: errorContent,
                isUser: false,
                timestamp: new Date()
            }
            setMessages(prev => prev.map(msg =>
                msg.id === aiMessageId ? errorMessage : msg
            ))

            saveToHistory(messageToSend, errorContent)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="app">
            {/* Header */}
            <header className="header">
                <div className="header-left">
                    <div
                        className={`menu-icon ${isSidebarOpen ? 'open' : ''}`}
                        onClick={toggleSidebar}
                        title={isSidebarOpen ? t('workAssistant.menuClose') : t('workAssistant.menuOpen')}
                    >
                        ☰
                    </div>

                    {/* Mod seçici */}
                    <div className="mode-dropdown-container">
                        <button
                            className="mode-button"
                            onClick={() => setShowModeDropdown(!showModeDropdown)}
                            title={t('modes.title')}
                        >
                            🎯 Botyum Modlar
                        </button>

                        {showModeDropdown && (
                            <div className="mode-dropdown">
                                <div className="dropdown-item" onClick={() => handleModeChange('ai')}>
                                    <span>{t('modes.ai')}</span>
                                    {selectedMode === 'ai' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('articles')}>
                                    <span>{t('modes.articles')}</span>
                                    {selectedMode === 'articles' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('basics')}>
                                    <span>{t('modes.basics')}</span>
                                    {selectedMode === 'basics' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('camera')}>
                                    <span>{t('modes.camera')}</span>
                                    {selectedMode === 'camera' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('contacts')}>
                                    <span>{t('modes.contacts')}</span>
                                    {selectedMode === 'contacts' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('discounts')}>
                                    <span>{t('modes.discounts')}</span>
                                    {selectedMode === 'discounts' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('edevlet')}>
                                    <span>{t('modes.edevlet')}</span>
                                    {selectedMode === 'edevlet' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('emails')}>
                                    <span>{t('modes.emails')}</span>
                                    {selectedMode === 'emails' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('files')}>
                                    <span>{t('modes.files')}</span>
                                    {selectedMode === 'files' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('financial')}>
                                    <span>{t('modes.financial')}</span>
                                    {selectedMode === 'financial' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('food')}>
                                    <span>{t('modes.food')}</span>
                                    {selectedMode === 'food' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('market')}>
                                    <span>{t('modes.market')}</span>
                                    {selectedMode === 'market' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('media')}>
                                    <span>{t('modes.media')}</span>
                                    {selectedMode === 'media' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('news')}>
                                    <span>{t('modes.news')}</span>
                                    {selectedMode === 'news' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('office')}>
                                    <span>{t('modes.office')}</span>
                                    {selectedMode === 'office' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('places')}>
                                    <span>{t('modes.places')}</span>
                                    {selectedMode === 'places' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('prayers')}>
                                    <span>{t('modes.prayers')}</span>
                                    {selectedMode === 'prayers' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('pricematic')}>
                                    <span>{t('modes.pricematic')}</span>
                                    {selectedMode === 'pricematic' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('search')}>
                                    <span>{t('modes.search')}</span>
                                    {selectedMode === 'search' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('services')}>
                                    <span>{t('modes.services')}</span>
                                    {selectedMode === 'services' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('social')}>
                                    <span>{t('modes.social')}</span>
                                    {selectedMode === 'social' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('translator')}>
                                    <span>{t('modes.translator')}</span>
                                    {selectedMode === 'translator' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('transport')}>
                                    <span>{t('modes.transport')}</span>
                                    {selectedMode === 'transport' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('travel')}>
                                    <span>{t('modes.travel')}</span>
                                    {selectedMode === 'travel' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('visual')}>
                                    <span>{t('modes.visual')}</span>
                                    {selectedMode === 'visual' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('whatsapp')}>
                                    <span>{t('modes.whatsapp')}</span>
                                    {selectedMode === 'whatsapp' && <span className="check">✓</span>}
                                </div>
                                <div className="dropdown-item" onClick={() => handleModeChange('work')}>
                                    <span>{t('modes.work')}</span>
                                    {selectedMode === 'work' && <span className="check">✓</span>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div className="header-center">
                    <span className="app-title">{t('workAssistant.title')}</span>
                </div>
                <div className="header-right">
                    {/* Dil seçici */}
                    <div className="language-dropdown-container">
                        <button
                            className="language-button"
                            onClick={() => setShowLanguageDropdown(!showLanguageDropdown)}
                            title={t('language.title')}
                        >
                            🌐 {currentLanguage.toUpperCase()}
                        </button>

                        {showLanguageDropdown && (
                            <div className="language-dropdown">
                                <div
                                    className="dropdown-item"
                                    onClick={() => {
                                        changeLanguage('tr')
                                        setShowLanguageDropdown(false)
                                    }}
                                >
                                    <span>🇹🇷 TR</span>
                                    {currentLanguage === 'tr' && <span className="check">✓</span>}
                                </div>
                                <div
                                    className="dropdown-item"
                                    onClick={() => {
                                        changeLanguage('en')
                                        setShowLanguageDropdown(false)
                                    }}
                                >
                                    <span>🇺🇸 EN</span>
                                    {currentLanguage === 'en' && <span className="check">✓</span>}
                                </div>
                            </div>
                        )}
                    </div>

                    <button className="settings-button" onClick={() => setShowSettings(true)}>
                        <span className="settings-icon">⚙</span>
                        <span className="settings-text">{t('workAssistant.chatSettings')}</span>
                    </button>
                </div>
            </header>

            <div className="main-container">
                {/* Sidebar */}
                <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
                    <div className="sidebar-content">
                        <div className="sidebar-section">
                            <button className="sidebar-button" onClick={startNewChat}>
                                <span className="icon">✏</span>
                                {t('workAssistant.newChat')}
                            </button>
                            <button className="sidebar-button" onClick={() => setShowHistory(true)}>
                                <span className="icon">📋</span>
                                {t('workAssistant.chatHistory')}
                            </button>
                        </div>
                    </div>
                    {isSidebarOpen && (
                        <div
                            className="sidebar-overlay"
                            onClick={() => setIsSidebarOpen(false)}
                        />
                    )}
                </aside>

                {/* Main Content */}
                <main className="main-content">
                    <div className="chat-container">
                        {messages.length === 0 ? (
                            <div className="welcome-message">
                                <h1>Merhaba ben {t(`modes.${selectedMode}` as any)} asistanın. Sana nasıl yardımcı olabilirim?</h1>
                            </div>
                        ) : (
                            <div className="messages">
                                {messages.map((message) => (
                                    <div
                                        key={message.id}
                                        className={`message ${message.isUser ? 'user-message' : 'ai-message'}`}
                                    >
                                        <div className="message-content">
                                            {formatMessageContent(message.content)}
                                        </div>
                                    </div>
                                ))}
                                {isLoading && (
                                    <div className="message ai-message">
                                        <div className="message-content">
                                            <div className="typing-indicator">
                                                <span></span>
                                                <span></span>
                                                <span></span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="input-container">
                        <form onSubmit={handleSubmit} className="input-form">
                            <div className={`input-wrapper ${isListening ? 'listening' : ''}`}>
                                <div className="input-field-container">
                                    <textarea
                                        ref={textareaRef}
                                        value={isListening ? (transcript || t('workAssistant.listening')) : (inputValue || transcript)}
                                        onChange={(e) => {
                                            setInputValue(e.target.value)
                                            adjustTextareaHeight()
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && e.shiftKey) {
                                                e.preventDefault()
                                                const cursorPosition = e.currentTarget.selectionStart
                                                const textBefore = inputValue.slice(0, cursorPosition)
                                                const textAfter = inputValue.slice(cursorPosition)
                                                const newValue = textBefore + '\n' + textAfter
                                                setInputValue(newValue)

                                                setTimeout(() => {
                                                    e.currentTarget.setSelectionRange(cursorPosition + 1, cursorPosition + 1)
                                                    adjustTextareaHeight()
                                                }, 0)
                                            } else if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault()
                                                handleSubmit(e as unknown as React.FormEvent)
                                            }
                                        }}
                                        placeholder={t('workAssistant.placeholder')}
                                        className="input-field"
                                        disabled={isLoading || isListening}
                                        rows={1}
                                        style={{
                                            resize: 'none',
                                            minHeight: '40px',
                                            maxHeight: '120px',
                                            overflowY: 'auto'
                                        }}
                                    />
                                </div>

                                <div className="input-right">
                                    <button
                                        type="submit"
                                        className={`input-button send-button ${(inputValue.trim() || transcript.trim()) ? 'active' : ''}`}
                                        disabled={isLoading || isListening || (!inputValue.trim() && !transcript.trim())}
                                        title={t('workAssistant.sendMessage')}
                                    >
                                        <span className="icon">➤</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`input-button microphone-button ${isListening ? 'listening' : ''} ${!isSupported ? 'disabled' : ''}`}
                                        onClick={toggleMicrophone}
                                        disabled={!isSupported || isLoading}
                                        title={isListening ? t('workAssistant.microphoneOff') : t('workAssistant.microphoneOn')}
                                    >
                                        <span className="icon">{isListening ? "⏹️" : "🎤"}</span>
                                    </button>

                                    <div className="microphone-dropdown-container">
                                        <button
                                            type="button"
                                            className="input-button dropdown-button"
                                            onClick={() => setShowMicrophoneDropdown(!showMicrophoneDropdown)}
                                            disabled={isLoading}
                                            title={t('workAssistant.microphoneSettings')}
                                        >
                                            <span className="dropdown-arrow">⋮</span>
                                        </button>

                                        {showMicrophoneDropdown && (
                                            <div className="microphone-dropdown">
                                                <div className="dropdown-item" onClick={() => {
                                                    setMicrophoneMode('browser')
                                                    localStorage.setItem('ai-assistant-microphone-mode', 'browser')
                                                }}>
                                                    <span>{t('workAssistant.microphone.deviceMode')}</span>
                                                    {microphoneMode === 'browser' && <span className="check">✓</span>}
                                                </div>
                                                <div className="dropdown-item" onClick={() => {
                                                    setMicrophoneMode('ai')
                                                    localStorage.setItem('ai-assistant-microphone-mode', 'ai')
                                                }}>
                                                    <span>{t('workAssistant.microphone.aiMode')}</span>
                                                    {microphoneMode === 'ai' && <span className="check">✓</span>}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className={`input-button speaker-button ${isSpeakerEnabled ? 'enabled' : ''} ${isSpeaking ? 'speaking' : ''}`}
                                        onClick={() => {
                                            if (isSpeakerEnabled) {
                                                setIsSpeakerEnabled(false)
                                                stopSpeaking()
                                            } else {
                                                setIsSpeakerEnabled(true)
                                            }
                                        }}
                                        disabled={isLoading}
                                        title={isSpeakerEnabled ? t('workAssistant.speakerOff') : t('workAssistant.speakerOn')}
                                    >
                                        <span className="icon">
                                            {isSpeaking ? "🔊" : (isSpeakerEnabled ? "🔊" : "🔇")}
                                        </span>
                                    </button>

                                    <div className="speaker-dropdown-container">
                                        <button
                                            type="button"
                                            className="input-button dropdown-button"
                                            onClick={() => setShowSpeakerDropdown(!showSpeakerDropdown)}
                                            disabled={isLoading}
                                            title={t('workAssistant.speakerSettings')}
                                        >
                                            <span className="dropdown-arrow">⋮</span>
                                        </button>

                                        {showSpeakerDropdown && (
                                            <div className="speaker-dropdown">
                                                <div className="dropdown-item" onClick={() => {
                                                    setSpeechMode('browser')
                                                    localStorage.setItem('ai-assistant-speech-mode', 'browser')
                                                }}>
                                                    <span>{t('workAssistant.speaker.deviceMode')}</span>
                                                    {speechMode === 'browser' && <span className="check">✓</span>}
                                                </div>
                                                <div className="dropdown-item" onClick={() => {
                                                    setSpeechMode('ai')
                                                    localStorage.setItem('ai-assistant-speech-mode', 'ai')
                                                }}>
                                                    <span>{t('workAssistant.speaker.aiMode')}</span>
                                                    {speechMode === 'ai' && <span className="check">✓</span>}
                                                </div>
                                            </div>
                                        )}
                                    </div>


                                    {!isSpeakerEnabled && lastAiResponse && (
                                        <button
                                            type="button"
                                            className={`input-button replay-button ${isSpeaking ? 'speaking' : ''}`}
                                            onClick={replayLastResponse}
                                            disabled={isLoading || isListening}
                                            title={t('workAssistant.replayLastResponse')}
                                        >
                                            <span className="icon">🔁</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </form>
                    </div>
                </main>
            </div>

            {/* Settings Modal */}
            {showSettings && (
                <div className="modal-overlay" onClick={() => setShowSettings(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{t('workAssistant.settings.title')}</h2>
                            <button
                                className="modal-close"
                                onClick={() => setShowSettings(false)}
                            >
                                ✕
                            </button>
                        </div>

                        <div className="modal-body">
                            {/* API Key Status */}
                            <div className="setting-group">
                                <label>OpenAI API Durumu:</label>
                                <div className="api-status">
                                    {(() => {
                                        const checkResult = checkOpenAIConfig()
                                        if (!checkResult.isValid) {
                                            return (
                                                <div className="api-status-error">
                                                    <span className="status-icon">❌</span>
                                                    <span>OpenAI konfigürasyonu geçersiz</span>
                                                    <div className="api-help">
                                                        <p>Lütfen .env dosyası oluşturun ve şu satırı ekleyin:</p>
                                                        <code>VITE_OPENAI_API_KEY=your-openai-api-key-here</code>
                                                    </div>
                                                </div>
                                            )
                                        } else {
                                            return (
                                                <div className="api-status-success">
                                                    <span className="status-icon">✅</span>
                                                    <span>OpenAI yapılandırıldı</span>
                                                </div>
                                            )
                                        }
                                    })()}
                                </div>
                            </div>

                            <div className="setting-group">
                                <label htmlFor="model">{t('workAssistant.settings.model')}:</label>
                                <select
                                    id="model"
                                    value={settings.model}
                                    onChange={(e) => setSettings(prev => ({ ...prev, model: e.target.value }))}
                                >
                                    <option value="gpt-4o-mini">GPT-4o Mini</option>
                                    <option value="gpt-4o">GPT-4o</option>
                                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                                </select>
                            </div>

                            <div className="setting-group">
                                <label htmlFor="systemMessage">{t('workAssistant.settings.systemMessage')}:</label>
                                <textarea
                                    id="systemMessage"
                                    value={settings.systemMessage}
                                    onChange={(e) => setSettings(prev => ({ ...prev, systemMessage: e.target.value }))}
                                    placeholder={t('workAssistant.settings.systemMessagePlaceholder')}
                                    rows={3}
                                />
                            </div>

                            <div className="setting-group">
                                <label htmlFor="temperature">{t('workAssistant.settings.temperature')}:</label>
                                <input
                                    id="temperature"
                                    type="number"
                                    min="0"
                                    max="2"
                                    step="0.1"
                                    value={settings.temperature}
                                    onChange={(e) => {
                                        const value = parseFloat(e.target.value);
                                        if (!isNaN(value) && value >= 0 && value <= 2) {
                                            setSettings(prev => ({ ...prev, temperature: value }));
                                        }
                                    }}
                                    className="setting-number-input"
                                    placeholder="0.0 - 2.0"
                                />
                                <div className="setting-description">
                                    {t('workAssistant.settings.temperatureDescription')}
                                </div>
                            </div>

                            <div className="setting-group">
                                <label htmlFor="maxTokens">{t('workAssistant.settings.maxTokens')}:</label>
                                <input
                                    id="maxTokens"
                                    type="number"
                                    min="100"
                                    max="4000"
                                    step="100"
                                    value={settings.maxTokens}
                                    onChange={(e) => {
                                        const value = parseInt(e.target.value);
                                        if (!isNaN(value) && value >= 100 && value <= 4000) {
                                            setSettings(prev => ({ ...prev, maxTokens: value }));
                                        }
                                    }}
                                    className="setting-number-input"
                                    placeholder="100 - 4000"
                                />
                                <div className="setting-description">
                                    {t('workAssistant.settings.maxTokensDescription')}
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button
                                className="modal-button danger"
                                onClick={resetSettings}
                            >
                                {t('workAssistant.settings.reset')}
                            </button>
                            <button
                                className="modal-button secondary"
                                onClick={() => setShowSettings(false)}
                            >
                                {t('workAssistant.settings.cancel')}
                            </button>
                            <button
                                className="modal-button primary"
                                onClick={saveSettings}
                            >
                                {t('workAssistant.settings.save')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Chat History Modal */}
            {showHistory && (
                <div className="modal-overlay" onClick={() => setShowHistory(false)}>
                    <div className="modal-content history-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{t('workAssistant.history.title')}</h2>
                            <div className="modal-header-actions">
                                <button
                                    className="modal-button danger small"
                                    onClick={clearHistory}
                                    title={t('workAssistant.history.clearAll')}
                                >
                                    🗑️ {t('workAssistant.history.clear')}
                                </button>
                                <button
                                    className="modal-close"
                                    onClick={() => setShowHistory(false)}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        <div className="modal-body history-body">
                            {chatHistory.length === 0 ? (
                                <div className="empty-history">
                                    <span className="empty-icon">📋</span>
                                    <p>{t('workAssistant.history.empty')}</p>
                                    <p className="empty-description">{t('workAssistant.history.emptyDescription')}</p>
                                </div>
                            ) : (
                                <div className="history-list">
                                    {chatHistory.map((item) => (
                                        <div key={item.id} className="history-item">
                                            <div className="history-header">
                                                <div className="history-timestamp">
                                                    {item.timestamp.toLocaleDateString('tr-TR')} - {item.timestamp.toLocaleTimeString('tr-TR')}
                                                </div>
                                                <button
                                                    className="history-delete-button"
                                                    onClick={() => deleteHistoryItem(item.id)}
                                                    title={t('workAssistant.history.delete')}
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                            <div className="history-content">
                                                <div className="history-question">
                                                    <span className="history-label">{t('workAssistant.history.question')}</span>
                                                    <div className="history-text">{formatMessageContent(item.userMessage)}</div>
                                                </div>
                                                <div className="history-answer">
                                                    <span className="history-label">{t('workAssistant.history.answer')}</span>
                                                    <div className="history-text">{formatMessageContent(item.aiResponse)}</div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default WorkAssistant
