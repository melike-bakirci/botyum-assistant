# Dijital Asistan - AI İş Asistanı

Modern, AI destekli dijital asistan uygulaması. OpenAI API entegrasyonu ile akıllı sohbet, ses tanıma ve text-to-speech özellikleri sunar.

## 🚀 Özellikler

- **🤖 AI Sohbet**: OpenAI GPT-4o Mini / GPT-4o ile akıllı sohbet
- **🎤 Ses Tanıma**: Mikrofon ile konuşarak mesaj gönderme
  - Browser tabanlı Web Speech API
  - OpenAI Whisper ile gelişmiş ses tanıma
- **🔊 Text-to-Speech**: AI yanıtlarını sesli dinleme
  - Browser tabanlı seslendirme
  - OpenAI TTS ile doğal ses
- **🌐 Çoklu Dil**: Türkçe ve İngilizce desteği
- **📜 Sohbet Geçmişi**: LocalStorage'da saklanan geçmiş
- **⚙️ Ayarlar**: Model seçimi, temperature, max tokens ayarları
- **🎨 Karanlık Tema**: Modern ChatGPT benzeri tasarım
- **📱 Responsive**: Mobil uyumlu tasarım

## 📦 Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. `.env.example` dosyasını `.env` olarak kopyalayın ve API anahtarınızı ekleyin:
```bash
cp .env.example .env
```

3. `.env` dosyasını düzenleyin:
```env
VITE_OPENAI_API_KEY=your-openai-api-key-here
```

4. Uygulamayı başlatın:
```bash
npm run dev
```

## 🔧 Gereksinimler

- Node.js 18+
- OpenAI API erişimi (https://platform.openai.com)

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
│   │   └── openAIService.ts     # OpenAI API servisi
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
- **OpenAI API** - AI chat completion (GPT-4o, GPT-4o Mini)
- **OpenAI Whisper** - Speech-to-text
- **OpenAI TTS** - Text-to-speech
- **Web Speech API** - Browser tabanlı ses tanıma

## 🔑 OpenAI API Anahtarı Alma

1. https://platform.openai.com adresine gidin
2. Hesap oluşturun veya giriş yapın
3. API Keys bölümünden yeni bir anahtar oluşturun
4. Anahtarı `.env` dosyasına ekleyin

## 📄 Lisans

Bu proje özel kullanım içindir.

---

Developed with ❤️ using AI assistance
