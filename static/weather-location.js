const requestKey = Symbol.for('yusuf-studio.weather-location');

function weatherWindow() {
    try {
        if (window.parent !== window && window.parent.location.origin === location.origin) return window.parent;
    } catch { /* An unrelated embed cannot share the studio's request. */ }
    return window;
}

export function requestWeatherLocation(host = window) {
    return new Promise(resolve => {
        const geolocation = host.navigator.geolocation;
        if (!geolocation) { resolve({ code: 0 }); return; }
        geolocation.getCurrentPosition(({ coords }) => {
            // City-scale accuracy is enough for the forecast. Keep exact coordinates out of requests.
            resolve({ place: {
                name: 'Near you',
                latitude: Number(coords.latitude.toFixed(1)),
                longitude: Number(coords.longitude.toFixed(1)),
            }});
        }, error => resolve({ code: error.code }), {
            enableHighAccuracy: false,
            timeout: 12000,
            maximumAge: 60000,
        });
    });
}

// The parent room and its same-origin screens share a single request in memory.
export function initialWeatherLocation() {
    const host = weatherWindow();
    if (!host[requestKey]) host[requestKey] = requestWeatherLocation(host);
    return host[requestKey];
}

export function clearWeatherLocation() {
    delete weatherWindow()[requestKey];
}
