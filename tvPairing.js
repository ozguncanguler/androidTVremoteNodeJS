import tls from 'tls';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import forge from 'node-forge';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Basit protobuf encoder (Android TV Remote Message için)
function encodeVarint(value) {
    const bytes = [];
    while (value > 0x7f) {
        bytes.push((value & 0x7f) | 0x80);
        value >>>= 7;
    }
    bytes.push(value & 0x7f);
    return Buffer.from(bytes);
}

function encodeString(fieldNumber, str) {
    const strBuf = Buffer.from(str, 'utf8');
    const tag = (fieldNumber << 3) | 2; // Wire type 2 (length-delimited)
    return Buffer.concat([
        encodeVarint(tag),
        encodeVarint(strBuf.length),
        strBuf
    ]);
}

function encodeInt32(fieldNumber, value) {
    const tag = (fieldNumber << 3) | 0; // Wire type 0 (varint)
    return Buffer.concat([
        encodeVarint(tag),
        encodeVarint(value)
    ]);
}

// Android TV Remote v2 Pairing Request mesajı oluştur
function createPairingRequest(clientName, serviceName = 'AtvRemoteService') {
    // RemoteMessage protobuf yapısı:
    // message RemoteMessage {
    //   RemotePairingRequest pairing_request = 2;
    // }
    // message RemotePairingRequest {
    //   string service_name = 1;
    //   string client_name = 2;
    // }
    
    const pairingRequestMsg = Buffer.concat([
        encodeString(1, serviceName),  // service_name
        encodeString(2, clientName)    // client_name
    ]);
    
    // RemoteMessage ile wrap et (field 2)
    const remoteMsg = Buffer.concat([
        encodeString(2, pairingRequestMsg.toString('latin1'))
    ]);
    
    // Mesaj uzunluğu prefix'i ekle
    const msgLength = encodeVarint(remoteMsg.length);
    
    return Buffer.concat([msgLength, remoteMsg]);
}

// Protobuf mesajını decode et (basit versiyon)
function decodeMessage(buffer) {
    try {
        const result = {
            raw: buffer.toString('hex'),
            length: buffer.length,
            fields: {}
        };
        
        let offset = 0;
        while (offset < buffer.length) {
            if (buffer.length - offset < 2) break;
            
            const tag = buffer[offset];
            const fieldNumber = tag >> 3;
            const wireType = tag & 0x07;
            offset++;
            
            if (wireType === 0) { // Varint
                let value = 0;
                let shift = 0;
                while (offset < buffer.length) {
                    const byte = buffer[offset++];
                    value |= (byte & 0x7f) << shift;
                    if ((byte & 0x80) === 0) break;
                    shift += 7;
                }
                result.fields[`field_${fieldNumber}`] = { type: 'varint', value };
            } else if (wireType === 2) { // Length-delimited
                let length = 0;
                let shift = 0;
                while (offset < buffer.length) {
                    const byte = buffer[offset++];
                    length |= (byte & 0x7f) << shift;
                    if ((byte & 0x80) === 0) break;
                    shift += 7;
                }
                const data = buffer.slice(offset, offset + length);
                offset += length;
                result.fields[`field_${fieldNumber}`] = {
                    type: 'bytes',
                    length,
                    value: data.toString('utf8', 0, Math.min(length, 100))
                };
            } else {
                offset++;
            }
        }
        
        return result;
    } catch (err) {
        return { error: err.message, raw: buffer.toString('hex') };
    }
}

function generateCertificate(commonName) {
    const keys = forge.pki.rsa.generateKeyPair(2048);
    const cert = forge.pki.createCertificate();
    
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    
    const attrs = [{
        name: 'commonName',
        value: commonName
    }, {
        name: 'organizationName',
        value: 'AndroidTV Remote'
    }];
    
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);
    
    return {
        privateKey: forge.pki.privateKeyToPem(keys.privateKey),
        certificate: forge.pki.certificateToPem(cert)
    };
}

