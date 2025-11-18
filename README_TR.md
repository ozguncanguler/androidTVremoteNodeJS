# 🎮 Android TV Remote Control - Tam Özellikli

Google'ın resmi Android TV Remote v2 protokolünü kullanan, Node.js tabanlı Android TV uzaktan kumanda uygulaması.

## 📋 Özellikler

- ✅ Ağdaki Android TV cihazlarını otomatik keşfetme (mDNS)
- ✅ Güvenli TLS bağlantısı ve sertifika yönetimi
- ✅ İlk kullanımda pairing (eşleştirme)
- ✅ 70+ Android TV kumanda komutu
- ✅ İnteraktif menü sistemi
- ✅ Kategori bazlı komut organizasyonu
- ✅ Komut arama özelliği
- ✅ Sertifika önbellekleme (tekrar pairing gerektirmez)

## 📖 Dokümantasyon

### 📚 Kapsamlı Rehberler

1. **[TECHNICAL_DOCUMENTATION.md](./TECHNICAL_DOCUMENTATION.md)** - Teknik Dokümantasyon
   - 🔍 Android TV Remote Protocol v2 detaylı açıklaması
   - 🏗️ Sistem mimarisi ve katmanlar
   - 📡 Protocol Buffers mesaj formatları
   - 🔄 Pairing ve Remote Control süreçleri
   - 🔐 Güvenlik ve sertifika yönetimi
   - � Hata yönetimi ve debugging
   - 📊 Performance metrikleri

2. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Mimari ve Akış Diyagramları
   - 🏗️ Sistem bileşenleri ve ilişkileri
   - 🔄 Veri akış diyagramları (Pairing, Commands, Keep-alive)
   - 📁 Dosya ve modül yapısı
   - 🔄 State Machine (Connection states)
   - 🎯 Sertifika yaşam döngüsü
   - 📦 Protobuf mesaj ağacı
   - ⚡ Performance ve network bandwidth

3. **[ANDROID_INTEGRATION.md](./ANDROID_INTEGRATION.md)** - Android Entegrasyon Rehberi
   - 📱 **Yöntem 1: Hibrit (Node.js Backend + Android)**
     - Express.js REST API sunucusu (tam kod)
     - Retrofit ile Android client
     - Repository pattern
     - MVVM mimari
     - Kotlin kod örnekleri
   - � **Yöntem 2: Native Kotlin/Java**
     - Direct protokol implementasyonu
     - Protocol Buffers kullanımı
     - mDNS service discovery
     - TLS sertifika yönetimi
   - 📱 **Yöntem 3: React Native Bridge**
     - Cross-platform çözüm
     - Native module bridge
   - 💡 Karşılaştırma ve öneriler

## 📦 Kurulum

```bash
npm install
```

## 🚀 Kullanım

```bash
npm start
```

### İlk Kullanım (Pairing)

1. Uygulamayı başlatın
2. TV'niz otomatik bulunacak (veya manuel IP girin)
3. TV ekranında 6 haneli kod göreceksiniz
4. Kodu uygulamaya girin
5. Pairing tamamlandı! Artık kumanda kullanabilirsiniz

### Sonraki Kullanımlar

Sertifika kaydedildiği için direkt kumanda menüsü açılır, tekrar pairing gerekmez!

## 🎮 Kumanda Kategorileri

### 1. 🧭 Navigasyon
- Yön tuşları (Yukarı, Aşağı, Sol, Sağ)
- Seç/OK
- Enter

### 2. 🔊 Ses Kontrol
- Ses Artır/Azalt
- Sessiz

### 3. ⏯️ Medya Kontrol
- Oynat/Duraklat/Durdur
- İleri/Geri Sar
- Sonraki/Önceki
- Kayıt

### 4. 🏠 Sistem
- Ana Sayfa
- Geri
- Menü
- Güç
- Uyku/Uyan

### 5. 📺 Kanal & Renkli Tuşlar
- Kanal Yukarı/Aşağı
- Kırmızı, Yeşil, Sarı, Mavi tuşlar

