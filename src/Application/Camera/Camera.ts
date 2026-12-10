import * as THREE from 'three';
import Application from '../Application';
import Sizes from '../Utils/Sizes';
import EventEmitter from '../Utils/EventEmitter';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import TWEEN from '@tweenjs/tween.js';
import Renderer from '../Renderer';
import Resources from '../Utils/Resources';
import UIEventBus from '../UI/EventBus';
import Time from '../Utils/Time';
import BezierEasing from 'bezier-easing';
import {roomOrbitLimit} from '../World/StudioWall';
import {
    CameraKeyframeInstance,
    MonitorKeyframe,
    IdleKeyframe,
    DeskKeyframe,
    OrbitControlsStart,
} from './CameraKeyframes';

export enum CameraKey {
    IDLE = 'idle',
    INTRO = 'intro',
    MONITOR = 'monitor',
    LAPTOP = 'laptop',
    TABLET = 'tablet',
    PRINTER = 'printer',
    POSTERS = 'posters',
    DESK = 'desk',
    ORBIT_CONTROLS_START = 'orbitControlsStart',
}
export default class Camera extends EventEmitter {
    application: Application;
    sizes: Sizes;
    scene: THREE.Scene;
    instance: THREE.PerspectiveCamera;
    renderer: Renderer;
    resources: Resources;
    time: Time;

    position: THREE.Vector3;
    focalPoint: THREE.Vector3;

    freeCam: boolean;
    orbitControls: OrbitControls;

    currentKeyframe: CameraKey | undefined;
    targetKeyframe: CameraKey | undefined;
    private cancelWorkspaceWait?: () => void;
    keyframes: { [key in CameraKey]: CameraKeyframeInstance };

    constructor() {
        super();
        this.application = new Application();
        this.sizes = this.application.sizes;
        this.scene = this.application.scene;
        this.renderer = this.application.renderer;
        this.resources = this.application.resources;
        this.time = this.application.time;

        this.position = new THREE.Vector3(0, 0, 0);
        this.focalPoint = new THREE.Vector3(0, 0, 0);

        this.freeCam = false;

        const idle = new IdleKeyframe();
        this.keyframes = {
            idle,
            intro: new CameraKeyframeInstance({
                position: idle.focalPoint.clone().lerp(idle.position, 1.38),
                focalPoint: idle.focalPoint.clone(),
            }),
            monitor: new MonitorKeyframe(),
            laptop: new CameraKeyframeInstance({position:new THREE.Vector3(),focalPoint:new THREE.Vector3()}),
            tablet: new CameraKeyframeInstance({position:new THREE.Vector3(),focalPoint:new THREE.Vector3()}),
            printer: new CameraKeyframeInstance({position:new THREE.Vector3(),focalPoint:new THREE.Vector3()}),
            posters: new CameraKeyframeInstance({position:new THREE.Vector3(),focalPoint:new THREE.Vector3()}),
            desk: new DeskKeyframe(),
            orbitControlsStart: new OrbitControlsStart(),
        };


        this.setInstance();
        this.setMonitorListeners();
        this.setFreeCamListeners();
        document.addEventListener('loadingScreenDone', () => {
            if (this.currentKeyframe === CameraKey.INTRO) this.transition(CameraKey.IDLE, 1150);
        }, { once: true });
    }

    transition(
        key: CameraKey,
        duration: number = 1000,
        easing?: any,
        callback?: () => void
    ) {
        if (key !== CameraKey.POSTERS && (this.currentKeyframe === key || this.targetKeyframe === key)) return;
        if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)duration=1;

        this.cancelWorkspaceWait?.();
        this.cancelWorkspaceWait = undefined;
        if (this.targetKeyframe) TWEEN.removeAll();

        this.currentKeyframe = undefined;
        this.targetKeyframe = key;

