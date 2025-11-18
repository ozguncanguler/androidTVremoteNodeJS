# Hızlı Test Rehberi

## Ön Hazırlık
1. ✅ TV'nin açık olduğundan emin olun
2. ✅ TV'yi WiFi ağına bağlayın
3. ✅ PC'yi aynı WiFi ağına bağlayın
4. ✅ TV'de "Ayarlar > Uzaktan Kumanda > Erişim" ayarının açık olduğundan emin olun

## Test Adımları

### 1. Programı Çalıştır
```bash
npm start
# veya
node index.js
```

### 2. TV Seçimi
Program otomatik olarak ağdaki TV'leri bulacak ve size liste gösterecek:
```
📺 Bulunan TV'ler:

  1. TV Adı 1
     IP: 192.168.x.x:6466
     
  2. TV Adı 2
     IP: 192.168.x.x:6466

Hangi TV ile bağlanmak istersiniz? (1-3) veya IP girin:
```

**Seçenekler:**
- Numara girin: `1` (listedeki ilk TV)
- IP girin: `192.168.70.180` (doğrudan IP adresi)

### 3. Port Sorma (sadece manuel IP girişinde)
Eğer IP girdiyseniz:
```
Port numarası (varsayılan 6466): 
```
- Boş bırakıp Enter'a basın (6466 kullanılacak)
- Veya farklı bir port girin

### 4. Pairing İşlemi
Program TLS bağlantısı kuracak ve size şunu gösterecek:
```
🔗 Pairing başlatılıyor: 192.168.70.180:6466
✅ Sertifika oluşturuldu ve kaydedildi
🔐 TLS bağlantısı kuruluyor...
✅ TLS bağlantısı kuruldu
📤 Pairing request gönderiliyor...

📺 TV ekranına bakın - pairing kodu göreceksiniz!
```

### 5. TV Ekranında
TV ekranında şöyle bir mesaj görmelisiniz:
```
┌─────────────────────────────┐
│   Uzaktan Kumanda İsteği    │
│                             │
│   RemoteOzgun               │
│   bağlanmak istiyor         │
│                             │
│   Kabul Et    Reddet        │
└─────────────────────────────┘
```

**"Kabul Et"** butonuna basın!

### 6. Başarılı Olursa
```
📩 TV'den yanıt alındı!
✅ Pairing yanıtı alındı!
💾 Sertifika kaydedildi: /path/to/certs/192_168_70_180.pem
💾 Konfigürasyon kaydedildi: /path/to/config/tvConfig.json

🎉 Pairing başarılı!
```

## Beklenen Sonuçlar

### ✅ Başarılı Durum
- TV'ler listede görünür
- TLS bağlantısı kurulur
- TV ekranında pairing mesajı çıkar
- Kabul ettikten sonra config dosyasına kaydedilir

### ❌ Olası Hatalar

#### TV Bulunamadı
```
❌ Ağda Android TV bulunamadı.
```
**Çözüm:** 
- TV ve PC aynı ağda mı kontrol edin
- TV'nin Android TV/Google TV olduğundan emin olun
- Güvenlik duvarını kontrol edin

#### Bağlantı Hatası
```
❌ Bağlantı hatası: connect ETIMEDOUT
```
**Çözüm:**
- Port numarasını kontrol edin (genellikle 6466)
- TV'de uzaktan kumanda erişiminin açık olduğundan emin olun
- Ping atarak TV'ye erişebildiğinizi test edin: `ping 192.168.70.180`

#### Timeout
```
⏱️  Timeout: 30 saniye içinde pairing tamamlanamadı
```
**Çözüm:**
- TV ekranında pairing mesajı çıktı mı kontrol edin
- TV'de bildirimler açık mı kontrol edin
- Programı tekrar çalıştırın

## Hata Ayıklama

### TV'nin IP Adresini Bul
```bash
# Linux/Mac
arp -a | grep -i "android\|google"

# veya nmap ile
nmap -sn 192.168.1.0/24
```

### Porta Erişimi Test Et
```bash
# Port açık mı kontrol et
nc -zv 192.168.70.180 6466

# veya
telnet 192.168.70.180 6466
```

### mDNS Servislerini Listele
```bash
# Linux (avahi)
avahi-browse -a

# Mac
dns-sd -B _androidtvremote2._tcp
```

## Dosyalar

### Oluşturulan Dosyalar
- `certs/192_168_70_180.pem` - SSL sertifikası
- `certs/192_168_70_180_key.pem` - Özel anahtar
- `config/tvConfig.json` - TV yapılandırması

### Config Örneği
```json
{
  "192.168.70.180": {
    "name": "RemoteOzgun",
    "port": 6466,
    "certPath": "/path/to/certs/192_168_70_180.pem",
    "keyPath": "/path/to/certs/192_168_70_180_key.pem",
    "pairedAt": "2025-11-17T12:00:00.000Z"
  }
}
```

## Sonraki Adımlar

Pairing başarılı olduktan sonra:
1. Komut gönderme fonksiyonu eklenecek
2. Tuş basma (UP, DOWN, SELECT, BACK, HOME, vb.)
3. Ses kontrolü
4. Metin girişi
5. Uygulama başlatma

---

**Hazır olduğunuzda bana "test et" deyin, programı çalıştırayım! 🚀**
