import * as THREE from 'three';
import type Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';
import PosterGallery from './PosterGallery';
import { isPosterId, posterOrder, posters, PosterId } from './PosterArt';
import { posterViewFront } from './StudioWall';

/** Uses the same camera and easing as the device views. */
export default class PosterCamera {
    private readonly bar = document.createElement('nav');
    private readonly title = document.createElement('strong');
    private readonly counter = document.createElement('small');
    private readonly all = this.button('All posters', () => this.focus());
    private readonly gallery: PosterGallery;
    private readonly bounds = new Map<PosterId, THREE.Box3>();
    private readonly wallClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), posterViewFront);
    private roomClipping?: THREE.Plane[];
    private active = false;
    private selected?: PosterId;

    constructor(private app: Application) {
        this.gallery = new PosterGallery(() => app.renderer.invalidate(true));
        app.scene.updateMatrixWorld(true);
        app.scene.traverse(node => {
            const action = node.userData.roomAction;
            if (typeof action !== 'string' || !action.startsWith('poster-')) return;
            const id = action.slice(7);
            if (!isPosterId(id)) return;
            const bounds = this.bounds.get(id) ?? new THREE.Box3();
            bounds.union(new THREE.Box3().setFromObject(node));
            this.bounds.set(id, bounds);
        });
        this.bar.id = 'poster-camera-controls';
        this.bar.setAttribute('aria-label', 'Poster wall camera');
        this.bar.tabIndex = -1;
        this.bar.hidden = true;
        const label = document.createElement('div');
        label.className = 'poster-camera-caption';
        label.setAttribute('role', 'status');
        label.append(this.title, this.counter);
        const previous = this.arrow('Previous poster', '‹', -1);
        const next = this.arrow('Next poster', '›', 1);
        const detail = this.button('View detail', () => this.gallery.open(this.selected, detail));
        detail.className = 'poster-detail-action';
        const stepper = document.createElement('div');
        stepper.className = 'poster-camera-stepper';
        stepper.append(previous, label, next);
        const actions = document.createElement('div');
        actions.className = 'poster-camera-actions';
        actions.append(this.all, detail);
        this.bar.append(stepper, actions);
        this.bar.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            this.step(event.key === 'ArrowLeft' ? -1 : 1);
        });
        document.body.append(this.bar);
        document.addEventListener('leftMonitor', this.leave);
        document.addEventListener('enterMonitor', this.checkCamera);
        this.app.sizes.on('resize.posterCamera', this.resize);
    }

    private button(label: string, select: () => void) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.onclick = select;
        return button;
    }

    private arrow(label: string, icon: string, direction: number) {
        const button = this.button(icon, () => this.step(direction));
        button.className = 'poster-step';
        button.setAttribute('aria-label', label);
        button.title = label;
        return button;
    }

    focus(id?: PosterId) {
        if (!this.bounds.size || (this.active && this.selected === id)) return;
        const entering = !this.active;
        if (this.app.camera.freeCam || this.app.camera.targetKeyframe === CameraKey.ORBIT_CONTROLS_START) {
            UIEventBus.dispatch('freeCamToggle', false);
        }
        this.selected = id;
        this.active = true;
        this.bar.hidden = false;
        this.title.textContent = id ? posters[id].title : 'Poster wall';
        this.counter.textContent = id ? `${posterOrder.indexOf(id) + 1} of ${posterOrder.length}` : `${posterOrder.length} posters`;
        this.all.setAttribute('aria-pressed', String(!id));
        if (entering) {
            const renderer = this.app.renderer.instance;
            this.roomClipping = renderer.clippingPlanes;
            renderer.clippingPlanes = [...this.roomClipping, this.wallClip];
            document.body.classList.add('poster-wall-view');
            this.app.renderer.invalidate(true);
        }
        this.move(820);
        if (id) this.sharpen(id);
        if (entering) {
            UIEventBus.dispatch('enterMonitor', {});
            this.bar.focus({ preventScroll: true });
        }
    }

    private sharpen(id: PosterId) {
        const texture = this.app.resources.items.texture[posters[id].image];
        if (!texture) return;
        this.gallery.loadDetail(id).then(image => {
            if (texture.image === image) return;
            texture.image = image;
            texture.anisotropy = Math.min(8, this.app.renderer.instance.capabilities.getMaxAnisotropy());
            texture.needsUpdate = true;
            this.app.renderer.invalidate(true);
        }).catch(() => { /* The already loaded wall texture remains available. */ });
    }

    private move(duration: number) {
        const frame = this.selected ? this.bounds.get(this.selected) : undefined;
        const bounds = frame ?? new THREE.Box3();
        if (!frame) for (const poster of this.bounds.values()) bounds.union(poster);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const camera = this.app.camera.instance;
        const view = Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2));
        const height = this.app.sizes.height;
        const aspect = this.app.sizes.width / height;
        const top = Math.max(10, height * .04);
        // Reserve the space the controls actually occupy, including when they wrap on a cover screen.
        const bottom = Math.max(top + height * .25, this.bar.getBoundingClientRect().top - 10);
        const distance = Math.max(size.y * height / (2 * view * (bottom - top)), size.x / (1.68 * view * aspect));
        center.y -= (1 - (top + bottom) / height) * distance * view;
        const keyframe = this.app.camera.keyframes[CameraKey.POSTERS];
        keyframe.focalPoint.copy(center);
        keyframe.position.set(center.x, center.y, bounds.max.z + distance);
        this.app.camera.transition(CameraKey.POSTERS, duration);
    }

    private step(direction: number) {
        const index = this.selected ? posterOrder.indexOf(this.selected) : direction < 0 ? 0 : -1;
        this.focus(posterOrder[(index + direction + posterOrder.length) % posterOrder.length]);
    }

    private resize = () => { if (this.active) this.move(1); };
    private leave = () => {
        if (!this.active) return;
        this.active = false;
        this.bar.hidden = true;
        this.app.renderer.instance.clippingPlanes = this.roomClipping ?? [];
        this.roomClipping = undefined;
        document.body.classList.remove('poster-wall-view');
        this.app.renderer.invalidate(true);
    };
    private checkCamera = () => {
        if ((this.app.camera.targetKeyframe ?? this.app.camera.currentKeyframe) !== CameraKey.POSTERS) this.leave();
    };

    destroy() {
        this.leave();
        document.removeEventListener('leftMonitor', this.leave);
        document.removeEventListener('enterMonitor', this.checkCamera);
        this.app.sizes.off('resize.posterCamera');
        this.gallery.destroy();
        this.bar.remove();
    }
}
