# Dijital Asistan - AI İş Asistanı

Modern, AI destekli dijital asistan uygulaması. Azure OpenAI entegrasyonu ile akıllı sohbet, ses tanıma ve text-to-speech özellikleri sunar.

## 🚀 Özellikler

- **🤖 AI Sohbet**: Azure OpenAI GPT-4.1 Mini ile akıllı sohbet
- **🎤 Ses Tanıma**: Mikrofon ile konuşarak mesaj gönderme
  - Browser tabanlı Web Speech API
  - OpenAI Whisper ile gelişmiş ses tanıma
- **🔊 Text-to-Speech**: AI yanıtlarını sesli dinleme
  - Browser tabanlı seslendirme
  - OpenAI TTS ile doğal ses
- **🌐 Çoklu Dil**: Türkçe ve İngilizce desteği
- **📜 Sohbet Geçmişi**: Önceki konuşmaları görüntüleme ve yönetme
- **⚙️ Özelleştirilebilir Ayarlar**: Model, temperature, max tokens ayarları
- **🎨 Modern UI**: Karanlık tema, responsive tasarım

## 📦 Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. `.env.example` dosyasını `.env` olarak kopyalayın ve API anahtarlarınızı ekleyin:
```bash
cp .env.example .env
```

3. `.env` dosyasını düzenleyin:
```env
VITE_AZ_GPT41MINI_API_KEY=your-azure-openai-api-key
VITE_AZ_GPT41MINI_API_ENDPOINT=your-azure-endpoint
VITE_OPENAI_API_KEY=your-openai-api-key
```

4. Uygulamayı başlatın:
```bash
npm run dev
```

## 🔧 Gereksinimler

- Node.js 18+
- Azure OpenAI API erişimi
- OpenAI API erişimi (TTS ve Whisper için, opsiyonel)

## ⌨️ Klavye Kısayolları

| Kısayol | İşlev |
|---------|-------|
| `Ctrl + B` | Menüyü aç/kapat |
| `Ctrl + M` | Mikrofonu aç/kapat |
| `Ctrl + K` | Hoparlörü aç/kapat |
| `Ctrl + R` | Son cevabı tekrar dinle |
| `Enter` | Mesaj gönder |
| `Shift + Enter` | Yeni satır |

## 📁 Proje Yapısı

```
digital-assistant/
├── src/
│   ├── components/
│   │   ├── WorkAssistant.tsx    # Ana bileşen
│   │   └── WorkAssistant.css    # Stiller
│   ├── contexts/
│   │   └── LanguageContext.tsx  # Dil yönetimi
│   ├── services/
│   │   └── azureOpenAIService.ts # API servisi
│   ├── locales/
│   │   ├── tr.json              # Türkçe çeviriler
│   │   └── en.json              # İngilizce çeviriler
│   ├── App.tsx
│   ├── main.tsx
│   ├── i18n.ts                  # i18next konfigürasyonu
│   └── index.css
├── .env.example
├── package.json
└── README.md
```

## 🛠️ Teknolojiler

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **i18next** - Internationalization
- **Azure OpenAI** - AI chat completion
- **OpenAI Whisper** - Speech-to-text
- **OpenAI TTS** - Text-to-speech
- **Web Speech API** - Browser tabanlı ses tanıma

## 📄 Lisans

Bu proje özel kullanım içindir.

---

Developed with ❤️ using AI assistance
