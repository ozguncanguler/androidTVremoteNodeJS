# Android TV Remote Control - Prototip

Bu proje, Android TV/Google TV cihazlarını uzaktan kontrol etmek için geliştirilmiş bir Node.js uygulamasıdır. Google TV Remote Control v2 protokolünü kullanır.

## Özellikler

- 🔍 mDNS ile ağdaki Android TV'leri otomatik bulma
- 🔐 TLS üzerinden güvenli bağlantı
- 📱 TV ile pairing (eşleştirme)
- 🎮 Uzaktan kumanda komutları gönderme (yakında)

## Gereksinimler

- Node.js (v14 veya üzeri)
- Android TV / Google TV cihazı
- TV ve bilgisayar aynı ağda olmalı

## Kurulum

```bash
npm install
```

## Kullanım

### 1. TV Keşfi ve Pairing

İlk adım olarak TV'niz ile eşleşmeniz gerekir:

```bash
npm start
```

Bu komut:
1. Ağdaki Android TV'leri arar (5 saniye)
2. Bulunan ilk TV ile pairing işlemini başlatır
3. **TV ekranında bir pairing kodu göreceksiniz**
4. Uygulama otomatik olarak eşleşmeyi tamamlar
5. Sertifikalar `certs/` klasörüne kaydedilir
6. Konfigürasyon `config/tvConfig.json` dosyasına kaydedilir

### Örnek Çıktı

```
🔍 TV keşfi başlatılıyor...
mDNS ile Android TV aranıyor...
Android TV bulundu: Living Room TV 192.168.1.100
📺 Bulunan TVler: [
  {
    name: 'Living Room TV',
    address: '192.168.1.100',
    port: 6467,
    host: 'android-tv.local'
  }
]

✨ Seçilen TV: Living Room TV
📍 IP Adresi: 192.168.1.100
🔌 Port: 6467

🔗 Pairing başlatılıyor: 192.168.1.100:6467
✅ Sertifika oluşturuldu ve kaydedildi
🔐 TLS bağlantısı kuruluyor...
✅ TLS bağlantısı kuruldu
📺 TV ekranında pairing kodu görünecek
⏳ Pairing mesajı gönderiliyor...
📩 TV'den yanıt alındı: 8 bytes

✅ Pairing tamamlandı!
💾 Sertifika kaydedildi: /path/to/certs/192_168_1_100.pem
💾 Konfigürasyon kaydedildi: /path/to/config/tvConfig.json
🔌 Bağlantı kapatıldı

🎉 Pairing başarılı!
```

## Proje Yapısı

```
.
├── index.js           # Ana uygulama dosyası
├── tvDiscovery.js     # TV keşfi (mDNS)
├── tvPairing.js       # TV ile pairing
├── certs/             # SSL sertifikaları
├── config/            # Konfigürasyon dosyaları
│   └── tvConfig.json  # TV bağlantı bilgileri
└── package.json       # Proje bağımlılıkları
```

## Teknik Detaylar

### Android TV Remote Control v2 Protokolü

Bu proje aşağıdaki protokolü kullanır:
- **Keşif**: mDNS/Bonjour üzerinden `_androidtvremote2._tcp` servisi
- **Port**: 6467 (varsayılan)
- **Güvenlik**: TLS 1.2+ ile şifreli bağlantı
- **Sertifika**: Self-signed X.509 sertifikası
- **Mesaj Formatı**: Protocol Buffers (protobuf)

### Kaynaklar

- [Google TV Remote Control v2 Protokolü](https://github.com/Aymkdn/assistant-freebox-cloud/wiki/Google-TV-(aka-Android-TV)-Remote-Control-(v2))
- [AndroidTV Remote örnek implementasyon](https://github.com/louis49/androidtv-remote)

## Sorun Giderme

### TV Bulunamıyor

- TV'nin WiFi'ye bağlı olduğundan emin olun
- Bilgisayar ve TV aynı ağda mı kontrol edin
- TV'nin Android TV veya Google TV olduğundan emin olun
- Güvenlik duvarı mDNS trafiğini engelliyor olabilir (port 5353 UDP)

### Bağlantı Hatası

- TV'de "Uzaktan kumanda erişimi" ayarının açık olduğundan emin olun
- TV'yi yeniden başlatmayı deneyin
- Ağ güvenlik duvarı port 6467'yi engelliyor olabilir

### Pairing Timeout

- TV ekranında pairing kodu görünmüyorsa, TV'nin ayarlarından "Uzaktan kumanda" özelliğinin aktif olduğundan emin olun
- 30 saniye içinde TV yanıt vermezse timeout olur, tekrar deneyin

## Gelecek Özellikler

- [ ] Komut gönderme (yukarı, aşağı, seçim, geri, vb.)
- [ ] Metin girişi
- [ ] Ses seviyesi kontrolü
- [ ] Uygulama başlatma
- [ ] TV durumu sorgulama
- [ ] Çoklu TV desteği
- [ ] Web arayüzü

## Lisans

MIT

## Katkıda Bulunma

Pull request'ler memnuniyetle karşılanır. Büyük değişiklikler için lütfen önce bir issue açın.
