import { peripherals } from './Peripherals';
import { studioDisplay } from './StudioDisplay';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { studioDesk } from './StudioDesk';
import { studioPlants } from './Plants';
import Application from '../Application';
import { batchHardware } from './BatchHardware';
import { studioDetails } from './StudioDetails';
import { canvasMap } from './Furniture';

export default class Computer {
    application: Application;
    scene: THREE.Scene;
    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        const hardware = new THREE.Group();
        hardware.add(studioDisplay(), peripherals(), studioDesk(), studioPlants(), studioDetails(this.application.resources.items.texture));
        const brushed=canvasMap(128,64,ctx=>{
            ctx.fillStyle='#989898';ctx.fillRect(0,0,128,64);
            for(let y=0;y<64;y++){ctx.fillStyle=y%3?'#aaaaaa':'#777777';ctx.fillRect(0,y,128,1);}
        });
        const lightStudio = new RoomEnvironment();
        const filter = new THREE.PMREMGenerator(this.application.renderer.instance);
        const reflection = filter.fromScene(lightStudio, 0.04);
        filter.dispose();
        lightStudio.traverse(part => {
            if (part instanceof THREE.Mesh) {
                part.geometry.dispose();
                part.material.dispose();
            }
        });
        hardware.traverse(part => {
            if (!(part instanceof THREE.Mesh)) return;
            const materials: THREE.Material[] = [].concat(part.material);
            for (const material of materials) {
                if (material instanceof THREE.MeshStandardMaterial) {
                    material.envMap = reflection.texture;
                    if(material.metalness>.5){material.bumpMap=brushed;material.bumpScale=.28;}
                }
            }
        });
        batchHardware(hardware);
        this.scene.add(hardware);
        // Only the camera moves. The desk's lighting can be cached after the first render.
        const shadows = this.application.renderer.instance.shadowMap;
        shadows.autoUpdate = false;
        shadows.needsUpdate = true;
    }
}
