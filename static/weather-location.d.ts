interface WeatherPlace { name: string; latitude: number; longitude: number }
type WeatherLocation = { place: WeatherPlace } | { code: number };
export function initialWeatherLocation(): Promise<WeatherLocation>;
export function requestWeatherLocation(host?: Window): Promise<WeatherLocation>;
export function clearWeatherLocation(): void;
