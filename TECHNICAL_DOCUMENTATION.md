# 📚 Android TV Remote Control - Teknik Dokümantasyon

## 📋 İçindekiler

1. [Genel Bakış](#genel-bakış)
2. [Mimari](#mimari)
3. [Protokol Detayları](#protokol-detayları)
4. [Çalışma Akışı](#çalışma-akışı)
5. [Kod Yapısı](#kod-yapısı)
6. [Android Entegrasyonu](#android-entegrasyonu)
7. [Güvenlik](#güvenlik)
8. [Hata Yönetimi](#hata-yönetimi)

---

## 🔍 Genel Bakış

### Ne Yapar?

Bu uygulama, Google'ın **Android TV Remote Control Protocol v2** kullanarak Android TV cihazlarını uzaktan kontrol eder. Fiziksel uzaktan kumanda gibi çalışır ancak WiFi üzerinden komutlar gönderir.

### Temel Özellikler

- **mDNS/Bonjour** ile ağdaki TV'leri otomatik bulma
- **TLS 1.2+** ile güvenli şifreli iletişim
- **Protocol Buffers** ile veri serileştirme
- **X.509 Sertifika** ile kimlik doğrulama
- **İki fazlı bağlantı**: Pairing → Remote Control

---

## 🏗️ Mimari

### Katmanlar

```
┌─────────────────────────────────────────┐
│     Kullanıcı Arayüzü (index.js)        │
│  - İnteraktif menü                       │
│  - TV seçimi                             │
│  - Komut gönderme                        │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│   Komut Katmanı (tvCommands.js)         │
│  - Komut haritası                        │
│  - KeyCode mapping                       │
│  - Helper fonksiyonlar                   │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│  Android TV Remote (androidtv-remote)   │
│  - Pairing Manager                       │
│  - Remote Manager                        │
│  - Message Manager                       │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│     Keşif Katmanı (tvDiscovery.js)      │
│  - mDNS/Bonjour                          │
│  - Servis keşfi                          │
└─────────────────────────────────────────┘
                   ↓
┌─────────────────────────────────────────┐
│        Ağ Katmanı (TLS/TCP)             │
│  - Port 6467: Pairing                    │
│  - Port 6466: Remote Control             │
└─────────────────────────────────────────┘
```

### Bileşenler

#### 1. **index.js** - Ana Uygulama
- TV keşfi ve seçimi
- Pairing süreci yönetimi
- İnteraktif menü sistemi
- Sertifika önbellekleme
- Event handler'lar

#### 2. **tvDiscovery.js** - TV Keşfi
- mDNS servisi tarama
- `_androidtvremote2._tcp` servisini bulma
- IPv4/IPv6 adres çözümleme
- TV bilgilerini toplama

#### 3. **tvCommands.js** - Komut Yönetimi
- 70+ Android KeyCode mapping
- Kategorizasyon
- Arama fonksiyonları
- Helper metotlar

#### 4. **androidtv-remote** - Protokol İmplementasyonu
- **PairingManager**: Pairing süreci
- **RemoteManager**: Komut gönderme
- **PairingMessageManager**: Pairing protobuf mesajları
- **RemoteMessageManager**: Remote protobuf mesajları
- **CertificateGenerator**: SSL sertifika oluşturma

---

## 📡 Protokol Detayları

### Android TV Remote Protocol v2

#### Servis Keşfi (mDNS)

**Servis Tipi**: `_androidtvremote2._tcp`

**mDNS Sorgusu**:
```
Query:
  Name: _androidtvremote2._tcp.local
  Type: PTR (Service Pointer)
```

**Yanıt**:
```
Service Instance: Living Room TV._androidtvremote2._tcp.local
  - Port: 6466
  - IPv4: 192.168.1.100
  - IPv6: fe80::xxxx:xxxx:xxxx:xxxx
  - TXT Records:
      bt: E8:51:9E:EB:B0:4D      (Bluetooth MAC)
      wp: 6465                   (Wake Port)
      isdeviceinstandbymode: false
```

#### Port Kullanımı

| Port | Protokol | Amaç |
|------|----------|------|
| 6467 | TLS | Pairing (İlk eşleştirme) |
| 6466 | TLS | Remote Control (Komut gönderme) |
| 6465 | UDP | Wake-on-LAN |
| 5353 | UDP | mDNS (Keşif) |

### Pairing Süreci (Port 6467)

#### Adım 1: TLS Handshake

```javascript
// Client sertifikası oluştur
const cert = forge.pki.createCertificate();
cert.publicKey = keys.publicKey;
cert.serialNumber = '01' + crypto.randomBytes(19).toString("hex");
cert.validity.notBefore = new Date();
cert.validity.notAfter = new Date(2099, 12, 31);

// TLS bağlantısı kur
const tlsOptions = {
    host: '192.168.1.100',
    port: 6467,
    key: privateKey,
    cert: certificate,
    rejectUnauthorized: false  // Self-signed kabul et
};

const socket = tls.connect(tlsOptions);
```

#### Adım 2: Pairing Request Gönder

**Protobuf Mesajı**:
```protobuf
message PairingMessage {
  PairingRequest pairing_request = 1;
  Status status = 2;              // STATUS_OK = 200
  int32 protocol_version = 3;     // 2
}

message PairingRequest {
  string service_name = 1;        // "AtvRemoteService"
  string client_name = 2;         // "RemoteOzgun"
}
```

**JavaScript**:
```javascript
const pairingRequest = {
    pairingRequest: {
        serviceName: 'AtvRemoteService',
        clientName: 'RemoteOzgun'
    },
    status: 200,
    protocolVersion: 2
};

// Protobuf encode
const message = PairingMessage.create(pairingRequest);
const buffer = PairingMessage.encodeDelimited(message).finish();

socket.write(buffer);
```

#### Adım 3: TV Yanıtı - Pairing Request Ack

**TV Gönderir**:
```protobuf
message PairingMessage {
  PairingRequestAck pairing_request_ack = 4;
  Status status = 2;
}
```

**TV Ekranında Kod Gösterir**: `ABC123` (6 haneli hexadecimal)

#### Adım 4: Pairing Option Gönder

```javascript
const pairingOption = {
    pairingOption: {
        preferredRole: ROLE_TYPE_INPUT,  // 1
        inputEncodings: [{
            type: ENCODING_TYPE_HEXADECIMAL,  // 1
            symbolLength: 6
        }]
    },
    status: 200,
    protocolVersion: 2
};
```

#### Adım 5: Pairing Configuration Gönder

```javascript
const pairingConfiguration = {
    pairingConfiguration: {
        clientRole: ROLE_TYPE_INPUT,
        encoding: {
            type: ENCODING_TYPE_HEXADECIMAL,
            symbolLength: 6
        }
    },
    status: 200,
    protocolVersion: 2
};
```

#### Adım 6: Kullanıcı Kodu Girer

**Kod Doğrulama**:
```javascript
// SHA-256 hash hesapla
const hash = SHA256(
    clientCert.modulus +
    clientCert.exponent +
    serverCert.modulus +
    serverCert.exponent +
    code  // "ABC123"
);

// İlk byte kontrolü
if (hash[0] === codeBytes[0]) {
    // Kod doğru
    sendPairingSecret(hash);
}
```

#### Adım 7: Pairing Secret Gönder

```javascript
const pairingSecret = {
    pairingSecret: {
        secret: hashArray  // SHA-256 hash bytes
    },
    status: 200,
    protocolVersion: 2
};
```

#### Adım 8: Pairing Secret Ack

TV başarılı yanıt döner:
```protobuf
message PairingMessage {
  PairingSecretAck pairing_secret_ack = 7;
  Status status = 2;  // STATUS_OK
}
```

**Pairing Tamamlandı!** Sertifika kaydedilir.

### Remote Control Süreci (Port 6466)

#### Adım 1: Kaydedilmiş Sertifika ile Bağlan

```javascript
const tlsOptions = {
    host: '192.168.1.100',
    port: 6466,
    key: savedPrivateKey,
    cert: savedCertificate,
    rejectUnauthorized: false
};

const socket = tls.connect(tlsOptions);
```

#### Adım 2: Remote Configure Gönder

```protobuf
message RemoteMessage {
  RemoteConfigure remote_configure = 1;
}

message RemoteConfigure {
  int32 code1 = 1;                    // 622
  RemoteDeviceInfo device_info = 2;
}

message RemoteDeviceInfo {
  string model = 1;                   // "MacBookPro"
  string vendor = 2;                  // "Apple"
  int32 unknown1 = 3;                 // 1
  string unknown2 = 4;                // "1"
  string package_name = 5;            // "com.example.remote"
  string app_version = 6;             // "1.0.0"
}
```

#### Adım 3: Remote Set Active

```protobuf
message RemoteMessage {
  RemoteSetActive remote_set_active = 2;
}

message RemoteSetActive {
  int32 active = 1;  // 622
}
```

#### Adım 4: Ping-Pong (Keep-Alive)

**TV Gönderir** (Her 5 saniyede):
```protobuf
message RemoteMessage {
  RemotePingRequest remote_ping_request = 3;
}

message RemotePingRequest {
  int32 val1 = 1;  // Random değer
}
```

**Client Yanıtlar**:
```protobuf
message RemoteMessage {
  RemotePingResponse remote_ping_response = 4;
}

message RemotePingResponse {
  int32 val1 = 1;  // Aynı değeri geri gönder
}
```

#### Adım 5: Tuş Komutu Gönder

```protobuf
message RemoteMessage {
  RemoteKeyInject remote_key_inject = 5;
}

message RemoteKeyInject {
  int32 key_code = 1;      // 24 (KEYCODE_VOLUME_UP)
  RemoteDirection direction = 2;  // SHORT = 1
}

enum RemoteDirection {
  START_LONG = 0;
  END_LONG = 1;
  SHORT = 2;
}
```

**JavaScript Örnek**:
```javascript
// Ses artır
const keyInject = {
    remoteKeyInject: {
        keyCode: 24,      // KEYCODE_VOLUME_UP
        direction: 2       // SHORT
    }
};

const message = RemoteMessage.create(keyInject);
const buffer = RemoteMessage.encodeDelimited(message).finish();
socket.write(buffer);
```

#### Adım 6: TV Event'leri

**Ses Değişti**:
```protobuf
message RemoteMessage {
  RemoteSetVolumeLevel remote_set_volume_level = 6;
}

message RemoteSetVolumeLevel {
  int32 volume_level = 1;     // 15
  int32 volume_max = 2;       // 100
  bool volume_muted = 3;      // false
}
```

**Uygulama Değişti**:
```protobuf
message RemoteMessage {
  RemoteImeKeyInject remote_ime_key_inject = 7;
}

message RemoteImeKeyInject {
  RemoteAppInfo app_info = 1;
}

message RemoteAppInfo {
  string app_package = 1;  // "com.netflix.ninja"
}
```

---

## 🔄 Çalışma Akışı

### 1. Uygulama Başlatma

```
[Başla] → [mDNS Keşfi] → [TV Listesi] → [Kullanıcı Seçimi]
```

**Kod Akışı**:
```javascript
// 1. TV'leri bul
const tvList = await discoverTVs();

// 2. Kullanıcı seçsin
const tv = await selectTV(tvList);

// 3. Sertifika kontrol
const savedCert = loadOrCreateCert(tv.address);

// 4. AndroidRemote oluştur
const androidRemote = new AndroidRemote(tv.address, {
    pairing_port: 6467,
    remote_port: 6466,
    name: 'RemoteOzgun',
    cert: savedCert || {}
});
```

### 2. Pairing Süreci (İlk Kullanım)

```
[Sertifika Yok mu?] → [TLS Bağlan (6467)] → [Pairing Request]
         ↓
[TV Kod Göster] → [Kullanıcı Girer] → [Secret Gönder]
         ↓
[Pairing OK] → [Sertifika Kaydet] → [Remote Bağlan (6466)]
```

**Kod Akışı**:
```javascript
// Event: Kod istendiğinde
androidRemote.on('secret', async () => {
    const code = await askQuestion('Pairing Kodu: ');
    androidRemote.sendCode(code);
});

// Event: Pairing başarılı
androidRemote.on('ready', async () => {
    // Sertifika kaydet
    const cert = androidRemote.getCertificate();
    saveCert(tv.address, cert);
    
    // Menüyü başlat
    await showRemoteMenu(androidRemote);
});

// Başlat
await androidRemote.start();
```

### 3. Sonraki Kullanımlar

```
[Başla] → [Sertifika Var] → [Direkt Remote Bağlan (6466)]
                                       ↓
                              [Menü Göster] → [Komut Gönder]
```

### 4. Komut Gönderme

```
[Kullanıcı Tuşa Basar] → [KeyCode Bul] → [RemoteKeyInject Oluştur]
                                                   ↓
                              [Protobuf Encode] → [TLS Socket'e Yaz]
                                                   ↓
                                            [TV Komut Çalıştırır]
```

**Kod Akışı**:
```javascript
// 1. Komut al
const cmd = TVCommands.VOLUME['VOLUME_UP'];

// 2. RemoteKeyInject oluştur
const keyInject = {
    remoteKeyInject: {
        keyCode: cmd.code,           // 24
        direction: RemoteDirection.SHORT  // 2
    }
};

// 3. Protobuf encode ve gönder
androidRemote.sendKey(cmd.code, RemoteDirection.SHORT);
```

---

## 📁 Kod Yapısı

### Dosya İlişkileri

```
index.js
  ├─→ tvDiscovery.js (discoverTVs)
  ├─→ tvCommands.js (TVCommands, sendCommand)
  └─→ androidtv-remote
       ├─→ PairingManager (port 6467)
       ├─→ RemoteManager (port 6466)
       ├─→ PairingMessageManager (protobuf)
       ├─→ RemoteMessageManager (protobuf)
       └─→ CertificateGenerator (X.509)
```

### Veri Akışı

```
User Input
    ↓
Menu Handler
    ↓
Command Mapper (tvCommands.js)
    ↓
AndroidRemote.sendKey()
    ↓
RemoteManager.sendKey()
    ↓
RemoteMessageManager.createRemoteKeyInject()
    ↓
Protobuf Encode
    ↓
TLS Socket Write
    ↓
Android TV
```

### State Yönetimi

```javascript
// Uygulama State
{
    tvList: [],              // Bulunan TV'ler
    selectedTV: null,        // Seçilen TV
    androidRemote: null,     // Remote instance
    isPaired: false,         // Pairing durumu
    isConnected: false,      // Bağlantı durumu
    savedCerts: {}           // Sertifika cache
}

// AndroidRemote Internal State
{
    host: '192.168.1.100',
    pairing_port: 6467,
    remote_port: 6466,
    cert: { key, cert },
    pairingManager: PairingManager,
    remoteManager: RemoteManager,
    isReady: false
}
```

---

## 📱 Android Entegrasyonu

### Seçenek 1: Node.js Backend + Android Frontend

#### Mimari

```
┌──────────────────────┐
│   Android App        │
│   (Kotlin/Java)      │
└──────────────────────┘
         ↕ REST/WebSocket
┌──────────────────────┐
│   Node.js Server     │
│   (Bu Proje)         │
└──────────────────────┘
         ↕ TLS
┌──────────────────────┐
│   Android TV         │
└──────────────────────┘
```

#### Node.js REST API

```javascript
// server.js
import express from 'express';
import { AndroidRemote } from 'androidtv-remote';

const app = express();
app.use(express.json());

const connections = new Map();  // tvIP -> AndroidRemote

// TV Listesi
app.get('/api/tvs', async (req, res) => {
    const tvList = await discoverTVs();
    res.json(tvList);
});

// TV ile Bağlan
app.post('/api/connect', async (req, res) => {
    const { tvIP, cert } = req.body;
    
    const remote = new AndroidRemote(tvIP, {
        pairing_port: 6467,
        remote_port: 6466,
        name: 'AndroidApp',
        cert: cert || {}
    });
    
    remote.on('secret', () => {
        res.json({ needsCode: true });
    });
    
    remote.on('ready', () => {
        connections.set(tvIP, remote);
        res.json({ 
            success: true, 
            cert: remote.getCertificate() 
        });
    });
    
    await remote.start();
});

// Kod Gönder (Pairing)
app.post('/api/sendCode', (req, res) => {
    const { tvIP, code } = req.body;
    const remote = connections.get(tvIP);
    
    if (remote) {
        remote.sendCode(code);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'TV not connected' });
    }
});

// Komut Gönder
app.post('/api/command', (req, res) => {
    const { tvIP, keyCode, direction } = req.body;
    const remote = connections.get(tvIP);
    
    if (remote) {
        remote.sendKey(keyCode, direction);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'TV not connected' });
    }
});

app.listen(3000);
```

#### Android Retrofit Client

```kotlin
// TVRemoteApi.kt
interface TVRemoteApi {
    @GET("/api/tvs")
    suspend fun getTVList(): List<AndroidTV>
    
    @POST("/api/connect")
    suspend fun connectTV(@Body request: ConnectRequest): ConnectResponse
    
    @POST("/api/sendCode")
    suspend fun sendPairingCode(@Body request: CodeRequest): Response
    
    @POST("/api/command")
    suspend fun sendCommand(@Body request: CommandRequest): Response
}

data class AndroidTV(
    val name: String,
    val address: String,
    val port: Int
)

data class ConnectRequest(
    val tvIP: String,
    val cert: Certificate?
)

data class ConnectResponse(
    val success: Boolean,
    val needsCode: Boolean = false,
    val cert: Certificate? = null
)

data class CommandRequest(
    val tvIP: String,
    val keyCode: Int,
    val direction: Int = 2  // SHORT
)
```

#### Android ViewModel

```kotlin
// RemoteViewModel.kt
class RemoteViewModel : ViewModel() {
    private val api = Retrofit.Builder()
        .baseUrl("http://localhost:3000")
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(TVRemoteApi::class.java)
    
    private val _tvList = MutableLiveData<List<AndroidTV>>()
    val tvList: LiveData<List<AndroidTV>> = _tvList
    
    private val _pairingCode = MutableLiveData<String?>()
    val pairingCode: LiveData<String?> = _pairingCode
    
    fun discoverTVs() = viewModelScope.launch {
        try {
            val tvs = api.getTVList()
            _tvList.postValue(tvs)
        } catch (e: Exception) {
            Log.e("RemoteVM", "Discovery failed", e)
        }
    }
    
    fun connectToTV(tv: AndroidTV, savedCert: Certificate?) = 
        viewModelScope.launch {
            try {
                val response = api.connectTV(
                    ConnectRequest(tv.address, savedCert)
                )
                
                if (response.needsCode) {
                    _pairingCode.postValue("NEEDS_CODE")
                } else {
                    // Sertifika kaydet
                    saveCertificate(tv.address, response.cert)
                }
            } catch (e: Exception) {
                Log.e("RemoteVM", "Connect failed", e)
            }
        }
    
    fun sendCommand(tvIP: String, keyCode: KeyCode) = 
        viewModelScope.launch {
            try {
                api.sendCommand(
                    CommandRequest(tvIP, keyCode.value, 2)
                )
            } catch (e: Exception) {
                Log.e("RemoteVM", "Command failed", e)
            }
        }
}
```

#### Android UI

```kotlin
// RemoteActivity.kt
class RemoteActivity : AppCompatActivity() {
    private val viewModel: RemoteViewModel by viewModels()
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_remote)
        
        // TV listesini göster
        viewModel.tvList.observe(this) { tvs ->
            showTVList(tvs)
        }
        
        // Pairing kodu istendiğinde
        viewModel.pairingCode.observe(this) { needsCode ->
            if (needsCode != null) {
                showPairingDialog()
            }
        }
        
        // Butonlar
        btnVolumeUp.setOnClickListener {
            viewModel.sendCommand(currentTV, KeyCode.VOLUME_UP)
        }
        
        btnHome.setOnClickListener {
            viewModel.sendCommand(currentTV, KeyCode.HOME)
        }
        
        // TV'leri bul
        viewModel.discoverTVs()
    }
    
    private fun showPairingDialog() {
        AlertDialog.Builder(this)
            .setTitle("Pairing Kodu")
            .setMessage("TV ekranındaki 6 haneli kodu girin")
            .setView(R.layout.dialog_pairing)
            .setPositiveButton("Gönder") { _, _ ->
                val code = editTextCode.text.toString()
                viewModel.sendPairingCode(currentTV, code)
            }
            .show()
    }
}
```

### Seçenek 2: Native Android Implementation

#### Kotlin/Java ile Direkt Protokol İmplementasyonu

```kotlin
// AndroidTVRemote.kt
class AndroidTVRemote(
    private val tvHost: String,
    private val certificateManager: CertificateManager
) {
    private var pairingSocket: SSLSocket? = null
    private var remoteSocket: SSLSocket? = null
    
    // Pairing
    suspend fun pair(clientName: String): Flow<PairingState> = flow {
        emit(PairingState.Connecting)
        
        // 1. Sertifika oluştur
        val (cert, key) = certificateManager.generateCertificate()
        
        // 2. TLS bağlantısı (Port 6467)
        val sslContext = createSSLContext(cert, key)
        pairingSocket = sslContext.socketFactory
            .createSocket(tvHost, 6467) as SSLSocket
        
        emit(PairingState.Connected)
        
        // 3. Pairing request gönder
        val pairingRequest = PairingMessage.newBuilder()
            .setPairingRequest(
                PairingRequest.newBuilder()
                    .setServiceName("AtvRemoteService")
                    .setClientName(clientName)
            )
            .setStatus(PairingMessage.Status.STATUS_OK)
            .setProtocolVersion(2)
            .build()
        
        pairingSocket?.outputStream?.write(
            pairingRequest.toByteArray()
        )
        
        // 4. Yanıt oku
        val response = PairingMessage.parseDelimitedFrom(
            pairingSocket?.inputStream
        )
        
        if (response.hasPairingRequestAck()) {
            emit(PairingState.CodeRequired)
        }
    }
    
    suspend fun sendPairingCode(code: String) {
        // SHA-256 hash hesapla
        val hash = computeHash(code)
        
        // Secret gönder
        val secret = PairingMessage.newBuilder()
            .setPairingSecret(
                PairingSecret.newBuilder()
                    .setSecret(ByteString.copyFrom(hash))
            )
            .setStatus(PairingMessage.Status.STATUS_OK)
            .setProtocolVersion(2)
            .build()
        
        pairingSocket?.outputStream?.write(secret.toByteArray())
        
        // Yanıt bekle
        val ack = PairingMessage.parseDelimitedFrom(
            pairingSocket?.inputStream
        )
        
        if (ack.hasPairingSecretAck()) {
            // Başarılı! Sertifika kaydet
            certificateManager.saveCertificate(tvHost, cert, key)
        }
    }
    
    // Remote Control
    suspend fun connect() {
        val (cert, key) = certificateManager.loadCertificate(tvHost)
        val sslContext = createSSLContext(cert, key)
        
        remoteSocket = sslContext.socketFactory
            .createSocket(tvHost, 6466) as SSLSocket
        
        // Configure mesajı gönder
        sendConfigureMessage()
        
        // Ping-pong başlat
        startKeepAlive()
    }
    
    fun sendKey(keyCode: Int, direction: RemoteDirection) {
        val keyInject = RemoteMessage.newBuilder()
            .setRemoteKeyInject(
                RemoteKeyInject.newBuilder()
                    .setKeyCode(keyCode)
                    .setDirection(direction)
            )
            .build()
        
        remoteSocket?.outputStream?.write(
            keyInject.toByteArray()
        )
    }
    
    private fun computeHash(code: String): ByteArray {
        val digest = MessageDigest.getInstance("SHA-256")
        
        // Client ve server sertifikalarını al
        val clientCert = certificateManager.getClientCertificate()
        val serverCert = remoteSocket?.session?.peerCertificates?.get(0)
        
        // Hash hesapla
        digest.update(clientCert.publicKey.encoded)
        digest.update(serverCert?.publicKey?.encoded)
        digest.update(code.toByteArray())
        
        return digest.digest()
    }
}

sealed class PairingState {
    object Connecting : PairingState()
    object Connected : PairingState()
    object CodeRequired : PairingState()
    data class Success(val certificate: Certificate) : PairingState()
    data class Error(val message: String) : PairingState()
}
```

#### Protocol Buffers (Protobuf)

**1. Protobuf Tanımları Ekle**

`app/src/main/proto/pairingmessage.proto`:
```protobuf
syntax = "proto2";

package pairing;

message PairingMessage {
  optional PairingRequest pairing_request = 1;
  optional PairingRequestAck pairing_request_ack = 2;
  optional PairingOption pairing_option = 3;
  optional PairingConfiguration pairing_configuration = 4;
  optional PairingSecret pairing_secret = 5;
  optional PairingSecretAck pairing_secret_ack = 6;
  
  optional Status status = 7;
  optional int32 protocol_version = 8;
  
  enum Status {
    STATUS_OK = 200;
    STATUS_BAD_REQUEST = 400;
    STATUS_BAD_SECRET = 401;
  }
}

message PairingRequest {
  optional string service_name = 1;
  optional string client_name = 2;
}

message PairingRequestAck {
  optional string server_name = 1;
}

// ... diğer mesajlar
```

**2. build.gradle Konfigürasyonu**

```gradle
plugins {
    id 'com.google.protobuf' version '0.9.1'
}

dependencies {
    implementation 'com.google.protobuf:protobuf-kotlin:3.21.12'
    implementation 'com.google.protobuf:protobuf-java:3.21.12'
}

protobuf {
    protoc {
        artifact = 'com.google.protobuf:protoc:3.21.12'
    }
    generateProtoTasks {
        all().each { task ->
            task.builtins {
                java {}
                kotlin {}
            }
        }
    }
}
```

#### mDNS Service Discovery

```kotlin
// TVDiscoveryService.kt
class TVDiscoveryService(private val context: Context) {
    private val nsdManager = context.getSystemService(
        Context.NSD_SERVICE
    ) as NsdManager
    
    private val serviceType = "_androidtvremote2._tcp."
    
    fun discoverTVs(callback: (List<AndroidTV>) -> Unit) {
        val discoveryListener = object : NsdManager.DiscoveryListener {
            private val tvs = mutableListOf<AndroidTV>()
            
            override fun onDiscoveryStarted(serviceType: String) {
                Log.d("Discovery", "Started")
            }
            
            override fun onServiceFound(serviceInfo: NsdServiceInfo) {
                Log.d("Discovery", "Found: ${serviceInfo.serviceName}")
                
                // Resolve service
                nsdManager.resolveService(
                    serviceInfo,
                    object : NsdManager.ResolveListener {
                        override fun onResolveFailed(
                            info: NsdServiceInfo,
                            errorCode: Int
                        ) {
                            Log.e("Discovery", "Resolve failed: $errorCode")
                        }
                        
                        override fun onServiceResolved(info: NsdServiceInfo) {
                            val tv = AndroidTV(
                                name = info.serviceName,
                                address = info.host.hostAddress ?: "",
                                port = info.port
                            )
                            tvs.add(tv)
                            callback(tvs)
                        }
                    }
                )
            }
            
            override fun onServiceLost(serviceInfo: NsdServiceInfo) {
                tvs.removeAll { it.name == serviceInfo.serviceName }
                callback(tvs)
            }
            
            override fun onDiscoveryStopped(serviceType: String) {
                Log.d("Discovery", "Stopped")
            }
            
            override fun onStartDiscoveryFailed(
                serviceType: String,
                errorCode: Int
            ) {
                Log.e("Discovery", "Start failed: $errorCode")
            }
            
            override fun onStopDiscoveryFailed(
                serviceType: String,
                errorCode: Int
            ) {
                Log.e("Discovery", "Stop failed: $errorCode")
            }
        }
        
        nsdManager.discoverServices(
            serviceType,
            NsdManager.PROTOCOL_DNS_SD,
            discoveryListener
        )
    }
}
```

#### Certificate Manager

```kotlin
// CertificateManager.kt
class CertificateManager(private val context: Context) {
    private val keyStore = KeyStore.getInstance("AndroidKeyStore").apply {
        load(null)
    }
    
    fun generateCertificate(
        commonName: String = "AndroidTVRemote"
    ): Pair<Certificate, PrivateKey> {
        val keyPairGenerator = KeyPairGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_RSA,
            "AndroidKeyStore"
        )
        
        val spec = KeyGenParameterSpec.Builder(
            commonName,
            KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        )
            .setKeySize(2048)
            .setDigests(KeyProperties.DIGEST_SHA256)
            .setCertificateSubject(X500Principal("CN=$commonName"))
            .setCertificateSerialNumber(BigInteger.ONE)
            .setCertificateNotBefore(Date())
            .setCertificateNotAfter(Date(System.currentTimeMillis() + 
                365L * 24 * 60 * 60 * 1000))
            .build()
        
        keyPairGenerator.initialize(spec)
        val keyPair = keyPairGenerator.generateKeyPair()
        
        val cert = keyStore.getCertificate(commonName)
        return Pair(cert, keyPair.private)
    }
    
    fun saveCertificate(
        tvHost: String,
        cert: Certificate,
        key: PrivateKey
    ) {
        val prefs = context.getSharedPreferences(
            "tv_certificates",
            Context.MODE_PRIVATE
        )
        
        prefs.edit()
            .putString("cert_$tvHost", cert.encoded.toBase64())
            .putString("key_$tvHost", key.encoded.toBase64())
            .apply()
    }
    
    fun loadCertificate(
        tvHost: String
    ): Pair<Certificate, PrivateKey>? {
        val prefs = context.getSharedPreferences(
            "tv_certificates",
            Context.MODE_PRIVATE
        )
        
        val certData = prefs.getString("cert_$tvHost", null)
            ?.fromBase64() ?: return null
        val keyData = prefs.getString("key_$tvHost", null)
            ?.fromBase64() ?: return null
        
        val certFactory = CertificateFactory.getInstance("X.509")
        val cert = certFactory.generateCertificate(
            ByteArrayInputStream(certData)
        )
        
        val keyFactory = KeyFactory.getInstance("RSA")
        val key = keyFactory.generatePrivate(
            PKCS8EncodedKeySpec(keyData)
        )
        
        return Pair(cert, key)
    }
}
```

### Seçenek 3: React Native / Flutter

#### React Native

```javascript
// AndroidTVRemote.ts
import { NativeModules, NativeEventEmitter } from 'react-native';

const { AndroidTVRemoteModule } = NativeModules;
const remoteEmitter = new NativeEventEmitter(AndroidTVRemoteModule);

export class AndroidTVRemote {
    constructor(tvHost: string) {
        this.tvHost = tvHost;
    }
    
    async discoverTVs(): Promise<AndroidTV[]> {
        return await AndroidTVRemoteModule.discoverTVs();
    }
    
    async connect(cert?: Certificate): Promise<boolean> {
        const needsPairing = await AndroidTVRemoteModule.connect(
            this.tvHost,
            cert
        );
        
        if (needsPairing) {
            // Listen for pairing code
            remoteEmitter.addListener('needsPairingCode', () => {
                // Show dialog
            });
        }
        
        return !needsPairing;
    }
    
    async sendPairingCode(code: string): Promise<Certificate> {
        return await AndroidTVRemoteModule.sendPairingCode(
            this.tvHost,
            code
        );
    }
    
    async sendKey(keyCode: number, direction: number = 2) {
        await AndroidTVRemoteModule.sendKey(
            this.tvHost,
            keyCode,
            direction
        );
    }
}
```

#### Flutter

```dart
// android_tv_remote.dart
import 'package:flutter/services.dart';

class AndroidTVRemote {
  static const platform = MethodChannel('com.example.androidtv/remote');
  
  Future<List<AndroidTV>> discoverTVs() async {
    final List<dynamic> tvs = await platform.invokeMethod('discoverTVs');
    return tvs.map((tv) => AndroidTV.fromJson(tv)).toList();
  }
  
  Future<bool> connect(String tvHost, {Certificate? cert}) async {
    return await platform.invokeMethod('connect', {
      'tvHost': tvHost,
      'cert': cert?.toJson(),
    });
  }
  
  Future<Certificate> sendPairingCode(String tvHost, String code) async {
    final result = await platform.invokeMethod('sendPairingCode', {
      'tvHost': tvHost,
      'code': code,
    });
    return Certificate.fromJson(result);
  }
  
  Future<void> sendKey(String tvHost, int keyCode, {int direction = 2}) async {
    await platform.invokeMethod('sendKey', {
      'tvHost': tvHost,
      'keyCode': keyCode,
      'direction': direction,
    });
  }
}
```

---

## 🔐 Güvenlik

### TLS Sertifika Yönetimi

**Self-Signed Sertifikalar**:
- Client kendi sertifikasını oluşturur
- TV de kendi sertifikasını kullanır
- İlk pairing'de karşılıklı güven oluşur

**Sertifika Saklama**:
```javascript
// Node.js
const certPath = path.join(__dirname, 'config', `cert_${tvIP}.json`);
fs.writeFileSync(certPath, JSON.stringify({
    key: privateKey,
    cert: certificate
}));

// Android
SharedPreferences.Editor.putString("cert_$tvIP", certBase64)
```

### Pairing Kod Doğrulama

**SHA-256 Hash**:
```
hash = SHA256(
    client_cert.modulus + 
    client_cert.exponent + 
    server_cert.modulus + 
    server_cert.exponent + 
    pairing_code
)

// İlk byte kontrolü
if hash[0] == code_bytes[0]:
    valid = true
```

Bu yöntem brute-force saldırılarını zorlaştırır.

### Network Security

**Öneriler**:
1. Sadece güvenilir ağlarda kullanın
2. Sertifikaları güvenli saklayın
3. Certificate pinning kullanın (Android)
4. Man-in-the-middle saldırılarına dikkat

---

## 🐛 Hata Yönetimi

### Yaygın Hatalar

#### 1. SSL Alert 46 (Certificate Unknown)

**Neden**: Pairing yapılmadan port 6466'ya bağlanmaya çalışılıyor

**Çözüm**:
```javascript
// Önce pairing yap (port 6467)
await pairingManager.start();

// Sonra remote bağlan (port 6466)
await remoteManager.start();
```

#### 2. ECONNREFUSED

**Neden**: TV hazır değil veya port kapalı

**Çözüm**:
```javascript
androidRemote.on('error', async (error) => {
    if (error.code === 'ECONNREFUSED') {
        // 1 saniye bekle ve tekrar dene
        await new Promise(resolve => setTimeout(resolve, 1000));
        await androidRemote.start();
    }
});
```

#### 3. TV Bulunamıyor

**Neden**: mDNS servis yayınlanmıyor

**Çözüm**:
```javascript
// Manuel IP girişi
const tv = {
    name: 'Manuel',
    address: '192.168.1.100',
    port: 6466
};
```

#### 4. Pairing Timeout

**Neden**: Kullanıcı 30 saniye içinde kod girmedi

**Çözüm**:
```javascript
setTimeout(() => {
    if (!pairingComplete) {
        socket.destroy();
        reject(new Error('Pairing timeout'));
    }
}, 30000);
```

### Logging

**Debug Mode**:
```javascript
// Tüm mesajları logla
socket.on('data', (data) => {
    console.log('Received:', data.toString('hex'));
    console.log('Decoded:', decodeMessage(data));
});
```

---

## 📚 Kaynaklar

### Resmi Dokümantasyon
- [Android KeyEvent](https://developer.android.com/reference/android/view/KeyEvent)
- [Protocol Buffers](https://protobuf.dev/)
- [mDNS/DNS-SD](https://www.rfc-editor.org/rfc/rfc6763)

### Kütüphaneler
- [androidtv-remote (NPM)](https://www.npmjs.com/package/androidtv-remote)
- [louis49/androidtv-remote (GitHub)](https://github.com/louis49/androidtv-remote)
- [node-forge (SSL)](https://github.com/digitalbazaar/forge)
- [bonjour (mDNS)](https://github.com/watson/bonjour)

### Protokol Referansları
- [Google TV Remote Protocol v2](https://github.com/Aymkdn/assistant-freebox-cloud/wiki/Google-TV-(aka-Android-TV)-Remote-Control-(v2))
- [Android TV Remote Proto](https://github.com/Aymkdn/assistant-freebox-cloud/tree/master/proto)

---

## 🎯 Sonuç

Bu dokümantasyon, Android TV Remote Control Protocol v2'nin tam implementasyonunu ve Android entegrasyonunu açıklar. Protokol karmaşık olsa da, resmi `androidtv-remote` kütüphanesi ile Node.js'te kullanımı kolaydır. Android uygulamalara entegrasyon için REST API veya native implementasyon seçenekleri mevcuttur.

**Önemli Noktalar**:
1. ✅ İki fazlı bağlantı: Pairing (6467) → Remote (6466)
2. ✅ Protocol Buffers mesaj formatı
3. ✅ TLS sertifika güvenliği
4. ✅ mDNS otomatik keşif
5. ✅ Sertifika önbellekleme

**Android Entegrasyonu İçin En İyi Yol**:
- Prototip/Test için: Node.js Backend + REST API
- Production için: Native Kotlin implementasyonu
- Cross-platform için: React Native/Flutter bridge

---

**Son Güncelleme**: 17 Kasım 2025
**Versiyon**: 1.0.0
