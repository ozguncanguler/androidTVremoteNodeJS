# 🏗️ Android TV Remote - Sistem Mimarisi

## Sistem Genel Görünümü

```
┌─────────────────────────────────────────────────────────────────┐
│                        Kullanıcı Katmanı                         │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Node.js CLI │  │ REST API     │  │ Android App  │          │
│  │  (index.js)  │  │ (server.js)  │  │ (Kotlin)     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                      Keşif ve Yönetim Katmanı                    │
│                                                                   │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │  TV Discovery    │         │  Command Manager │             │
│  │  (Bonjour/mDNS)  │         │  (tvCommands.js) │             │
│  │  - TV tarama     │         │  - 70+ komut     │             │
│  │  - Service info  │         │  - Kategori      │             │
│  └──────────────────┘         └──────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                    Protokol ve İletişim Katmanı                  │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           androidtv-remote Kütüphanesi                    │  │
│  │                                                            │  │
│  │  ┌─────────────────┐      ┌─────────────────┐           │  │
│  │  │ PairingManager  │      │ RemoteManager   │           │  │
│  │  │ - Port 6467     │      │ - Port 6466     │           │  │
│  │  │ - Eşleştirme    │      │ - Komut gönder  │           │  │
│  │  │ - Sertifika     │      │ - Event alma    │           │  │
│  │  └─────────────────┘      └─────────────────┘           │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────┐   │  │
│  │  │         Message Managers (Protobuf)              │   │  │
│  │  │  - PairingMessageManager                          │   │  │
│  │  │  - RemoteMessageManager                           │   │  │
│  │  └──────────────────────────────────────────────────┘   │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────┐   │  │
│  │  │        Certificate Generator                      │   │  │
│  │  │  - X.509 sertifika oluşturma                      │   │  │
│  │  │  - RSA key pair                                   │   │  │
│  │  └──────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                        Güvenlik Katmanı                          │
│                                                                   │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │   TLS 1.2+       │         │  Certificate     │             │
│  │   - Şifreleme    │         │  Management      │             │
│  │   - SSL Socket   │         │  - Kaydetme      │             │
│  │   - Handshake    │         │  - Yükleme       │             │
│  └──────────────────┘         └──────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                         Network Katmanı                          │
│                                                                   │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │   TCP/IP         │         │   mDNS/Bonjour   │             │
│  │   - Port 6467    │         │   - Port 5353    │             │
│  │   - Port 6466    │         │   - UDP          │             │
│  └──────────────────┘         └──────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                          Android TV                              │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                Android TV Remote Service                  │  │
│  │  - Pairing handler                                        │  │
│  │  - Remote control handler                                 │  │
│  │  - KeyEvent dispatcher                                    │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Veri Akış Diyagramı

### Senaryo 1: İlk Kullanım (Pairing)

```
┌──────────┐                 ┌──────────┐                 ┌──────────┐
│  Client  │                 │  mDNS    │                 │ Android  │
│          │                 │ Service  │                 │    TV    │
└────┬─────┘                 └────┬─────┘                 └────┬─────┘
     │                            │                            │
     │ 1. Discover TVs            │                            │
     │──────────────────────────> │                            │
     │                            │                            │
     │                            │ 2. Service Info            │
     │                            │ <──────────────────────────│
     │                            │                            │
     │ 3. TV List                 │                            │
     │ <──────────────────────────│                            │
     │                            │                            │
     │ 4. User selects TV         │                            │
     │                            │                            │
     │ 5. TLS Connect (Port 6467) │                            │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 6. TLS Handshake                                        │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 7. PairingRequest                                       │
     │ {serviceName: "AtvRemote", clientName: "RemoteOzgun"}  │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 8. PairingRequestAck                                    │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │                            │         9. Show Code       │
     │                            │         "ABC123"           │
     │                            │         [TV Screen]        │
     │                            │                            │
     │ 10. PairingOption                                       │
     │ {preferredRole: INPUT, encoding: HEX}                  │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 11. PairingConfiguration                                │
     │ {clientRole: INPUT, encoding: HEX}                     │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 12. User enters code                                    │
     │ "ABC123"                                                │
     │                                                          │
     │ 13. PairingSecret                                       │
     │ {secret: SHA256_HASH}                                   │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 14. PairingSecretAck                                    │
     │ {status: OK}                                            │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 15. Save Certificate                                    │
     │ [Local Storage]                                         │
     │                                                          │
     │ 16. Disconnect from 6467                                │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 17. TLS Connect (Port 6466)                            │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 18. TLS Handshake (with saved cert)                    │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 19. RemoteConfigure                                     │
     │ {code1: 622, deviceInfo: {...}}                        │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 20. RemoteSetActive                                     │
     │ {active: 622}                                           │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 21. Ready for commands!                                 │
     │                                                          │
