import { RemoteKeyCode, RemoteDirection } from 'androidtv-remote';

// Android TV Kumanda Komutları Haritası
// Kaynak: https://developer.android.com/reference/android/view/KeyEvent

export const TVCommands = {
    // Navigasyon Tuşları
    NAVIGATION: {
        'DPAD_UP': { code: RemoteKeyCode.KEYCODE_DPAD_UP, name: 'Yukarı', icon: '⬆️' },
        'DPAD_DOWN': { code: RemoteKeyCode.KEYCODE_DPAD_DOWN, name: 'Aşağı', icon: '⬇️' },
        'DPAD_LEFT': { code: RemoteKeyCode.KEYCODE_DPAD_LEFT, name: 'Sol', icon: '⬅️' },
        'DPAD_RIGHT': { code: RemoteKeyCode.KEYCODE_DPAD_RIGHT, name: 'Sağ', icon: '➡️' },
        'DPAD_CENTER': { code: RemoteKeyCode.KEYCODE_DPAD_CENTER, name: 'Seç/OK', icon: '⭕' },
        'ENTER': { code: RemoteKeyCode.KEYCODE_ENTER, name: 'Enter', icon: '✅' },
    },

    // Sistem Tuşları
    SYSTEM: {
        'HOME': { code: RemoteKeyCode.KEYCODE_HOME, name: 'Ana Sayfa', icon: '🏠' },
        'BACK': { code: RemoteKeyCode.KEYCODE_BACK, name: 'Geri', icon: '◀️' },
        'MENU': { code: RemoteKeyCode.KEYCODE_MENU, name: 'Menü', icon: '☰' },
        'POWER': { code: RemoteKeyCode.KEYCODE_POWER, name: 'Güç', icon: '⚡' },
        'SLEEP': { code: RemoteKeyCode.KEYCODE_SLEEP, name: 'Uyku', icon: '😴' },
        'WAKEUP': { code: RemoteKeyCode.KEYCODE_WAKEUP, name: 'Uyan', icon: '☀️' },
    },

    // Medya Kontrol Tuşları
    MEDIA: {
        'MEDIA_PLAY': { code: RemoteKeyCode.KEYCODE_MEDIA_PLAY, name: 'Oynat', icon: '▶️' },
        'MEDIA_PAUSE': { code: RemoteKeyCode.KEYCODE_MEDIA_PAUSE, name: 'Duraklat', icon: '⏸️' },
        'MEDIA_PLAY_PAUSE': { code: RemoteKeyCode.KEYCODE_MEDIA_PLAY_PAUSE, name: 'Oynat/Duraklat', icon: '⏯️' },
        'MEDIA_STOP': { code: RemoteKeyCode.KEYCODE_MEDIA_STOP, name: 'Durdur', icon: '⏹️' },
        'MEDIA_NEXT': { code: RemoteKeyCode.KEYCODE_MEDIA_NEXT, name: 'Sonraki', icon: '⏭️' },
        'MEDIA_PREVIOUS': { code: RemoteKeyCode.KEYCODE_MEDIA_PREVIOUS, name: 'Önceki', icon: '⏮️' },
        'MEDIA_REWIND': { code: RemoteKeyCode.KEYCODE_MEDIA_REWIND, name: 'Geri Sar', icon: '⏪' },
        'MEDIA_FAST_FORWARD': { code: RemoteKeyCode.KEYCODE_MEDIA_FAST_FORWARD, name: 'İleri Sar', icon: '⏩' },
        'MEDIA_RECORD': { code: RemoteKeyCode.KEYCODE_MEDIA_RECORD, name: 'Kayıt', icon: '⏺️' },
    },

    // Ses Kontrol Tuşları
    VOLUME: {
        'VOLUME_UP': { code: RemoteKeyCode.KEYCODE_VOLUME_UP, name: 'Ses Artır', icon: '🔊' },
        'VOLUME_DOWN': { code: RemoteKeyCode.KEYCODE_VOLUME_DOWN, name: 'Ses Azalt', icon: '🔉' },
        'VOLUME_MUTE': { code: RemoteKeyCode.KEYCODE_VOLUME_MUTE, name: 'Sessiz', icon: '🔇' },
        'MUTE': { code: RemoteKeyCode.KEYCODE_MUTE, name: 'Sessiz (Alt)', icon: '🔇' },
    },

    // Kanal Tuşları
    CHANNEL: {
        'CHANNEL_UP': { code: RemoteKeyCode.KEYCODE_CHANNEL_UP, name: 'Kanal Yukarı', icon: '📺⬆' },
        'CHANNEL_DOWN': { code: RemoteKeyCode.KEYCODE_CHANNEL_DOWN, name: 'Kanal Aşağı', icon: '📺⬇' },
        'PROG_RED': { code: RemoteKeyCode.KEYCODE_PROG_RED, name: 'Kırmızı', icon: '🔴' },
        'PROG_GREEN': { code: RemoteKeyCode.KEYCODE_PROG_GREEN, name: 'Yeşil', icon: '🟢' },
        'PROG_YELLOW': { code: RemoteKeyCode.KEYCODE_PROG_YELLOW, name: 'Sarı', icon: '🟡' },
        'PROG_BLUE': { code: RemoteKeyCode.KEYCODE_PROG_BLUE, name: 'Mavi', icon: '🔵' },
    },

    // Sayı Tuşları
    NUMBERS: {
        '0': { code: RemoteKeyCode.KEYCODE_0, name: '0', icon: '0️⃣' },
        '1': { code: RemoteKeyCode.KEYCODE_1, name: '1', icon: '1️⃣' },
        '2': { code: RemoteKeyCode.KEYCODE_2, name: '2', icon: '2️⃣' },
        '3': { code: RemoteKeyCode.KEYCODE_3, name: '3', icon: '3️⃣' },
        '4': { code: RemoteKeyCode.KEYCODE_4, name: '4', icon: '4️⃣' },
        '5': { code: RemoteKeyCode.KEYCODE_5, name: '5', icon: '5️⃣' },
        '6': { code: RemoteKeyCode.KEYCODE_6, name: '6', icon: '6️⃣' },
        '7': { code: RemoteKeyCode.KEYCODE_7, name: '7', icon: '7️⃣' },
        '8': { code: RemoteKeyCode.KEYCODE_8, name: '8', icon: '8️⃣' },
        '9': { code: RemoteKeyCode.KEYCODE_9, name: '9', icon: '9️⃣' },
    },

    // Özel Tuşlar
    SPECIAL: {
        'INFO': { code: RemoteKeyCode.KEYCODE_INFO, name: 'Bilgi', icon: 'ℹ️' },
        'GUIDE': { code: RemoteKeyCode.KEYCODE_GUIDE, name: 'Rehber', icon: '📋' },
        'SEARCH': { code: RemoteKeyCode.KEYCODE_SEARCH, name: 'Ara', icon: '🔍' },
        'SETTINGS': { code: RemoteKeyCode.KEYCODE_SETTINGS, name: 'Ayarlar', icon: '⚙️' },
        'CAPTIONS': { code: RemoteKeyCode.KEYCODE_CAPTIONS, name: 'Altyazı', icon: '💬' },
        'TV': { code: RemoteKeyCode.KEYCODE_TV, name: 'TV', icon: '📺' },
        'DVR': { code: RemoteKeyCode.KEYCODE_DVR, name: 'DVR', icon: '💿' },
        'BOOKMARK': { code: RemoteKeyCode.KEYCODE_BOOKMARK, name: 'Yer İmi', icon: '🔖' },
    },

    // Uygulama Kısayolları
    APPS: {
        'APP_SWITCH': { code: RemoteKeyCode.KEYCODE_APP_SWITCH, name: 'Uygulama Geçiş', icon: '🔄' },
        'TV_INPUT': { code: RemoteKeyCode.KEYCODE_TV_INPUT, name: 'Giriş Seç', icon: '📥' },
        'LAST_CHANNEL': { code: RemoteKeyCode.KEYCODE_LAST_CHANNEL, name: 'Son Kanal', icon: '🔙' },
    },

    // Oyun/Gamepad Tuşları
    GAMEPAD: {
        'BUTTON_A': { code: RemoteKeyCode.KEYCODE_BUTTON_A, name: 'A Butonu', icon: '🅰️' },
        'BUTTON_B': { code: RemoteKeyCode.KEYCODE_BUTTON_B, name: 'B Butonu', icon: '🅱️' },
        'BUTTON_X': { code: RemoteKeyCode.KEYCODE_BUTTON_X, name: 'X Butonu', icon: '❌' },
        'BUTTON_Y': { code: RemoteKeyCode.KEYCODE_BUTTON_Y, name: 'Y Butonu', icon: '🆈' },
    },
};

