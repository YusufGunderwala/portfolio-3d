import * as THREE from 'three';
import Application from '../Application';
import Resources from '../Utils/Resources';

export default class Environment {
    application: Application;
    scene: THREE.Scene;
    resources: Resources;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        this.resources = this.application.resources;

        this.setModel();
    }

    setModel() {
        const floor=new THREE.Mesh(new THREE.PlaneGeometry(2400000,2400000),
            new THREE.MeshStandardMaterial({color:0x74706a,roughness:.93}));
        floor.name='Studio floor';
        floor.rotation.x=-Math.PI/2;
        floor.position.y=-2990;
        floor.receiveShadow=true;
        this.scene.add(floor);
    }

    update() {}
}
