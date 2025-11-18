# 📱 Android TV Remote - Android Entegrasyon Rehberi

## 🎯 Giriş

Bu rehber, mevcut Node.js Android TV Remote uygulamasını bir Android uygulamasına entegre etmenin **3 farklı yolunu** detaylı kod örnekleriyle açıklar.

---

## 📑 İçindekiler

1. [Yöntem 1: Node.js Backend + Android Frontend (Hibrit)](#yöntem-1-nodejs-backend--android-frontend-hibrit)
2. [Yöntem 2: Native Kotlin/Java Implementasyonu](#yöntem-2-native-kotlinjava-implementasyonu)
3. [Yöntem 3: React Native Bridge](#yöntem-3-react-native-bridge)
4. [Karşılaştırma ve Öneriler](#karşılaştırma-ve-öneriler)

---

## Yöntem 1: Node.js Backend + Android Frontend (Hibrit)

### 🏗️ Mimari

```
┌──────────────────┐      HTTP/REST      ┌──────────────────┐
│  Android App     │ ◀─────────────────▶ │  Node.js Server  │
│  (Kotlin/Java)   │                     │  (Express.js)    │
└──────────────────┘                     └────────┬─────────┘
                                                  │
                                                  │ TLS
                                                  │
                                         ┌────────▼─────────┐
                                         │   Android TV     │
                                         └──────────────────┘
```

### ✅ Avantajlar
- ✅ Mevcut Node.js kodunu kullanır
- ✅ Hızlı geliştirme
- ✅ Kolay debug
- ✅ Web dashboard eklenebilir

### ❌ Dezavantajlar
- ❌ İki bileşen (Android + Node.js) gerekli
- ❌ Ek sunucu maliyeti
- ❌ Network overhead
- ❌ Offline çalışmaz

---

### 📦 Adım 1: Node.js REST API Sunucusu

#### `server.js` (Express.js)

```javascript
import express from 'express';
import cors from 'cors';
import { AndroidRemote, RemoteKeyCode, RemoteDirection } from 'androidtv-remote';
import { discoverTVs } from './tvDiscovery.js';
import { TVCommands } from './tvCommands.js';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Active connections: Map<tvIP, AndroidRemote>
const connections = new Map();

// Certificate storage
const CERT_DIR = './config';

/**
 * GET /api/tvs
 * TV'leri keşfet ve listele
 */
app.get('/api/tvs', async (req, res) => {
    try {
        const tvList = await discoverTVs();
        res.json({
            success: true,
            tvs: tvList
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/connect
 * TV'ye bağlan
 * Body: { tvIP: string, tvPort: number, cert?: { key, cert } }
 */
app.post('/api/connect', async (req, res) => {
    const { tvIP, tvPort = 6466, cert } = req.body;
    
    if (!tvIP) {
        return res.status(400).json({
            success: false,
            error: 'tvIP required'
        });
    }
    
    try {
        // Sertifika yükle (varsa)
        let loadedCert = cert;
        if (!loadedCert) {
            const certPath = path.join(CERT_DIR, `cert_${tvIP}.json`);
            if (fs.existsSync(certPath)) {
                loadedCert = JSON.parse(fs.readFileSync(certPath, 'utf8'));
            }
        }
        
        // AndroidRemote oluştur
        const remote = new AndroidRemote(tvIP, {
            pairing_port: 6467,
            remote_port: tvPort,
            name: 'AndroidApp',
            cert: loadedCert || {}
        });
        
        // Event handlers
        remote.on('secret', () => {
            // Pairing code gerekli
            res.json({
                success: true,
                needsCode: true
            });
        });
        
        remote.on('powered', (powered) => {
            console.log(`TV ${tvIP} powered: ${powered}`);
        });
        
        remote.on('volume', (volume) => {
            console.log(`TV ${tvIP} volume:`, volume);
        });
        
        remote.on('current_app', (app) => {
            console.log(`TV ${tvIP} app:`, app);
        });
        
        remote.on('error', (error) => {
            console.error(`TV ${tvIP} error:`, error);
            connections.delete(tvIP);
        });
        
        remote.on('ready', () => {
            // Bağlantı hazır
            connections.set(tvIP, remote);
            
            // Sertifika kaydet
            const newCert = remote.getCertificate();
            if (newCert && newCert.key && newCert.cert) {
                const certPath = path.join(CERT_DIR, `cert_${tvIP}.json`);
                fs.writeFileSync(certPath, JSON.stringify(newCert, null, 2));
            }
            
            if (!res.headersSent) {
                res.json({
                    success: true,
                    needsCode: false,
                    cert: newCert
                });
            }
        });
        
        // Bağlantıyı başlat
        await remote.start();
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/sendCode
 * Pairing kodu gönder
 * Body: { tvIP: string, code: string }
 */
app.post('/api/sendCode', (req, res) => {
    const { tvIP, code } = req.body;
    
    if (!tvIP || !code) {
        return res.status(400).json({
            success: false,
            error: 'tvIP and code required'
        });
    }
    
    const remote = connections.get(tvIP);
    if (!remote) {
        return res.status(404).json({
            success: false,
            error: 'TV not connected. Call /api/connect first.'
        });
    }
    
    try {
        remote.sendCode(code);
        res.json({
            success: true,
            message: 'Code sent. Waiting for verification...'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/command
 * Komut gönder
 * Body: { tvIP: string, keyCode: number, direction?: number }
 */
app.post('/api/command', (req, res) => {
    const { tvIP, keyCode, direction = RemoteDirection.SHORT } = req.body;
    
    if (!tvIP || keyCode === undefined) {
        return res.status(400).json({
            success: false,
            error: 'tvIP and keyCode required'
        });
    }
    
    const remote = connections.get(tvIP);
    if (!remote) {
        return res.status(404).json({
            success: false,
            error: 'TV not connected'
        });
    }
    
    try {
        remote.sendKey(keyCode, direction);
        res.json({
            success: true,
            message: 'Command sent'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/commandByName
 * İsme göre komut gönder
 * Body: { tvIP: string, commandName: string }
 */
app.post('/api/commandByName', (req, res) => {
    const { tvIP, commandName } = req.body;
    
    if (!tvIP || !commandName) {
        return res.status(400).json({
            success: false,
            error: 'tvIP and commandName required'
        });
    }
    
    const remote = connections.get(tvIP);
    if (!remote) {
        return res.status(404).json({
            success: false,
            error: 'TV not connected'
        });
    }
    
    try {
        // Komutu bul
        let command = null;
        for (const category of Object.values(TVCommands)) {
            if (category[commandName]) {
                command = category[commandName];
                break;
            }
        }
        
        if (!command) {
            return res.status(404).json({
                success: false,
                error: `Command '${commandName}' not found`
            });
        }
        
        remote.sendKey(command.code, RemoteDirection.SHORT);
        res.json({
            success: true,
            message: `Command '${commandName}' sent`
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/commands
 * Tüm komutları listele
 */
app.get('/api/commands', (req, res) => {
    const allCommands = {};
    for (const [category, commands] of Object.entries(TVCommands)) {
        allCommands[category] = Object.entries(commands).map(([key, value]) => ({
            key,
            code: value.code,
            name: value.name,
            icon: value.icon
        }));
    }
    
    res.json({
        success: true,
        commands: allCommands
    });
});

/**
 * DELETE /api/disconnect
 * TV bağlantısını kes
 * Body: { tvIP: string }
 */
app.delete('/api/disconnect', (req, res) => {
    const { tvIP } = req.body;
    
    if (!tvIP) {
        return res.status(400).json({
            success: false,
            error: 'tvIP required'
        });
    }
    
    const remote = connections.get(tvIP);
    if (remote) {
        remote.stop();
        connections.delete(tvIP);
    }
    
    res.json({
        success: true,
        message: 'Disconnected'
    });
});

// Server başlat
app.listen(PORT, () => {
    console.log(`🚀 Android TV Remote API Server running on http://localhost:${PORT}`);
    console.log(`📡 Endpoints:`);
    console.log(`   GET  /api/tvs              - Discover TVs`);
    console.log(`   POST /api/connect          - Connect to TV`);
    console.log(`   POST /api/sendCode         - Send pairing code`);
    console.log(`   POST /api/command          - Send key command`);
    console.log(`   POST /api/commandByName    - Send command by name`);
    console.log(`   GET  /api/commands         - List all commands`);
    console.log(`   DELETE /api/disconnect     - Disconnect from TV`);
});
```

#### `package.json`

```json
{
  "name": "android-tv-remote-api",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "androidtv-remote": "^1.0.0",
    "bonjour": "^3.5.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
```

---

### 📱 Adım 2: Android Uygulaması

#### Gradle Dependencies

`app/build.gradle`:

```gradle
dependencies {
    // Retrofit - REST API
    implementation 'com.squareup.retrofit2:retrofit:2.9.0'
    implementation 'com.squareup.retrofit2:converter-gson:2.9.0'
    
    // OkHttp - HTTP client
    implementation 'com.squareup.okhttp3:okhttp:4.11.0'
    implementation 'com.squareup.okhttp3:logging-interceptor:4.11.0'
    
    // Kotlin Coroutines
    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3'
    
    // ViewModel & LiveData
    implementation 'androidx.lifecycle:lifecycle-viewmodel-ktx:2.6.2'
    implementation 'androidx.lifecycle:lifecycle-livedata-ktx:2.6.2'
    
    // Material Design
    implementation 'com.google.android.material:material:1.10.0'
}
```

#### Data Models

`models/AndroidTV.kt`:

```kotlin
data class AndroidTV(
    val name: String,
    val address: String,
    val port: Int
)

data class TVCommand(
    val key: String,
    val code: Int,
    val name: String,
    val icon: String
)

data class Certificate(
    val key: String,
    val cert: String
)
```

#### API Interface

`network/TVRemoteApi.kt`:

```kotlin
import retrofit2.Response
import retrofit2.http.*

interface TVRemoteApi {
    
    @GET("/api/tvs")
    suspend fun getTVList(): Response<TVListResponse>
    
    @POST("/api/connect")
    suspend fun connectTV(@Body request: ConnectRequest): Response<ConnectResponse>
    
    @POST("/api/sendCode")
    suspend fun sendPairingCode(@Body request: CodeRequest): Response<BaseResponse>
    
    @POST("/api/command")
    suspend fun sendCommand(@Body request: CommandRequest): Response<BaseResponse>
    
    @POST("/api/commandByName")
    suspend fun sendCommandByName(@Body request: CommandByNameRequest): Response<BaseResponse>
    
    @GET("/api/commands")
    suspend fun getAllCommands(): Response<CommandsResponse>
    
    @HTTP(method = "DELETE", path = "/api/disconnect", hasBody = true)
    suspend fun disconnect(@Body request: DisconnectRequest): Response<BaseResponse>
}

// Request/Response models
data class TVListResponse(
    val success: Boolean,
    val tvs: List<AndroidTV>
)

data class ConnectRequest(
    val tvIP: String,
    val tvPort: Int = 6466,
    val cert: Certificate? = null
)

data class ConnectResponse(
    val success: Boolean,
    val needsCode: Boolean,
    val cert: Certificate? = null,
    val error: String? = null
)

data class CodeRequest(
    val tvIP: String,
    val code: String
)

data class CommandRequest(
    val tvIP: String,
    val keyCode: Int,
    val direction: Int = 2
)

data class CommandByNameRequest(
    val tvIP: String,
    val commandName: String
)

data class DisconnectRequest(
    val tvIP: String
)

data class CommandsResponse(
    val success: Boolean,
    val commands: Map<String, List<TVCommand>>
)

data class BaseResponse(
    val success: Boolean,
    val message: String? = null,
    val error: String? = null
)
```

#### Retrofit Client

`network/RetrofitClient.kt`:

```kotlin
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {
    
    private const val BASE_URL = "http://192.168.1.100:3000"  // Node.js sunucu IP
    
    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BODY
    }
    
    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(loggingInterceptor)
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()
    
    private val retrofit = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(okHttpClient)
        .addConverterFactory(GsonConverterFactory.create())
        .build()
    
    val api: TVRemoteApi = retrofit.create(TVRemoteApi::class.java)
}
```

#### Repository

`repository/TVRemoteRepository.kt`:

```kotlin
import android.content.Context
import android.content.SharedPreferences
import com.google.gson.Gson

class TVRemoteRepository(context: Context) {
    
    private val api = RetrofitClient.api
    private val prefs: SharedPreferences = context.getSharedPreferences(
        "tv_remote_prefs",
        Context.MODE_PRIVATE
    )
    private val gson = Gson()
    
    // TV Discovery
    suspend fun discoverTVs(): Result<List<AndroidTV>> {
        return try {
            val response = api.getTVList()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()!!.tvs)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Unknown error"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Connect to TV
    suspend fun connectToTV(tv: AndroidTV): Result<ConnectResponse> {
        return try {
            // Load saved certificate
            val cert = loadCertificate(tv.address)
            
            val response = api.connectTV(ConnectRequest(
                tvIP = tv.address,
                tvPort = tv.port,
                cert = cert
            ))
            
            if (response.isSuccessful && response.body()?.success == true) {
                val body = response.body()!!
                
                // Save certificate if provided
                body.cert?.let { saveCertificate(tv.address, it) }
                
                Result.success(body)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Connection failed"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Send pairing code
    suspend fun sendPairingCode(tvIP: String, code: String): Result<Unit> {
        return try {
            val response = api.sendPairingCode(CodeRequest(tvIP, code))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Invalid code"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Send command
    suspend fun sendCommand(tvIP: String, keyCode: Int): Result<Unit> {
        return try {
            val response = api.sendCommand(CommandRequest(tvIP, keyCode))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Command failed"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Send command by name
    suspend fun sendCommandByName(tvIP: String, commandName: String): Result<Unit> {
        return try {
            val response = api.sendCommandByName(CommandByNameRequest(tvIP, commandName))
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(Unit)
            } else {
                Result.failure(Exception(response.body()?.error ?: "Command not found"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Get all commands
    suspend fun getAllCommands(): Result<Map<String, List<TVCommand>>> {
        return try {
            val response = api.getAllCommands()
            if (response.isSuccessful && response.body()?.success == true) {
                Result.success(response.body()!!.commands)
            } else {
                Result.failure(Exception("Failed to fetch commands"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Disconnect
    suspend fun disconnect(tvIP: String): Result<Unit> {
        return try {
            val response = api.disconnect(DisconnectRequest(tvIP))
            if (response.isSuccessful) {
                Result.success(Unit)
            } else {
                Result.failure(Exception("Disconnect failed"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    // Certificate management
    private fun saveCertificate(tvIP: String, cert: Certificate) {
        val json = gson.toJson(cert)
        prefs.edit().putString("cert_$tvIP", json).apply()
    }
    
    private fun loadCertificate(tvIP: String): Certificate? {
        val json = prefs.getString("cert_$tvIP", null) ?: return null
        return try {
            gson.fromJson(json, Certificate::class.java)
        } catch (e: Exception) {
            null
        }
    }
}
```

#### ViewModel

`viewmodel/RemoteViewModel.kt`:

```kotlin
import androidx.lifecycle.*
import kotlinx.coroutines.launch

class RemoteViewModel(private val repository: TVRemoteRepository) : ViewModel() {
    
    private val _tvList = MutableLiveData<List<AndroidTV>>()
    val tvList: LiveData<List<AndroidTV>> = _tvList
    
    private val _connectionState = MutableLiveData<ConnectionState>()
    val connectionState: LiveData<ConnectionState> = _connectionState
    
    private val _error = MutableLiveData<String?>()
    val error: LiveData<String?> = _error
    
    private val _commands = MutableLiveData<Map<String, List<TVCommand>>>()
    val commands: LiveData<Map<String, List<TVCommand>>> = _commands
    
    var currentTVIP: String? = null
    
    fun discoverTVs() = viewModelScope.launch {
        _connectionState.value = ConnectionState.DISCOVERING
        
        repository.discoverTVs()
            .onSuccess { tvs ->
                _tvList.value = tvs
                _connectionState.value = ConnectionState.IDLE
            }
            .onFailure { e ->
                _error.value = "TV bulunamadı: ${e.message}"
                _connectionState.value = ConnectionState.ERROR
            }
    }
    
    fun connectToTV(tv: AndroidTV) = viewModelScope.launch {
        _connectionState.value = ConnectionState.CONNECTING
        currentTVIP = tv.address
        
        repository.connectToTV(tv)
            .onSuccess { response ->
                if (response.needsCode) {
                    _connectionState.value = ConnectionState.PAIRING_REQUIRED
                } else {
                    _connectionState.value = ConnectionState.CONNECTED
                    loadCommands()
                }
            }
            .onFailure { e ->
                _error.value = "Bağlantı hatası: ${e.message}"
                _connectionState.value = ConnectionState.ERROR
            }
    }
    
    fun sendPairingCode(code: String) = viewModelScope.launch {
        val tvIP = currentTVIP ?: return@launch
        
        _connectionState.value = ConnectionState.PAIRING
        
        repository.sendPairingCode(tvIP, code)
            .onSuccess {
                _connectionState.value = ConnectionState.CONNECTED
                loadCommands()
            }
            .onFailure { e ->
                _error.value = "Geçersiz kod: ${e.message}"
                _connectionState.value = ConnectionState.PAIRING_REQUIRED
            }
    }
    
    fun sendCommand(keyCode: Int) = viewModelScope.launch {
        val tvIP = currentTVIP ?: return@launch
        
        repository.sendCommand(tvIP, keyCode)
            .onFailure { e ->
                _error.value = "Komut hatası: ${e.message}"
            }
    }
    
    fun sendCommandByName(commandName: String) = viewModelScope.launch {
        val tvIP = currentTVIP ?: return@launch
        
        repository.sendCommandByName(tvIP, commandName)
            .onFailure { e ->
                _error.value = "Komut hatası: ${e.message}"
            }
    }
    
    private fun loadCommands() = viewModelScope.launch {
        repository.getAllCommands()
            .onSuccess { cmds ->
                _commands.value = cmds
            }
            .onFailure { e ->
                _error.value = "Komutlar yüklenemedi: ${e.message}"
            }
    }
    
    fun disconnect() = viewModelScope.launch {
        val tvIP = currentTVIP ?: return@launch
        
        repository.disconnect(tvIP)
        _connectionState.value = ConnectionState.IDLE
        currentTVIP = null
    }
}

enum class ConnectionState {
    IDLE,
    DISCOVERING,
    CONNECTING,
    PAIRING_REQUIRED,
    PAIRING,
    CONNECTED,
    ERROR
}

// ViewModel Factory
class RemoteViewModelFactory(
    private val repository: TVRemoteRepository
) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(RemoteViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return RemoteViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}
```

#### Activity

`ui/RemoteActivity.kt`:

```kotlin
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.activity.viewModels
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.GridLayoutManager
import com.example.androidtvremote.databinding.ActivityRemoteBinding

class RemoteActivity : AppCompatActivity() {
    
    private lateinit var binding: ActivityRemoteBinding
    private val repository by lazy { TVRemoteRepository(this) }
    private val viewModel: RemoteViewModel by viewModels {
        RemoteViewModelFactory(repository)
    }
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityRemoteBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        setupObservers()
        setupButtons()
        
        // Auto-discover TVs
        viewModel.discoverTVs()
    }
    
    private fun setupObservers() {
        // TV List
        viewModel.tvList.observe(this) { tvs ->
            if (tvs.isNotEmpty()) {
                showTVSelectionDialog(tvs)
            }
        }
        
        // Connection State
        viewModel.connectionState.observe(this) { state ->
            when (state) {
                ConnectionState.IDLE -> {
                    binding.progressBar.visibility = View.GONE
                    binding.remoteLayout.visibility = View.GONE
                }
                ConnectionState.DISCOVERING -> {
                    binding.progressBar.visibility = View.VISIBLE
                    binding.statusText.text = "TV'ler aranıyor..."
                }
                ConnectionState.CONNECTING -> {
                    binding.progressBar.visibility = View.VISIBLE
                    binding.statusText.text = "Bağlanıyor..."
                }
                ConnectionState.PAIRING_REQUIRED -> {
                    binding.progressBar.visibility = View.GONE
                    showPairingDialog()
                }
                ConnectionState.PAIRING -> {
                    binding.progressBar.visibility = View.VISIBLE
                    binding.statusText.text = "Kod doğrulanıyor..."
                }
                ConnectionState.CONNECTED -> {
                    binding.progressBar.visibility = View.GONE
                    binding.remoteLayout.visibility = View.VISIBLE
                    binding.statusText.text = "Bağlı ✓"
                }
                ConnectionState.ERROR -> {
                    binding.progressBar.visibility = View.GONE
                }
            }
        }
        
        // Errors
        viewModel.error.observe(this) { error ->
            error?.let {
                Toast.makeText(this, it, Toast.LENGTH_LONG).show()
            }
        }
    }
    
    private fun setupButtons() {
        // Navigation
        binding.btnUp.setOnClickListener { viewModel.sendCommand(19) }     // DPAD_UP
        binding.btnDown.setOnClickListener { viewModel.sendCommand(20) }   // DPAD_DOWN
        binding.btnLeft.setOnClickListener { viewModel.sendCommand(21) }   // DPAD_LEFT
        binding.btnRight.setOnClickListener { viewModel.sendCommand(22) }  // DPAD_RIGHT
        binding.btnCenter.setOnClickListener { viewModel.sendCommand(23) } // DPAD_CENTER
        
        // System
        binding.btnHome.setOnClickListener { viewModel.sendCommand(3) }    // HOME
        binding.btnBack.setOnClickListener { viewModel.sendCommand(4) }    // BACK
        binding.btnMenu.setOnClickListener { viewModel.sendCommand(82) }   // MENU
        
        // Volume
        binding.btnVolumeUp.setOnClickListener { viewModel.sendCommand(24) }    // VOLUME_UP
        binding.btnVolumeDown.setOnClickListener { viewModel.sendCommand(25) }  // VOLUME_DOWN
        binding.btnMute.setOnClickListener { viewModel.sendCommand(164) }       // MUTE
        
        // Media
        binding.btnPlay.setOnClickListener { viewModel.sendCommand(126) }       // PLAY
        binding.btnPause.setOnClickListener { viewModel.sendCommand(127) }      // PAUSE
        
        // Disconnect
        binding.btnDisconnect.setOnClickListener {
            viewModel.disconnect()
            finish()
        }
    }
    
    private fun showTVSelectionDialog(tvs: List<AndroidTV>) {
        val tvNames = tvs.map { "${it.name} (${it.address})" }.toTypedArray()
        
        AlertDialog.Builder(this)
            .setTitle("TV Seçin")
            .setItems(tvNames) { _, which ->
                val selectedTV = tvs[which]
                viewModel.connectToTV(selectedTV)
            }
            .setCancelable(false)
            .show()
    }
    
    private fun showPairingDialog() {
        val input = android.widget.EditText(this).apply {
            hint = "ABC123"
            inputType = android.text.InputType.TYPE_CLASS_TEXT or 
                        android.text.InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS
        }
        
        AlertDialog.Builder(this)
            .setTitle("Pairing Kodu")
            .setMessage("TV ekranındaki 6 haneli kodu girin:")
            .setView(input)
            .setPositiveButton("Gönder") { _, _ ->
                val code = input.text.toString()
                if (code.length == 6) {
                    viewModel.sendPairingCode(code)
                } else {
                    Toast.makeText(this, "6 haneli kod girin", Toast.LENGTH_SHORT).show()
                }
            }
            .setCancelable(false)
            .show()
    }
}
```

#### Layout

`res/layout/activity_remote.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<androidx.constraintlayout.widget.ConstraintLayout 
    xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:padding="16dp">
    
    <!-- Status -->
    <ProgressBar
        android:id="@+id/progressBar"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        app:layout_constraintTop_toTopOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintEnd_toEndOf="parent"
        android:visibility="gone"/>
    
    <TextView
        android:id="@+id/statusText"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="Bağlantı bekleniyor..."
        android:textSize="16sp"
        app:layout_constraintTop_toBottomOf="@id/progressBar"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintEnd_toEndOf="parent"
        android:layout_marginTop="16dp"/>
    
    <!-- Remote Control Layout -->
    <LinearLayout
        android:id="@+id/remoteLayout"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:orientation="vertical"
        android:gravity="center"
        android:visibility="gone"
        app:layout_constraintTop_toBottomOf="@id/statusText"
        app:layout_constraintBottom_toBottomOf="parent"
        android:layout_marginTop="32dp">
        
        <!-- D-Pad -->
        <GridLayout
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:columnCount="3"
            android:rowCount="3">
            
            <Space android:layout_width="80dp" android:layout_height="80dp"/>
            
            <Button
                android:id="@+id/btnUp"
                android:layout_width="80dp"
                android:layout_height="80dp"
                android:text="▲"/>
            
            <Space android:layout_width="80dp" android:layout_height="80dp"/>
            
            <Button
                android:id="@+id/btnLeft"
                android:layout_width="80dp"
                android:layout_height="80dp"
                android:text="◀"/>
            
            <Button
                android:id="@+id/btnCenter"
                android:layout_width="80dp"
                android:layout_height="80dp"
                android:text="OK"/>
            
            <Button
                android:id="@+id/btnRight"
                android:layout_width="80dp"
                android:layout_height="80dp"
                android:text="▶"/>
            
            <Space android:layout_width="80dp" android:layout_height="80dp"/>
            
            <Button
                android:id="@+id/btnDown"
                android:layout_width="80dp"
                android:layout_height="80dp"
                android:text="▼"/>
            
            <Space android:layout_width="80dp" android:layout_height="80dp"/>
        </GridLayout>
        
        <!-- System Buttons -->
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="horizontal"
            android:gravity="center"
            android:layout_marginTop="32dp">
            
            <Button
                android:id="@+id/btnHome"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="🏠 Home"/>
            
            <Button
                android:id="@+id/btnBack"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="← Back"
                android:layout_marginStart="16dp"/>
            
            <Button
                android:id="@+id/btnMenu"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="☰ Menu"
                android:layout_marginStart="16dp"/>
        </LinearLayout>
        
        <!-- Volume Buttons -->
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="horizontal"
            android:gravity="center"
            android:layout_marginTop="16dp">
            
            <Button
                android:id="@+id/btnVolumeUp"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="🔊 Vol+"/>
            
            <Button
                android:id="@+id/btnVolumeDown"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="🔉 Vol-"
                android:layout_marginStart="16dp"/>
            
            <Button
                android:id="@+id/btnMute"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="🔇 Mute"
                android:layout_marginStart="16dp"/>
        </LinearLayout>
        
        <!-- Media Buttons -->
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="horizontal"
            android:gravity="center"
            android:layout_marginTop="16dp">
            
            <Button
                android:id="@+id/btnPlay"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="▶ Play"/>
            
            <Button
                android:id="@+id/btnPause"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="⏸ Pause"
                android:layout_marginStart="16dp"/>
        </LinearLayout>
        
        <!-- Disconnect Button -->
        <Button
            android:id="@+id/btnDisconnect"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Bağlantıyı Kes"
            android:layout_marginTop="32dp"
            style="@style/Widget.MaterialComponents.Button.OutlinedButton"/>
    </LinearLayout>
    
</androidx.constraintlayout.widget.ConstraintLayout>
```

---

### 🚀 Kullanım

1. **Node.js sunucuyu başlat**:
   ```bash
   cd remoteOzgunNode
   npm start
   ```

2. **Android uygulamayı çalıştır**:
   - Android Studio'da projeyi aç
   - `RetrofitClient.BASE_URL`'i Node.js sunucunun IP'sine ayarla
   - Uygulamayı çalıştır

3. **Akış**:
   - Uygulama açılır → TV'ler otomatik bulunur
   - TV seçilir → Bağlantı kurulur
   - Eğer ilk kullanımsa → Pairing kodu girişi
   - Bağlantı hazır → Kumanda kullanılabilir

---

## Yöntem 2: Native Kotlin/Java Implementasyonu

Bu yöntem, Node.js kullanmadan **tamamen Android native** olarak protokolü implemente eder.

### ✅ Avantajlar
- ✅ Tek bileşen (sadece Android)
- ✅ Offline çalışır
- ✅ Daha hızlı
- ✅ Daha iyi performans

### ❌ Dezavantajlar
- ❌ Protokol bilgisi gerekli
- ❌ Protobuf implementasyonu
- ❌ TLS/SSL yönetimi
- ❌ Daha uzun geliştirme süresi

*Detaylı implementasyon için `TECHNICAL_DOCUMENTATION.md` dosyasındaki "Native Android Implementation" bölümüne bakın.*

---

## Yöntem 3: React Native Bridge

React Native kullanıyorsanız, Node.js kodunu bridge ile kullanabilirsiniz.

### ✅ Avantajlar
- ✅ Cross-platform (iOS + Android)
- ✅ Mevcut Node.js kodunu kullanır
- ✅ JavaScript/TypeScript ile geliştirme

### ❌ Dezavantajlar
- ❌ React Native bilgisi gerekli
- ❌ Native bridge karmaşıklığı
- ❌ iOS için ekstra çalışma

*Detaylı implementasyon için `TECHNICAL_DOCUMENTATION.md` dosyasındaki "React Native" bölümüne bakın.*

---

## Karşılaştırma ve Öneriler

| Kriter | Hibrit (REST API) | Native Kotlin | React Native |
|--------|-------------------|---------------|--------------|
| **Geliştirme Süresi** | ⭐⭐⭐⭐⭐ (En hızlı) | ⭐⭐ (Uzun) | ⭐⭐⭐⭐ |
| **Performans** | ⭐⭐⭐ (Network overhead) | ⭐⭐⭐⭐⭐ (En iyi) | ⭐⭐⭐⭐ |
| **Offline Çalışma** | ❌ | ✅ | ✅ |
| **Bakım Kolaylığı** | ⭐⭐⭐ (İki codebase) | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Cross-platform** | ❌ (Sadece Android) | ❌ | ✅ (iOS + Android) |

### 💡 Öneriler

**Prototip / MVP İçin**: **Yöntem 1 (Hibrit)** kullanın
- Hızlı geliştirme
- Mevcut kodu kullanır
- Kolay test

**Production İçin**: **Yöntem 2 (Native)** kullanın
- En iyi performans
- Offline çalışma
- Profesyonel uygulama

**iOS + Android İçin**: **Yöntem 3 (React Native)** kullanın
- Tek codebase
- Cross-platform

---

**Son Güncelleme**: 17 Kasım 2025  
**Versiyon**: 1.0.0
