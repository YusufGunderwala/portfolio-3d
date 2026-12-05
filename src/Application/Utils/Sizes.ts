import EventEmitter from './EventEmitter';

export default class Sizes extends EventEmitter {
    width: number;
    height: number;
    pixelRatio: number;

    constructor() {
        super();

        // Setup
        this.width = document.documentElement.clientWidth || window.innerWidth;
        this.height = document.documentElement.clientHeight || window.innerHeight;
        this.pixelRatio = Math.min(window.devicePixelRatio, 2);

        // A single real size change per frame avoids redundant canvas reallocations.
        let pending = 0;
        window.addEventListener('resize', () => {
            if (pending) return;
            pending = window.requestAnimationFrame(() => {
                pending = 0;
                const width = document.documentElement.clientWidth || window.innerWidth;
                const height = document.documentElement.clientHeight || window.innerHeight;
                const pixelRatio = Math.min(window.devicePixelRatio, 2);
                if (width === this.width && height === this.height && pixelRatio === this.pixelRatio) return;
                this.width = width;
                this.height = height;
                this.pixelRatio = pixelRatio;
                this.trigger('resize');
            });
        });
    }
}
