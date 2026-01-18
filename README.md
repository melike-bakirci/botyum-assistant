# Botyum Assistant - AI Dijital Asistan

Modern, yapay zeka destekli dijital asistan uygulaması. OpenAI API entegrasyonu ile akıllı sohbet, gelişmiş ses tanıma ve text-to-speech özellikleri sunar.

## ✨ Özellikler

### 🤖 Yapay Zeka Sohbet
- **OpenAI GPT Modelleri**: GPT-4o, GPT-4o Mini, GPT-4 Turbo ve GPT-3.5 Turbo desteği
- **Streaming Yanıtlar**: Gerçek zamanlı, akıcı yanıt akışı
- **Özelleştirilebilir Sistem Mesajları**: AI asistanının davranışını özelleştirme
- **Gelişmiş Parametreler**: Temperature ve max tokens ayarları

### 🎤 Ses Tanıma (Speech-to-Text)
- **İki Mod Desteği**:
  - **Browser Tabanlı**: Web Speech API ile hızlı, yerel ses tanıma
  - **AI Tabanlı**: OpenAI Whisper ile profesyonel kalitede transkripsiyon
- **Otomatik Dil Algılama**: Türkçe ve İngilizce otomatik tespit
- **Gerçek Zamanlı Transkripsiyon**: Konuşurken anlık metin dönüşümü

### 🔊 Text-to-Speech (Metin Okuma)
- **İki Mod Desteği**:
  - **Browser Tabanlı**: Yerleşik tarayıcı seslendirme
  - **AI Tabanlı**: OpenAI TTS ile doğal, profesyonel ses
- **Streaming Seslendirme**: AI yanıtları gelirken eş zamanlı okuma
- **Son Yanıtı Tekrar Dinleme**: Ctrl+R ile son cevabı yeniden oynatma

### 🌐 Çoklu Dil Desteği
- **Türkçe** ve **İngilizce** arayüz
- Otomatik dil algılama ve uygun ses profili seçimi
- i18next ile profesyonel yerelleştirme

### 📜 Sohbet Geçmişi
- LocalStorage ile kalıcı sohbet kayıtları
- Geçmiş sohbetleri görüntüleme ve silme
- Soru-cevap çiftleri halinde düzenli saklama
- Tek tek veya toplu silme özellikleri

### ⚙️ Gelişmiş Ayarlar
- **Model Seçimi**: GPT-4o, GPT-4o Mini, GPT-4 Turbo, GPT-3.5 Turbo
- **Temperature Ayarı**: 0.0 - 2.0 arası yaratıcılık kontrolü
- **Max Tokens**: Yanıt uzunluğu sınırlaması
- **Sistem Mesajı**: AI davranışını özelleştirme
- **Mikrofon/Hoparlör Modu**: Browser veya AI tabanlı seçim

### 🎨 Modern Kullanıcı Arayüzü
- **ChatGPT Benzeri Tasarım**: Profesyonel, karanlık tema
- **Responsive**: Mobil, tablet ve masaüstü uyumlu
- **Yan Menü**: Geçmiş ve ayarlar için kolay erişim
- **Otomatik Scroll**: Yeni mesajlara otomatik kaydırma
- **Dinamik Textarea**: Mesaj uzunluğuna göre genişleyen giriş alanı

### ⌨️ Klavye Kısayolları
- `Ctrl + B`: Menüyü aç/kapat
- `Ctrl + M`: Mikrofonu aç/kapat
- `Ctrl + K`: Hoparlörü aç/kapat
- `Ctrl + R`: Son cevabı tekrar dinle
- `Enter`: Mesaj gönder
- `Shift + Enter`: Yeni satır ekle

## 📦 Kurulum

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Yapılandırın
`.env.example` dosyasını `.env` olarak kopyalayın:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**
```bash
cp .env.example .env
```

### 3. OpenAI API Anahtarını Ekleyin
`.env` dosyasını düzenleyin ve API anahtarınızı ekleyin:

```env
# ZORUNLU: OpenAI API Anahtarı
VITE_OPENAI_API_KEY=sk-your-actual-api-key-here

# OPSİYONEL: Model ve Parametreler (varsayılan değerler kullanılır)
VITE_OPENAI_MODEL=gpt-4o-mini
VITE_OPENAI_TEMPERATURE=0.7
VITE_OPENAI_MAX_TOKENS=1000
```

### 4. Uygulamayı Başlatın
```bash
npm run dev
```

Uygulama varsayılan olarak `http://localhost:5173` adresinde çalışacaktır.

## 🔧 Gereksinimler