```

### Senaryo 2: Sonraki Kullanımlar (Saved Certificate)

```
┌──────────┐                                               ┌──────────┐
│  Client  │                                               │ Android  │
│          │                                               │    TV    │
└────┬─────┘                                               └────┬─────┘
     │                                                          │
     │ 1. Load saved certificate                               │
     │ [config/cert_192.168.1.100.json]                       │
     │                                                          │
     │ 2. TLS Connect (Port 6466)                             │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 3. TLS Handshake (with saved cert)                     │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 4. RemoteConfigure                                      │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 5. RemoteSetActive                                      │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │ 6. Ready! (Skip pairing)                                │
     │                                                          │
```

### Senaryo 3: Komut Gönderme

```
┌──────────┐                                               ┌──────────┐
│  Client  │                                               │ Android  │
│          │                                               │    TV    │
└────┬─────┘                                               └────┬─────┘
     │                                                          │
     │ 1. User presses button                                  │
     │ [Volume Up]                                             │
     │                                                          │
     │ 2. Lookup KeyCode                                       │
     │ KEYCODE_VOLUME_UP = 24                                 │
     │                                                          │
     │ 3. RemoteKeyInject                                      │
     │ {keyCode: 24, direction: SHORT}                        │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │                                          4. Process Key │
     │                                          [Volume ↑]     │
     │                                                          │
     │ 5. RemoteSetVolumeLevel                                 │
     │ {level: 16, max: 100, muted: false}                    │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 6. Update UI                                            │
     │ [Show volume: 16%]                                      │
     │                                                          │
```

### Senaryo 4: Keep-Alive (Ping-Pong)

```
┌──────────┐                                               ┌──────────┐
│  Client  │                                               │ Android  │
│          │                                               │    TV    │
└────┬─────┘                                               └────┬─────┘
     │                                                          │
     │                         [Every 5 seconds]               │
     │                                                          │
     │ 1. RemotePingRequest                                    │
     │ {val1: 12345}                                           │
     │<─────────────────────────────────────────────────────── │
     │                                                          │
     │ 2. RemotePingResponse                                   │
     │ {val1: 12345}                                           │
     │────────────────────────────────────────────────────────>│
     │                                                          │
     │                         [Connection alive]              │
     │                                                          │
```

## Dosya ve Modül İlişkileri

```
remoteOzgunNode/
│
├── index.js ─────────────────────┐
│   │                              │
│   ├─ import tvDiscovery.js      │
│   ├─ import tvCommands.js       │
│   └─ import androidtv-remote    │
│                                  │
├── tvDiscovery.js                │
│   │                              │
│   └─ import bonjour              │
│                                  │
├── tvCommands.js                 │
│   │                              │
│   └─ exports TVCommands          │
│                                  ▼
├── node_modules/                 [Runtime]
│   └── androidtv-remote/          │
│       │                          │
│       ├─ PairingManager ─────────┤
│       ├─ RemoteManager ──────────┤
│       ├─ MessageManager ─────────┤
│       └─ CertificateGenerator ───┤
│                                  │
├── config/                        │
│   ├── tvConfig.json ◀────────────┤
│   ├── cert_192.168.1.100.json   │
│   ├── cert_192.168.1.101.json   │
│   └── ...                        │
│                                  │
└── certs/ (optional)              │
    └── custom_cert.pem ◀──────────┘
```

## State Machine

### Connection State

```
                    ┌─────────────┐
                    │    IDLE     │
                    └──────┬──────┘
                           │
                      [Start]
                           │
                           ▼
                    ┌─────────────┐
                    │ DISCOVERING │
                    └──────┬──────┘
                           │
                    [TV Selected]
                           │
                           ▼
              ┌────────────┴────────────┐
              │                         │
      [Has Certificate]        [No Certificate]
              │                         │
              ▼                         ▼
      ┌──────────────┐          ┌──────────────┐
      │  CONNECTING  │          │   PAIRING    │
      │  (Port 6466) │          │  (Port 6467) │
      └──────┬───────┘          └──────┬───────┘
             │                         │
             │                   [Code Entered]
             │                         │
             │                         ▼
             │                  ┌──────────────┐
             │                  │  VERIFYING   │
             │                  └──────┬───────┘
             │                         │
             │                   [Success]
             │                         │
             └─────────┬───────────────┘
                       │
                       ▼
              ┌─────────────────┐
              │     READY       │ ◀─────┐
              └────────┬────────┘       │
                       │                │
                [Send Command]          │
                       │                │
                       ▼                │
              ┌─────────────────┐      │
              │   TRANSMITTING  │      │
              └────────┬────────┘      │
                       │                │
                  [Command Sent]        │
                       │                │
                       └────────────────┘
                       
                [Error/Disconnect]
                       │
                       ▼
                ┌─────────────┐
                │   ERROR     │
                └──────┬──────┘
                       │
                  [Retry]
                       │
                       └──────────> [Back to IDLE]
