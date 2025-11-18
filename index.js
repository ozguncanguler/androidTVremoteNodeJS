import { AndroidRemote, RemoteKeyCode, RemoteDirection } from 'androidtv-remote';
import { discoverTVs } from './tvDiscovery.js';
import { TVCommands, getAllCommands, getCommandByName, sendCommand } from './tvCommands.js';
import readline from 'readline';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function askQuestion(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function selectTV(tvList) {
    console.log('\n📺 Bulunan TV\'ler:\n');
    
    tvList.forEach((tv, index) => {
        console.log(`  ${index + 1}. ${tv.name}`);
        console.log(`     IP: ${tv.address}:${tv.port}`);
        console.log(`     Host: ${tv.host}`);
        console.log('');
    });

    const answer = await askQuestion('Hangi TV ile bağlanmak istersiniz? (1-' + tvList.length + ') veya IP girin: ');
    
    const choice = parseInt(answer);
    if (!isNaN(choice) && choice >= 1 && choice <= tvList.length) {
        return tvList[choice - 1];
    }
    
    if (answer.match(/^\d+\.\d+\.\d+\.\d+$/)) {
        const existingTV = tvList.find(tv => tv.address === answer);
        if (existingTV) {
            return existingTV;
        }
        const port = await askQuestion('Port numarası (varsayılan 6466): ');
        return {
            name: 'Manuel Giriş',
            address: answer,
            port: port ? parseInt(port) : 6466,
            host: answer
        };
    }
    
    console.log('❌ Geçersiz seçim, ilk TV seçiliyor...');
    return tvList[0];
}

function loadOrCreateCert(tvIP) {
    const certPath = path.join(__dirname, 'config', `cert_${tvIP.replace(/\./g, '_')}.json`);
    
    if (fs.existsSync(certPath)) {
        console.log('📂 Mevcut sertifika bulundu, yükleniyor...');
        try {
            const certData = JSON.parse(fs.readFileSync(certPath, 'utf-8'));
            return certData;
        } catch (err) {
            console.log('⚠️  Sertifika okunamadı, yeni oluşturulacak');
            return null;
        }
    }
    return null;
}

function saveCert(tvIP, cert) {
    const configDir = path.join(__dirname, 'config');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }
    
    const certPath = path.join(configDir, `cert_${tvIP.replace(/\./g, '_')}.json`);
    fs.writeFileSync(certPath, JSON.stringify(cert, null, 2));
    console.log('💾 Sertifika kaydedildi:', certPath);
}

