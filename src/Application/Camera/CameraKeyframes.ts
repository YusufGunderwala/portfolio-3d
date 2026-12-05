import { display } from '../World/StudioDisplay';
import * as THREE from 'three';
import { CameraKey } from './Camera';
import Time from '../Utils/Time';
import Application from '../Application';
import Mouse from '../Utils/Mouse';
import Sizes from '../Utils/Sizes';

export class CameraKeyframeInstance {
    position: THREE.Vector3;
    focalPoint: THREE.Vector3;

    constructor(keyframe: CameraKeyframe) {
        this.position = keyframe.position;
        this.focalPoint = keyframe.focalPoint;
    }

    update() {}
}

const keys: Record<Exclude<CameraKey, CameraKey.POSTERS>, CameraKeyframe> = {
    idle: {
        position: new THREE.Vector3(-11760, 7280, 14560),
        focalPoint: new THREE.Vector3(0, 250, 0),
    },
    printer: {position:new THREE.Vector3(),focalPoint:new THREE.Vector3()},
    laptop: {position:new THREE.Vector3(),focalPoint:new THREE.Vector3()},
    tablet: {position:new THREE.Vector3(),focalPoint:new THREE.Vector3()},
    monitor: {
        position: new THREE.Vector3(0, display.y, 2000),
        focalPoint: new THREE.Vector3(0, display.y, 0),
    },
    desk: {
        position: new THREE.Vector3(0, 1800, 5500),
        focalPoint: new THREE.Vector3(0, 500, 0),
    },
    loading: {
        position: new THREE.Vector3(-35000, 35000, 35000),
        focalPoint: new THREE.Vector3(0, -5000, 0),
    },
    orbitControlsStart: {
        position: new THREE.Vector3(-15000, 10000, 15000),
        focalPoint: new THREE.Vector3(-100, 350, 0),
    },
};

export class MonitorKeyframe extends CameraKeyframeInstance {
    application: Application;
    sizes: Sizes;
    targetPos: THREE.Vector3;
    origin: THREE.Vector3;

    constructor() {
        const keyframe = keys.monitor;
        super(keyframe);
        this.application = new Application();
        this.sizes = this.application.sizes;
        this.origin = new THREE.Vector3().copy(keyframe.position);
        this.targetPos = new THREE.Vector3().copy(keyframe.position);
    }

    update() {
        const aspect = this.sizes.height / this.sizes.width;
        const halfHeight = Math.max(display.height, display.width * aspect) / 2;
        this.targetPos.z = display.z + 1.1 * halfHeight / Math.tan(THREE.MathUtils.degToRad(35 / 2));
        this.position.copy(this.targetPos);
    }
}

export class LoadingKeyframe extends CameraKeyframeInstance {
    constructor() {
        const keyframe = keys.loading;
        super(keyframe);
    }

    update() {}
}

export class DeskKeyframe extends CameraKeyframeInstance {
    private reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    private finePointer=window.matchMedia('(hover: hover) and (pointer: fine)');
    origin: THREE.Vector3;
    application: Application;
    mouse: Mouse;
    sizes: Sizes;
    targetFoc: THREE.Vector3;
    targetPos: THREE.Vector3;

    constructor() {
        const keyframe = keys.desk;
        super(keyframe);
        this.application = new Application();
        this.mouse = this.application.mouse;
        this.sizes = this.application.sizes;
        this.origin = new THREE.Vector3().copy(keyframe.position);
        this.targetFoc = new THREE.Vector3().copy(keyframe.focalPoint);
        this.targetPos = new THREE.Vector3().copy(keyframe.position);
    }

    update() {
        this.targetFoc.set(0,500,0);
        this.targetPos.copy(this.origin);

        const aspect = this.sizes.height / this.sizes.width;
        this.targetPos.z = this.origin.z + aspect * 3000 - 1800;
        const follow=!this.reduced.matches&&this.finePointer.matches&&!this.mouse.inComputer;
        if(follow){
            const x=THREE.MathUtils.clamp(this.mouse.x/this.sizes.width*2-1,-1,1);
            const y=THREE.MathUtils.clamp(this.mouse.y/this.sizes.height*2-1,-1,1);
            this.targetPos.x+=x*210;this.targetPos.y-=y*105;
        }
        this.focalPoint.copy(this.targetFoc);
        if(!follow||this.position.distanceToSquared(this.targetPos)<.04)this.position.copy(this.targetPos);
        else this.position.lerp(this.targetPos,1-Math.exp(-Math.min(this.application.time.delta,50)/100));
    }
}

export class IdleKeyframe extends CameraKeyframeInstance {
    time: Time;
    origin: THREE.Vector3;

    constructor() {
        const keyframe = keys.idle;
        super(keyframe);
        this.origin = new THREE.Vector3().copy(keyframe.position);
        this.time = new Application().time;
    }

    update() {
        // A settled overview lets the GPU sleep; explore with the camera controls.
        this.position.copy(this.origin);
    }
}

export class OrbitControlsStart extends CameraKeyframeInstance {
    constructor() {
        const keyframe = keys.orbitControlsStart;
        super(keyframe);
    }

    update() {}
}