        const begin = () => this.moveTo(key, duration, easing, callback);
        if (this.renderer) this.cancelWorkspaceWait = this.renderer.waitForWorkspace(key, begin);
        else begin();
    }

    private moveTo(key: CameraKey, duration: number, easing?: any, callback?: () => void) {
        const keyframe = this.keyframes[key];
        keyframe.update();

        const posTween = new TWEEN.Tween(this.position)
            .to(keyframe.position, duration)
            .easing(easing || TWEEN.Easing.Sinusoidal.InOut)
            .onComplete(() => {
                this.currentKeyframe = key;
                this.targetKeyframe = undefined;
                if (callback) callback();
            });

        const focTween = new TWEEN.Tween(this.focalPoint)
            .to(keyframe.focalPoint, duration)
            .easing(easing || TWEEN.Easing.Sinusoidal.InOut);

        posTween.start();
        focTween.start();
    }

    setInstance() {
        this.instance = new THREE.PerspectiveCamera(
            35,
            this.sizes.width / this.sizes.height,
            100,
            900000
        );
        // Warm the opening angle while the loading screen still covers the room.
        this.currentKeyframe = window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? CameraKey.IDLE : CameraKey.INTRO;

        this.scene.add(this.instance);
    }

    setMonitorListeners() {
        this.on('leftMonitor', () => {
            if (this.currentKeyframe === CameraKey.TABLET || this.targetKeyframe === CameraKey.TABLET) return;
            if (this.currentKeyframe === CameraKey.LAPTOP || this.targetKeyframe === CameraKey.LAPTOP || this.currentKeyframe === CameraKey.PRINTER || this.targetKeyframe === CameraKey.PRINTER) return;
            this.transition(CameraKey.DESK);
            UIEventBus.dispatch('leftMonitor', {});
        });
    }

    setFreeCamListeners() {
        UIEventBus.on('freeCamToggle', (toggle: boolean) => {
            // if (toggle === this.freeCam) return;
            if (toggle) {
                this.transition(
                    CameraKey.ORBIT_CONTROLS_START,
                    750,
                    BezierEasing(0.13, 0.99, 0, 1),
                    () => {
                        this.instance.position.copy(
                            this.keyframes.orbitControlsStart.position
                        );

                        this.orbitControls.update();
                        this.freeCam = true;
                    }
                );
                // @ts-ignore
                document.getElementById('webgl').style.pointerEvents = 'auto';
            } else {
                this.freeCam = false;
                this.transition(
                    CameraKey.IDLE,
                    4000,
                    TWEEN.Easing.Exponential.Out
                );
                // @ts-ignore
                document.getElementById('webgl').style.pointerEvents = 'none';
            }
        });
    }

    resize() {
        this.instance.aspect = this.sizes.width / this.sizes.height;
        this.instance.updateProjectionMatrix();
    }

    createControls() {
        this.renderer = this.application.renderer;
        this.orbitControls = new OrbitControls(
            this.instance,
            this.renderer.instance.domElement
        );

        const { x, y, z } = this.keyframes.orbitControlsStart.focalPoint;
        this.orbitControls.target.set(x, y, z);

        this.orbitControls.enablePan = false;
        this.orbitControls.enableDamping = true;
        this.orbitControls.object.position.copy(
            this.keyframes.orbitControlsStart.position
        );
        this.orbitControls.dampingFactor = 0.05;
        this.orbitControls.maxPolarAngle = Math.PI / 2;
        this.orbitControls.minPolarAngle = .3;
        // This is a room: orbit in front of the solid back wall, never through it.
        this.orbitControls.minAzimuthAngle = -roomOrbitLimit;
        this.orbitControls.maxAzimuthAngle = roomOrbitLimit;
        this.orbitControls.minDistance = 4000;
        this.orbitControls.maxDistance = 29000;

        this.orbitControls.update();
        this.update();
    }

    update() {
        TWEEN.update();

        if (this.freeCam && this.orbitControls) {
            this.position.copy(this.orbitControls.object.position);
            this.focalPoint.copy(this.orbitControls.target);
            this.orbitControls.update();
            return;
        }

        if(this.currentKeyframe)this.keyframes[this.currentKeyframe].update();
        if(this.targetKeyframe)this.keyframes[this.targetKeyframe].update();

        if (this.currentKeyframe) {
            const keyframe = this.keyframes[this.currentKeyframe];
            this.position.copy(keyframe.position);
            this.focalPoint.copy(keyframe.focalPoint);
        }

        this.instance.position.copy(this.position);
        this.instance.lookAt(this.focalPoint);
    }
}