### 6. 🔢 Sayı Tuşları
- 0-9 arası tüm rakamlar

### 7. ⚙️ Özel Tuşlar
- Bilgi
- Rehber
- Ara
- Ayarlar
- Altyazı
- TV/DVR
- Yer İmi

### 8. 📱 Uygulama Kısayolları
- Uygulama Geçiş
- Giriş Seç
- Son Kanal

### 9. 🎮 Oyun Tuşları
- A, B, X, Y butonları

## 🔍 Komut Arama

Ana menüden `0` tuşuna basarak komut arayabilirsiniz:

```
🔍 Arama: volume
```

İlgili tüm komutları listeler ve seçmenizi sağlar.

## 💻 Programatik Kullanım

```javascript
import { AndroidRemote, RemoteKeyCode, RemoteDirection } from 'androidtv-remote';
import { sendCommand } from './tvCommands.js';

const androidRemote = new AndroidRemote('192.168.1.100', {
    pairing_port: 6467,
    remote_port: 6466,
    name: 'MyRemote',
    cert: savedCert // Daha önce kaydedilmiş sertifika
});

androidRemote.on('ready', () => {
    // Ses artır
    androidRemote.sendKey(RemoteKeyCode.KEYCODE_VOLUME_UP, RemoteDirection.SHORT);
    
    // Veya helper kullan
    sendCommand(androidRemote, 'VOLUME_UP');
    
    // Ana sayfaya git
    sendCommand(androidRemote, 'HOME');
    
    // Netflix aç
    androidRemote.sendAppLink('https://www.netflix.com');
});

await androidRemote.start();
```

## 📂 Proje Yapısı

```
.
├── index.js           # Ana uygulama + İnteraktif menü
├── tvDiscovery.js     # mDNS TV keşfi
├── tvCommands.js      # Tüm kumanda komutları
├── config/            # Sertifika ve konfigürasyon
│   └── cert_*.json    # TV sertifikaları
├── package.json       # Bağımlılıklar
└── README.md          # Bu dosya
```

## 🔧 Teknik Detaylar

### Kullanılan Protokol
- **Android TV Remote v2** (Google)
- **Port 6467**: Pairing
- **Port 6466**: Remote Control
- **TLS 1.2+**: Şifreli iletişim
- **Protocol Buffers**: Mesaj formatı

### Bağımlılıklar
- `androidtv-remote`: Resmi Android TV Remote kütüphanesi
- `bonjour`: mDNS/Bonjour TV keşfi
- `node-forge`: SSL sertifika oluşturma
- `crypto-js`: Kriptografik işlemler

## 📝 Komut Listesi (Tüm KeyCodes)

Komutların tam listesi için: [Android KeyEvent Reference](https://developer.android.com/reference/android/view/KeyEvent)

## 🐛 Sorun Giderme

### TV Bulunamıyor
- TV ve PC aynı ağda olmalı
- TV'de "Uzaktan Kumanda Erişimi" açık olmalı
- Güvenlik duvarı mDNS'i (port 5353 UDP) engellemiyor olmalı

### Pairing Başarısız
- TV'yi yeniden başlatın
- Eski sertifikaları silin: `rm -rf config/`
- TV ayarlarından "Eşleştirilmiş cihazlar"ı kontrol edin

### Komutlar Çalışmıyor
- Bağlantının aktif olduğundan emin olun
- TV'nin açık olduğunu kontrol edin
- Loglara bakın (console çıktısı)

## 🤝 Katkıda Bulunma

Pull request'ler memnuniyetle karşılanır!

## 📄 Lisans

MIT

## 🙏 Teşekkürler

- [louis49/androidtv-remote](https://github.com/louis49/androidtv-remote) - Resmi kütüphane
- [Google Android TV Remote Protocol](https://github.com/Aymkdn/assistant-freebox-cloud/wiki/Google-TV-(aka-Android-TV)-Remote-Control-(v2))

---

**🎉 Keyifli Kumanda Etmeler!**