- **Node.js**: 18.0.0 veya üzeri
- **npm**: 9.0.0 veya üzeri
- **OpenAI API Anahtarı**: [platform.openai.com](https://platform.openai.com) üzerinden alınabilir
- **Modern Tarayıcı**: Chrome, Firefox, Safari veya Edge (güncel sürüm)

## 🔑 OpenAI API Anahtarı Nasıl Alınır?

1. [https://platform.openai.com](https://platform.openai.com) adresine gidin
2. Hesap oluşturun veya mevcut hesabınızla giriş yapın
3. Sağ üst köşedeki profil menüsünden **"API Keys"** seçeneğine tıklayın
4. **"Create new secret key"** butonuna tıklayın
5. Anahtarınıza bir isim verin ve **"Create secret key"** butonuna tıklayın
6. Oluşturulan anahtarı kopyalayın (bu anahtarı bir daha göremezsiniz!)
7. Anahtarı `.env` dosyasındaki `VITE_OPENAI_API_KEY` değişkenine yapıştırın

**⚠️ Güvenlik Uyarısı**: API anahtarınızı asla GitHub'a yüklemeyin veya herkese açık paylaşmayın!

## 📁 Proje Yapısı

```
botyum-assistant/
├── src/
│   ├── components/
│   │   ├── WorkAssistant.tsx      # Ana asistan bileşeni
│   │   └── WorkAssistant.css      # Asistan stilleri
│   ├── contexts/
│   │   └── LanguageContext.tsx    # Dil yönetimi context
│   ├── services/
│   │   └── openAIService.ts       # OpenAI API servisi
│   ├── locales/
│   │   ├── tr.json                # Türkçe çeviriler
│   │   └── en.json                # İngilizce çeviriler
│   ├── App.tsx                    # Ana uygulama bileşeni
│   ├── main.tsx                   # Uygulama giriş noktası
│   ├── i18n.ts                    # i18next konfigürasyonu
│   ├── index.css                  # Global stiller
│   └── vite-env.d.ts              # TypeScript tip tanımları
├── .env.example                   # Örnek ortam değişkenleri
├── .gitignore                     # Git ignore kuralları
├── index.html                     # HTML şablonu
├── package.json                   # Proje bağımlılıkları
├── tsconfig.json                  # TypeScript konfigürasyonu
├── vite.config.ts                 # Vite konfigürasyonu
├── LICENSE                        # Lisans dosyası
└── README.md                      # Bu dosya
```

## 🛠️ Teknoloji Stack

### Frontend Framework
- **React 18.2.0** - Modern UI kütüphanesi
- **TypeScript 5.2.2** - Tip güvenliği ve geliştirici deneyimi
- **Vite 5.0.8** - Hızlı build tool ve dev server

### Yerelleştirme
- **i18next 24.2.3** - Uluslararasılaştırma framework
- **react-i18next 15.4.0** - React entegrasyonu

### API Entegrasyonları
- **OpenAI API** - AI sohbet, ses tanıma ve TTS
  - Chat Completions (GPT-4o, GPT-4o Mini, GPT-4 Turbo, GPT-3.5 Turbo)
  - Whisper API (Speech-to-Text)
  - TTS API (Text-to-Speech)
  - Streaming desteği

### Browser API'leri
- **Web Speech API** - Browser tabanlı ses tanıma
- **SpeechSynthesis API** - Browser tabanlı metin okuma
- **LocalStorage API** - Sohbet geçmişi saklama

## 🎯 Kullanım Senaryoları

### 1. Metin Tabanlı Sohbet
- Mesaj kutusuna sorunuzu yazın
- Enter tuşuna basın veya gönder butonuna tıklayın
- AI yanıtı streaming olarak görüntüleyin

### 2. Sesli Sohbet
- Mikrofon butonuna tıklayın veya `Ctrl + M` tuşlarına basın
- Sorunuzu sesli olarak sorun
- Konuşma bittiğinde otomatik olarak AI'ya gönderilir
- Hoparlör açıksa yanıt sesli olarak okunur

### 3. Ayarları Özelleştirme
- Menü butonuna tıklayın veya `Ctrl + B` tuşlarına basın
- "Sohbet Ayarları" sekmesine gidin
- Model, temperature, max tokens ve sistem mesajını ayarlayın
- "Kaydet" butonuna tıklayın

### 4. Geçmiş Sohbetleri Görüntüleme
- Menü butonuna tıklayın
- "Sohbet Geçmişi" sekmesinde tüm geçmiş sohbetleri görün
- İstenmeyen kayıtları silebilir veya tümünü temizleyebilirsiniz

## 🔒 Güvenlik ve Gizlilik

- **API Anahtarı Güvenliği**: API anahtarınız sadece `.env` dosyasında saklanır ve asla Git'e commit edilmez
- **Yerel Veri Saklama**: Sohbet geçmişi sadece tarayıcınızın LocalStorage'ında saklanır
- **Şifrelenmemiş İletişim**: OpenAI API ile HTTPS üzerinden güvenli iletişim
- **Veri Paylaşımı**: Hiçbir veri üçüncü taraflarla paylaşılmaz


## 👥 Katkıda Bulunma

1. Bu depoyu fork edin
2. Yeni bir branch oluşturun (`git checkout -b feature/yeni-ozellik`)
3. Değişikliklerinizi commit edin (`git commit -am 'Yeni özellik eklendi'`)
4. Branch'inizi push edin (`git push origin feature/yeni-ozellik`)
5. Pull Request açın

## 📄 Lisans

Bu proje **PolyForm Noncommercial License 1.0.0** altında lisanslanmıştır.

- ✅ Kişisel kullanım
- ✅ Eğitim amaçlı kullanım
- ✅ Araştırma ve deney
- ❌ Ticari kullanım (izin gerektirir)

Detaylar için [LICENSE](LICENSE) dosyasına bakabilirsiniz.

## ⚠️ Yasal Bilgilendirme

> "Bu proje, **Prodyum Teknoloji LTD.** şirketi bünyesinde çalıştığım süre içerisinde geliştirdiğim bir çalışmadır. Şirketin onayı ve rızası dahilinde portfolyo ve açık kaynak paylaşımı amacıyla yayınlanmıştır. Ticari amaçla kullanımı, kopyalanması veya ticari bir ürüne entegre edilmesi için şirket ile iletişime geçilmesi gerekmektedir."

## 📞 İletişim

**PRODYUM BİLİŞİM YAZILIM TEKNOLOJİLERİ VE SANAT ÜRÜNLERİ  
DANIŞMANLIK EĞİTİM SANAYİ TİCARET LİMİTED ŞİRKETİ**

📧 E-posta: [info@prodyum.com](mailto:info@prodyum.com)

---

<div align="center">
  <sub>Developed with ❤️ by Prodyum</sub>
</div>