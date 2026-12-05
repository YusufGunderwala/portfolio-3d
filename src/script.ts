import './style.css';
import '../static/room-context-menu.js';
import { initialWeatherLocation } from '../static/weather-location.js';
import Application from './Application/Application';

try {
    new Application();
    const requestLocation = () => {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', requestLocation);
        if (navigator.geolocation) void initialWeatherLocation();
    };
    if (document.hidden) document.addEventListener('visibilitychange', requestLocation);
    else requestLocation();
} catch (error) {
    if (!(error instanceof Error) || !/creating WebGL context/i.test(error.message)) throw error;
    document.getElementById('studio-initial-boot')?.remove();
    const boot = document.querySelector<HTMLElement>('#ui .studio-account');
    if (boot) {
        boot.className = 'studio-account';
        boot.parentElement?.classList.add('is-ready');
        boot.innerHTML = '<h1>The 3D room needs WebGL</h1><a href="./work/">Open the accessible portfolio</a>';
    }
}
