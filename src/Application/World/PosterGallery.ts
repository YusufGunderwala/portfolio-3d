import { doomSections, posterOrder, posters, PosterId } from './PosterArt';
import './poster-gallery.css';

export default class PosterGallery {
    private readonly dialog = document.createElement('dialog');
    private readonly heading = document.createElement('h2');
    private readonly pane = document.createElement('section');
    private readonly controls = document.createElement('nav');
    private readonly all = this.button('All posters', () => this.show());
    private readonly close = this.button('Close gallery', () => this.dialog.close());
    private readonly images = new Map<string, Promise<HTMLImageElement>>();
    private selected?: PosterId;
    private returnFocus?: HTMLElement;

    constructor(private repaintRoom: () => void) {
        this.dialog.id = 'poster-gallery';
        this.heading.id = 'poster-gallery-heading';
        this.dialog.setAttribute('aria-labelledby', this.heading.id);
        this.controls.setAttribute('aria-label', 'Poster navigation');
        const header = document.createElement('header');
        header.append(this.heading, this.all, this.close);
        this.dialog.append(header, this.pane, this.controls);
        this.dialog.addEventListener('close', () => {
            document.body.classList.remove('workspace-open');
            this.pane.replaceChildren();
            this.controls.replaceChildren();
            this.repaintRoom();
            this.returnFocus?.focus({ preventScroll: true });
        });
        this.dialog.addEventListener('keydown', event => {
            if (!this.selected || this.pane.dataset.zoom === 'true') return;
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                this.step(event.key === 'ArrowLeft' ? -1 : 1);
            }
        });
        document.body.append(this.dialog);
    }

    private button(label: string, activate: () => void) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.onclick = activate;
        return button;
    }

    private loadImage(file: string) {
        const path = './images/wall-art/' + file;
        const loaded = this.images.get(path);
        if (loaded) return loaded;
        const image = new Image();
        const loading = new Promise<HTMLImageElement>((resolve, reject) => {
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = path;
        }).catch(error => {
            this.images.delete(path);
            throw error;
        });
        this.images.set(path, loading);
        return loading;
    }

    loadDetail(id: PosterId) {
        const poster = posters[id];
        const format = 'detailFormat' in poster ? poster.detailFormat : 'webp';
        return this.loadImage(poster.image + '-detail.' + format);
    }

    private artwork(id: PosterId, detail: boolean) {
        const poster = posters[id];
        const preview = document.createElement('div');
        preview.className = 'poster-artwork';
        const canvas = document.createElement('canvas');
        const [width, height] = poster.size;
        const scale = detail ? 1 : Math.min(1, 440 / Math.max(width, height));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', poster.title + ' poster');
        canvas.hidden = true;
        const status = document.createElement('span');
        status.className = 'poster-artwork-status';
        status.textContent = 'Loading artwork…';
        preview.append(canvas, status);
        const context = canvas.getContext('2d');
        const draw = (image: HTMLImageElement) => {
            if (!context) throw new Error('Canvas unavailable');
            const [topLeft, topRight, bottomLeft, bottomRight] = poster.corners;
            const xScale = image.naturalWidth / poster.sourceSize[0];
            const yScale = image.naturalHeight / poster.sourceSize[1];
            if (id !== 'doom') {
                context.drawImage(image, topLeft[0] * xScale, topLeft[1] * yScale,
                    width * xScale, height * yScale, 0, 0, canvas.width, canvas.height);
            } else {
                for (let x = 0; x < canvas.width; x++) {
                    const position = (x + .5) / canvas.width;
                    const section = doomSections.find(part => position < part.left + part.width) ?? doomSections[doomSections.length - 1];
                    const u = section.start + (section.end - section.start) * (position - section.left) / section.width;
                    const top = topLeft[1] + (topRight[1] - topLeft[1]) * u;
                    const bottom = bottomLeft[1] + (bottomRight[1] - bottomLeft[1]) * u;
                    const sourceX = (topLeft[0] + bottomLeft[0] + (topRight[0] + bottomRight[0] - topLeft[0] - bottomLeft[0]) * u) / 2;
                    context.drawImage(image, sourceX * xScale, top * yScale, 1, (bottom - top) * yScale, x, 0, 1, canvas.height);
                }
            }
            canvas.hidden = false;
            status.hidden = true;
        };
        this.loadImage(poster.image + '.webp').then(draw).then(() => {
            if (detail) this.loadDetail(id).then(draw).catch(() => {});
        }).catch(() => {
            this.loadDetail(id).then(draw).catch(() => {
                status.textContent = 'Artwork unavailable';
            });
        });
        return preview;
    }

    private step(direction: number) {
        if (!this.selected) return;
        const index = (posterOrder.indexOf(this.selected) + direction + posterOrder.length) % posterOrder.length;
        this.show(posterOrder[index], direction);
    }

    private show(id?: PosterId, direction?: number) {
        this.selected = id;
        this.all.hidden = !id;
        this.heading.textContent = id ? posters[id].title : 'Poster wall';
        this.pane.dataset.zoom = 'false';
        this.pane.dataset.view = id ? 'single' : 'all';
        this.pane.replaceChildren();
        this.controls.replaceChildren();
        if (!id) {
            for (const poster of posterOrder) {
                const tile = this.button(posters[poster].title, () => this.show(poster));
                tile.dataset.poster = poster;
                tile.prepend(this.artwork(poster, false));
                this.pane.append(tile);
            }
            this.pane.querySelector('button')?.focus({ preventScroll: true });
            return;
        }
        this.pane.append(this.artwork(id, true));
        this.pane.scrollTop = this.pane.scrollLeft = 0;
        const position = document.createElement('span');
        position.setAttribute('role', 'status');
        position.textContent = (posterOrder.indexOf(id) + 1) + ' of ' + posterOrder.length;
        const zoom = this.button('Zoom in', () => {
            const zoomed = this.pane.dataset.zoom !== 'true';
            this.pane.dataset.zoom = String(zoomed);
            zoom.textContent = zoomed ? 'Fit poster' : 'Zoom in';
            zoom.setAttribute('aria-pressed', String(zoomed));
            if (!zoomed) this.pane.scrollTop = this.pane.scrollLeft = 0;
        });
        zoom.setAttribute('aria-pressed', 'false');
        const previous = this.button('← Previous', () => this.step(-1));
        const next = this.button('Next →', () => this.step(1));
        this.controls.append(previous, position, next, zoom);
        const poster = posters[id];
        if ('credit' in poster) {
            const credit = document.createElement('a');
            credit.className = 'poster-art-credit';
            credit.href = poster.credit.url;
            credit.textContent = 'Art by ' + poster.credit.artist;
            credit.target = '_blank';
            credit.rel = 'noopener noreferrer';
            this.controls.append(credit);
        }
        (direction === -1 ? previous : direction === 1 ? next : this.all).focus({ preventScroll: true });
    }

    open(id?: PosterId, trigger?: HTMLElement) {
        if (!this.dialog.open) {
            this.returnFocus = trigger ?? document.querySelector<HTMLElement>('#desk-explore') ?? undefined;
            this.dialog.showModal();
            document.body.classList.add('workspace-open');
        }
        this.show(id);
    }

    destroy() {
        if (this.dialog.open) this.dialog.close();
        this.dialog.remove();
    }
}