// Hızlı erişim fonksiyonları
export function getAllCommands() {
    const allCommands = [];
    Object.entries(TVCommands).forEach(([category, commands]) => {
        Object.entries(commands).forEach(([key, cmd]) => {
            allCommands.push({
                key,
                category,
                ...cmd
            });
        });
    });
    return allCommands;
}

export function getCommandByName(name) {
    for (const category of Object.values(TVCommands)) {
        for (const [key, cmd] of Object.entries(category)) {
            if (key === name || cmd.name === name) {
                return cmd;
            }
        }
    }
    return null;
}

export function getCommandsByCategory(categoryName) {
    return TVCommands[categoryName] || {};
}

export function searchCommands(query) {
    const allCommands = getAllCommands();
    const lowerQuery = query.toLowerCase();
    return allCommands.filter(cmd => 
        cmd.key.toLowerCase().includes(lowerQuery) ||
        cmd.name.toLowerCase().includes(lowerQuery)
    );
}

// Komut gönderme helper fonksiyonu
export function sendCommand(androidRemote, commandKey, direction = RemoteDirection.SHORT) {
    const cmd = getCommandByName(commandKey);
    if (cmd) {
        androidRemote.sendKey(cmd.code, direction);
        return true;
    }
    return false;
}

export { RemoteDirection };