```

## Sertifika Yaşam Döngüsü

```
┌─────────────────────┐
│   First Connect     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ Generate Certificate│
│  - RSA 2048 bit     │
│  - Self-signed      │
│  - Valid 50+ years  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Pairing Process   │
│  - Send to TV       │
│  - Get TV cert      │
│  - Verify code      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Save to Disk      │
│ config/cert_IP.json │
│  - Private key      │
│  - Certificate      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Next Connections   │ ◀────┐
│  - Load from disk   │      │
│  - Use directly     │      │
│  - No pairing needed│      │
└──────────┬──────────┘      │
           │                 │
           └─────────────────┘
           
     [Until manual delete]
           │
           ▼
┌─────────────────────┐
│   User Deletes      │
│   cert_IP.json      │
└──────────┬──────────┘
           │
           └───────> [Back to First Connect]
```

## Mesaj Formatı (Protobuf)

### Pairing Messages

```
PairingMessage
├─ protocol_version: 2
├─ status: 200 (OK) / 400 (Error) / 401 (Bad Secret)
│
└─ [One of following]:
   ├─ pairing_request
   │  ├─ service_name: "AtvRemoteService"
   │  └─ client_name: "RemoteOzgun"
   │
   ├─ pairing_request_ack
   │  └─ server_name: "Living Room TV"
   │
   ├─ pairing_option
   │  ├─ preferred_role: INPUT (1)
   │  └─ input_encodings[]
   │     ├─ type: HEXADECIMAL (1)
   │     └─ symbol_length: 6
   │
   ├─ pairing_configuration
   │  ├─ client_role: INPUT (1)
   │  └─ encoding
   │     ├─ type: HEXADECIMAL (1)
   │     └─ symbol_length: 6
   │
   ├─ pairing_secret
   │  └─ secret: [32 bytes SHA-256]
   │
   └─ pairing_secret_ack
      └─ (empty, just status)
```

### Remote Messages

```
RemoteMessage
│
└─ [One of following]:
   ├─ remote_configure
   │  ├─ code1: 622
   │  └─ device_info
   │     ├─ model: "MacBookPro"
   │     ├─ vendor: "Apple"
   │     ├─ unknown1: 1
   │     ├─ unknown2: "1"
   │     ├─ package_name: "com.example.remote"
   │     └─ app_version: "1.0.0"
   │
   ├─ remote_set_active
   │  └─ active: 622
   │
   ├─ remote_key_inject
   │  ├─ key_code: 24 (VOLUME_UP)
   │  └─ direction: SHORT (2)
   │
   ├─ remote_ping_request
   │  └─ val1: [random number]
   │
   ├─ remote_ping_response
   │  └─ val1: [echo back]
   │
   ├─ remote_set_volume_level
   │  ├─ volume_level: 15
   │  ├─ volume_max: 100
   │  └─ volume_muted: false
   │
   └─ remote_ime_key_inject
      └─ app_info
         └─ app_package: "com.netflix.ninja"
```

## Performance Metrikleri

### Tipik Değerler

| İşlem | Süre | Notlar |
|-------|------|--------|
| TV Discovery | 1-5 saniye | mDNS broadcast yanıtı |
| TLS Handshake | 100-300ms | İlk bağlantı |
| Pairing Process | 30-60 saniye | Kullanıcı kod girişi dahil |
| Command Send | 10-50ms | Protobuf encode + TLS |
| TV Response Time | 50-200ms | Komut işleme |
| Ping-Pong Interval | 5 saniye | Keep-alive |
| Certificate Load | <10ms | Disk okuma |
| Certificate Save | <50ms | Disk yazma |

### Network Bandwidth

| İşlem | Veri Boyutu |
|-------|-------------|
| Pairing Request | ~100 bytes |
| Pairing Response | ~150 bytes |
| Key Command | ~50 bytes |
| Ping-Pong | ~30 bytes |
| Volume Event | ~40 bytes |
| Certificate | ~1-2 KB |

## Güvenlik Katmanları

```
┌───────────────────────────────────────────┐
│    Application Layer Security             │
│  - Input validation                       │
│  - Command whitelisting                   │
└───────────────┬───────────────────────────┘
                │
┌───────────────▼───────────────────────────┐
│    Pairing Layer Security                 │
│  - 6-digit code verification              │
│  - SHA-256 hash validation                │
│  - 30-second timeout                      │
└───────────────┬───────────────────────────┘
                │
┌───────────────▼───────────────────────────┐
│    Certificate Layer Security             │
│  - X.509 certificates                     │
│  - RSA 2048-bit keys                      │
│  - Self-signed trust model                │
└───────────────┬───────────────────────────┘
                │
┌───────────────▼───────────────────────────┐
│    Transport Layer Security               │
│  - TLS 1.2+                               │
│  - Strong cipher suites                   │
│  - Perfect Forward Secrecy                │
└───────────────┬───────────────────────────┘
                │
┌───────────────▼───────────────────────────┐
│    Network Layer Security                 │
│  - Local network only (recommended)       │
│  - Firewall rules                         │
│  - Port filtering                         │
└───────────────────────────────────────────┘
```

---

**Son Güncelleme**: 17 Kasım 2025  
**Versiyon**: 1.0.0
