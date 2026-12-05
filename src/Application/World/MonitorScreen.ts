import { display } from './StudioDisplay';
import * as THREE from 'three';
import { mountScreenPreview } from './ScreenPreview';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import GUI from 'lil-gui';
import Application from '../Application';
import Debug from '../Utils/Debug';
import Resources from '../Utils/Resources';
import Sizes from '../Utils/Sizes';
import Camera from '../Camera/Camera';
import EventEmitter from '../Utils/EventEmitter';

const SCREEN_SIZE = { w: display.width, h: display.height };
const IFRAME_PADDING = 0;
const IFRAME_SIZE = {
    w: SCREEN_SIZE.w - IFRAME_PADDING,
    h: SCREEN_SIZE.h - IFRAME_PADDING,
};

export default class MonitorScreen extends EventEmitter {
    application: Application;
    scene: THREE.Scene;
    cssScene: THREE.Scene;
    resources: Resources;
    debug: Debug;
    sizes: Sizes;
    debugFolder: GUI;
    screenSize: THREE.Vector2;
    position: THREE.Vector3;
    rotation: THREE.Euler;
    camera: Camera;
    prevInComputer: boolean;
    shouldLeaveMonitor: boolean;
    inComputer: boolean;
    mouseClickInProgress: boolean;

    constructor() {
        super();
        this.application = new Application();
        this.scene = this.application.scene;
        this.cssScene = this.application.cssScene;
        this.sizes = this.application.sizes;
        this.resources = this.application.resources;
        this.screenSize = new THREE.Vector2(SCREEN_SIZE.w, SCREEN_SIZE.h);
        this.camera = this.application.camera;
        this.position = new THREE.Vector3(0, display.y, display.z);
        this.rotation = new THREE.Euler();
        this.mouseClickInProgress = false;
        this.shouldLeaveMonitor = false;

        // Create screen
        this.initializeScreenEvents();
        this.createIframe();

    }

    initializeScreenEvents() {
        document.addEventListener(
            'mousemove',
            (event) => {
                // @ts-ignore
                const id = event.target.id;
                if (id === 'computer-screen') {
                    // @ts-ignore
                    event.inComputer = true;
                }

                // @ts-ignore
                this.inComputer = event.inComputer;

                // Focus changes only on an intentional click or Back/Escape.
                // Merely crossing a screen must not unexpectedly zoom the camera.
                this.shouldLeaveMonitor = false;

                this.application.mouse.trigger('mousemove', [event]);

                this.prevInComputer = this.inComputer;
            },
            false
        );
        document.addEventListener(
            'mousedown',
            (event) => {
                // @ts-ignore
                this.inComputer = event.inComputer;
                this.application.mouse.trigger('mousedown', [event]);

                this.mouseClickInProgress = true;
                this.prevInComputer = this.inComputer;
            },
            false
        );
        document.addEventListener(
            'mouseup',
            (event) => {
                // @ts-ignore
                this.inComputer = event.inComputer;
                this.application.mouse.trigger('mouseup', [event]);

                if (this.shouldLeaveMonitor) {
                    this.camera.trigger('leftMonitor');
                    this.shouldLeaveMonitor = false;
                }

                this.mouseClickInProgress = false;
                this.prevInComputer = this.inComputer;
            },
            false
        );
    }

    /**
     * Creates the iframe for the computer screen
     */
    createIframe() {
        // Create container
        const container = document.createElement('div');
        container.style.width = this.screenSize.width + 'px';
        container.style.height = this.screenSize.height + 'px';
        container.style.opacity = '1';
        container.style.backgroundColor = '#1d2e2f';

        // Create iframe
        const iframe = document.createElement('iframe');

        // Bubble mouse move events to the main application, so we can affect the camera
        window.addEventListener('message', (event) => {
            if (event.source !== iframe.contentWindow || event.origin !== window.location.origin) return;
            if (event.data === 'desktop-focus') {
                this.camera.trigger('enterMonitor');
                return;
            }
            if(event.data==='laptop-focus'){
                this.application.world.laptop.focus(true);
                return;
            }
            if (event.data === 'print-resume') {
                this.application.world.printer.print();
                return;
            }
            if (event.data === 'desktop-exit') {
                this.camera.trigger('leftMonitor');
                return;
            }
            if (!['mousemove', 'mousedown', 'mouseup', 'keydown', 'keyup'].includes(event.data?.type)) return;
            var evt = new CustomEvent(event.data.type, {
                bubbles: true,
                cancelable: false,
            });

            // @ts-ignore
            evt.inComputer = true;
            if (event.data.type === 'mousemove') {
                var clRect = iframe.getBoundingClientRect();
                const { top, left, width, height } = clRect;
                const widthRatio = width / IFRAME_SIZE.w;
                const heightRatio = height / IFRAME_SIZE.h;

                // @ts-ignore
                evt.clientX = Math.round(
                    event.data.clientX * widthRatio + left
                );
                //@ts-ignore
                evt.clientY = Math.round(
                    event.data.clientY * heightRatio + top
                );
            } else if (event.data.type === 'keydown') {
                // @ts-ignore
                evt.key = event.data.key;
            } else if (event.data.type === 'keyup') {
                // @ts-ignore
                evt.key = event.data.key;
            }

            iframe.dispatchEvent(evt);
        });

        // Set iframe attributes
        iframe.addEventListener('load', () => {
            if (iframe.contentDocument) iframe.contentDocument.documentElement.dataset.roomTheme =
                document.body.dataset.roomTheme || 'light';
        });
        iframe.allow = "geolocation 'self'";
        iframe.style.width = this.screenSize.width + 'px';
        iframe.style.height = this.screenSize.height + 'px';
        iframe.style.padding = IFRAME_PADDING + 'px';
        iframe.style.boxSizing = 'border-box';
        iframe.style.opacity = '1';
        iframe.style.display = 'block';
        iframe.id = 'computer-screen';
        iframe.frameBorder = '0';
        iframe.title = 'Yusuf’s Studio Display';

        // Add iframe to container
        mountScreenPreview(iframe, container, 'display', './laptop/?device=studio-display', '.dev-shell');

        // Create CSS plane
        this.createCssPlane(container);
    }

    /**
     * Creates a CSS plane and GL plane to properly occlude the CSS plane
     * @param element the element to create the css plane for
     */
    createCssPlane(element: HTMLElement) {
        // Create CSS3D object
        const object = new CSS3DObject(element);

        // copy monitor position and rotation
        object.position.copy(this.position);
        object.rotation.copy(this.rotation);

        // Add to CSS scene
        this.cssScene.add(object);

        // Create GL plane
        // A transparent black pixel reveals the HTML below without adding light to it.
        const material = new THREE.MeshBasicMaterial({ color: 0x000000 });
        material.side = THREE.DoubleSide;
        material.opacity = 0;
        material.transparent = true;
        // NoBlending allows the GL plane to occlude the CSS plane
        material.blending = THREE.NoBlending;

        // Create plane geometry
        const geometry = new THREE.PlaneGeometry(
            this.screenSize.width,
            this.screenSize.height
        );

        // Create the GL plane mesh
        const mesh = new THREE.Mesh(geometry, material);

        // Copy the position, rotation and scale of the CSS plane to the GL plane
        mesh.position.copy(object.position);
        mesh.rotation.copy(object.rotation);
        mesh.scale.copy(object.scale);

        // Add to gl scene
        this.scene.add(mesh);
    }

}