async function pairWithTV(tvIP, tvPort = 6466, clientName = 'RemoteOzgun') {
    return new Promise((resolve, reject) => {
        console.log(`\n🔗 Pairing başlatılıyor: ${tvIP}:${tvPort}`);
        console.log(`📱 Client Name: ${clientName}`);
        
        const certData = generateCertificate(clientName);
        
        const certDir = path.join(__dirname, 'certs');
        if (!fs.existsSync(certDir)) {
            fs.mkdirSync(certDir, { recursive: true });
        }
        
        const certPath = path.join(certDir, `${tvIP.replace(/\./g, '_')}.pem`);
        const keyPath = path.join(certDir, `${tvIP.replace(/\./g, '_')}_key.pem`);
        
        fs.writeFileSync(certPath, certData.certificate);
        fs.writeFileSync(keyPath, certData.privateKey);
        
        console.log('✅ Sertifika oluşturuldu ve kaydedildi');
        
        const options = {
            host: tvIP,
            port: tvPort,
            key: certData.privateKey,
            cert: certData.certificate,
            rejectUnauthorized: false,
            minVersion: 'TLSv1.2'
        };
        
        console.log('🔐 TLS bağlantısı kuruluyor...');
        
        let pairingComplete = false;
        
        const socket = tls.connect(options, () => {
            console.log('✅ TLS bağlantısı kuruldu');
            console.log('⏳ Protobuf pairing mesajı hazırlanıyor...');
            
            // Android TV Remote v2 protobuf pairing mesajı
            const pairingRequest = createPairingRequest(clientName);
            
            console.log('📤 Pairing request gönderiliyor...');
            console.log('   Mesaj boyutu:', pairingRequest.length, 'bytes');
            console.log('   Mesaj (hex):', pairingRequest.toString('hex'));
            console.log('\n📺 TV ekranına bakın - pairing kodu göreceksiniz!');
            
            socket.write(pairingRequest);
        });
        
        socket.on('data', (data) => {
            console.log('\n📩 TV\'den yanıt alındı!');
            console.log('   Boyut:', data.length, 'bytes');
            console.log('   Ham veri (hex):', data.toString('hex'));
            
            // Mesajı decode et
            const decoded = decodeMessage(data);
            console.log('   Decode edilmiş:', JSON.stringify(decoded, null, 2));
            
            if (!pairingComplete) {
                console.log('\n✅ Pairing yanıtı alındı!');
                console.log('💾 Sertifika kaydedildi:', certPath);
                
                // Config dosyasına kaydet
                const configPath = path.join(__dirname, 'config', 'tvConfig.json');
                const configDir = path.dirname(configPath);
                
                if (!fs.existsSync(configDir)) {
                    fs.mkdirSync(configDir, { recursive: true });
                }
                
                let config = {};
                if (fs.existsSync(configPath)) {
                    config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
                }
                
                config[tvIP] = {
                    name: clientName,
                    port: tvPort,
                    certPath: certPath,
                    keyPath: keyPath,
                    pairedAt: new Date().toISOString()
                };
                
                fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
                console.log('💾 Konfigürasyon kaydedildi:', configPath);
                
                pairingComplete = true;
                
                setTimeout(() => {
                    socket.end();
                    resolve({
                        success: true,
                        tvIP,
                        tvPort,
                        certPath,
                        keyPath,
                        config: config[tvIP]
                    });
                }, 1000);
            }
        });
        
        socket.on('error', (err) => {
            console.error('\n❌ Bağlantı hatası:', err.message);
            console.log('💡 İpuçları:');
            console.log('   - TV\'nin açık ve ağa bağlı olduğundan emin olun');
            console.log('   - Port numarasını kontrol edin (genellikle 6466)');
            console.log('   - TV ayarlarından uzaktan kumanda erişimini açın');
            reject(err);
        });
        
        socket.on('close', () => {
            console.log('🔌 Bağlantı kapatıldı');
            if (!pairingComplete) {
                reject(new Error('Bağlantı pairing tamamlanmadan kapandı'));
            }
        });
        
        // 30 saniye timeout
        setTimeout(() => {
            if (!socket.destroyed && !pairingComplete) {
                console.log('\n⏱️  Timeout: 30 saniye içinde pairing tamamlanamadı');
                console.log('💡 TV ekranında pairing kodu göründü mü?');
                socket.destroy();
                reject(new Error('Pairing timeout'));
            }
        }, 30000);
    });
}

export { pairWithTV };
