import Bonjour from 'bonjour';

function discoverTVs(timeout = 5000) {
    return new Promise((resolve) => {
        const bonjour = Bonjour();
        const tvs = [];
        
        console.log('mDNS ile Android TV aranıyor...');
        
        const browser = bonjour.find({ type: 'androidtvremote2' });
        
        browser.on('up', (service) => {
            console.log('Android TV bulundu:', service.name, service.host, service.addresses);
            
            const ipv4 = service.addresses?.find(addr => addr.includes('.'));
            
            if (ipv4) {
                tvs.push({
                    name: service.name,
                    address: ipv4,
                    port: service.port || 6467,
                    host: service.host,
                    txt: service.txt
                });
            }
        });
        
        setTimeout(() => {
            browser.stop();
            bonjour.destroy();
            resolve(tvs);
        }, timeout);
    });
}

export { discoverTVs };