// İnteraktif kumanda menüsü
async function showRemoteMenu(androidRemote) {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎮  ANDROID TV UZAKTAN KUMANDA');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    const showMainMenu = async () => {
        console.log('Kategoriler:');
        console.log('  1. 🧭 Navigasyon (Yön tuşları)');
        console.log('  2. 🔊 Ses Kontrol');
        console.log('  3. ⏯️  Medya Kontrol');
        console.log('  4. 🏠 Sistem');
        console.log('  5. 📺 Kanal & Renkli Tuşlar');
        console.log('  6. 🔢 Sayı Tuşları');
        console.log('  7. ⚙️  Özel Tuşlar');
        console.log('  8. 📱 Uygulama Kısayolları');
        console.log('  9. 🎮 Oyun Tuşları');
        console.log('  0. 🔍 Komut Ara');
        console.log('  h. ❓ Yardım');
        console.log('  q. 🚪 Çıkış\n');
        
        const answer = await askQuestion('Seçiminiz: ');
        return answer.toLowerCase();
    };
    
    const showCategoryMenu = async (category, categoryName) => {
        console.log(`\n━━━ ${categoryName} ━━━\n`);
        const commands = Object.entries(category);
        commands.forEach(([key, cmd], idx) => {
            console.log(`  ${idx + 1}. ${cmd.icon} ${cmd.name} (${key})`);
        });
        console.log('  0. ◀️  Geri\n');
        
        const answer = await askQuestion('Tuş seçin (numara) veya tuş adı girin: ');
        return { answer, commands };
    };
    
    const executeCommand = (androidRemote, commandCode, commandName) => {
        console.log(`\n✨ ${commandName} komutu gönderiliyor...`);
        androidRemote.sendKey(commandCode, RemoteDirection.SHORT);
        console.log('✅ Gönderildi!\n');
    };
    
    const showHelpMenu = () => {
        console.log('\n━━━ YARDIM ━━━\n');
        console.log('Kullanım:');
        console.log('  - Menüden kategori seçin');
        console.log('  - Kategoriden komutu seçin');
        console.log('  - Komut otomatik olarak TV\'ye gönderilir\n');
        console.log('İpuçları:');
        console.log('  - Hızlı erişim için komut adını yazabilirsiniz');
        console.log('  - \'0\' tuşu ile arama yapabilirsiniz');
        console.log('  - Uzun basma için LONG, kısa basma için SHORT\n');
        console.log('Örnekler:');
        console.log('  DPAD_UP    -> Yukarı tuşu');
        console.log('  HOME       -> Ana sayfa');
        console.log('  VOLUME_UP  -> Ses artır\n');
    };
    
    const searchCommands = async () => {
        const query = await askQuestion('\n🔍 Arama: ');
        if (!query) return;
        
        const allCommands = getAllCommands();
        const results = allCommands.filter(cmd =>
            cmd.key.toLowerCase().includes(query.toLowerCase()) ||
            cmd.name.toLowerCase().includes(query.toLowerCase())
        );
        
        if (results.length === 0) {
            console.log('\n❌ Sonuç bulunamadı\n');
            return;
        }
        
        console.log(`\n📋 ${results.length} sonuç bulundu:\n`);
        results.forEach((cmd, idx) => {
            console.log(`  ${idx + 1}. ${cmd.icon} ${cmd.name} (${cmd.key}) - ${cmd.category}`);
        });
        
        const answer = await askQuestion('\nKomut seçin (numara) veya Enter ile geri: ');
        const choice = parseInt(answer);
        
        if (choice && choice >= 1 && choice <= results.length) {
            const selected = results[choice - 1];
            executeCommand(androidRemote, selected.code, selected.name);
        }
    };
    
    // Ana döngü
    while (true) {
        const choice = await showMainMenu();
        
        switch (choice) {
            case '1': {
                const { answer, commands } = await showCategoryMenu(TVCommands.NAVIGATION, '🧭 Navigasyon');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '2': {
                const { answer, commands } = await showCategoryMenu(TVCommands.VOLUME, '🔊 Ses Kontrol');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '3': {
                const { answer, commands } = await showCategoryMenu(TVCommands.MEDIA, '⏯️  Medya Kontrol');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '4': {
                const { answer, commands } = await showCategoryMenu(TVCommands.SYSTEM, '🏠 Sistem');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '5': {
                const { answer, commands } = await showCategoryMenu(TVCommands.CHANNEL, '📺 Kanal & Renkli Tuşlar');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '6': {
                const { answer, commands } = await showCategoryMenu(TVCommands.NUMBERS, '🔢 Sayı Tuşları');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '7': {
                const { answer, commands } = await showCategoryMenu(TVCommands.SPECIAL, '⚙️  Özel Tuşlar');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '8': {
                const { answer, commands } = await showCategoryMenu(TVCommands.APPS, '📱 Uygulama Kısayolları');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '9': {
                const { answer, commands } = await showCategoryMenu(TVCommands.GAMEPAD, '🎮 Oyun Tuşları');
                const idx = parseInt(answer);
                if (idx > 0 && idx <= commands.length) {
                    const [key, cmd] = commands[idx - 1];
                    executeCommand(androidRemote, cmd.code, cmd.name);
                } else if (answer !== '0') {
                    const cmd = getCommandByName(answer);
                    if (cmd) executeCommand(androidRemote, cmd.code, cmd.name);
                }
                break;
            }
            case '0':
                await searchCommands();
                break;
            case 'h':
                showHelpMenu();
                break;
            case 'q':
                console.log('\n👋 Programdan çıkılıyor...\n');
                androidRemote.stop();
                rl.close();
                process.exit(0);
            default:
                console.log('\n❌ Geçersiz seçim\n');
        }
    }
}

(async () => {
    console.log('🔍 TV keşfi başlatılıyor...\n');
    const tvList = await discoverTVs();

    if (tvList.length === 0) {
        console.log('❌ Ağda Android TV bulunamadı.');
        console.log('\n💡 Manuel IP girmek ister misiniz?');
        
        const answer = await askQuestion('IP adresi girin (veya çıkmak için Enter): ');
        if (!answer) {
            console.log('Programdan çıkılıyor...');
            rl.close();
            return;
        }
        
        const port = await askQuestion('Port numarası (varsayılan 6466): ');
        const tv = {
            name: 'Manuel Giriş',
            address: answer,
            port: port ? parseInt(port) : 6466,
            host: answer
        };
        
        tvList.push(tv);
    }

    const tv = tvList.length === 1 ? tvList[0] : await selectTV(tvList);
    
    console.log(`\n✨ Seçilen TV: ${tv.name || 'Bilinmeyen'}`);
    console.log(`📍 IP Adresi: ${tv.address}`);
    
    const savedCert = loadOrCreateCert(tv.address);
    
    const options = {
        pairing_port: 6467,
        remote_port: 6466,
        name: 'RemoteOzgun',
        cert: savedCert || {}
    };

    const androidRemote = new AndroidRemote(tv.address, options);

    androidRemote.on('secret', async () => {
        console.log('\n🔐 TV ekranına bakın!');
        console.log('📺 Ekranda 6 haneli bir pairing kodu göreceksiniz');
        console.log('👉 Lütfen bu kodu aşağıya girin:\n');
        
        const code = await askQuestion('Pairing Kodu: ');
        console.log(`\n⏳ Kod gönderiliyor: ${code}`);
        androidRemote.sendCode(code);
    });

    androidRemote.on('powered', (powered) => {
        console.log(`⚡ TV Durumu: ${powered ? 'AÇIK' : 'KAPALI'}`);
    });

    androidRemote.on('volume', (volume) => {
        console.log(`🔊 Ses: ${volume.level}/${volume.maximum} | Sessiz: ${volume.muted ? 'EVET' : 'HAYIR'}`);
    });

    androidRemote.on('current_app', (current_app) => {
        console.log(`📱 Aktif Uygulama: ${current_app}`);
    });

    androidRemote.on('error', (error) => {
        console.error('❌ Hata:', error);
    });

    androidRemote.on('unpaired', () => {
        console.error('❌ Pairing başarısız! TV ile eşleşme yapılamadı.');
        console.log('\n💡 İpuçları:');
        console.log('   - TV\'de "Uzaktan Kumanda Erişimi" ayarının açık olduğundan emin olun');
        console.log('   - TV\'yi yeniden başlatmayı deneyin');
        console.log('   - Ağ bağlantısını kontrol edin');
        rl.close();
    });

    androidRemote.on('ready', async () => {
        console.log('\n✅ Bağlantı başarılı!');
        console.log('🎉 TV ile eşleşme tamamlandı!\n');
        
        const cert = androidRemote.getCertificate();
        saveCert(tv.address, cert);
        
        // İnteraktif kumanda menüsü başlat
        await showRemoteMenu(androidRemote);
    });

    console.log('\n🔗 Bağlantı kuruluyor...');
    console.log('⏳ Lütfen bekleyin...\n');
    
    try {
        const started = await androidRemote.start();
        if (!started) {
            console.log('❌ Bağlantı başlatılamadı');
            rl.close();
        }
    } catch (err) {
        console.error('❌ Başlatma hatası:', err.message);
        rl.close();
    }
})();
