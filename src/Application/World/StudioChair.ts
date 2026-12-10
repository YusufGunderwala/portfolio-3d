import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import { createChair } from './ChairModel';

export default class StudioChair {
    readonly model=createChair();
    private reduced=matchMedia('(prefers-reduced-motion: reduce)');
    private elapsed=0;
    private frame=0;

    constructor(private app:Application){
        let reflection:THREE.Texture|null=null;
        app.scene.traverse(node=>{if(node instanceof THREE.Mesh&&node.material instanceof THREE.MeshStandardMaterial&&node.material.envMap)reflection=node.material.envMap;});
        this.model.root.traverse(node=>{if(node instanceof THREE.Mesh&&node.material instanceof THREE.MeshStandardMaterial){node.material.envMap=reflection;node.material.envMapIntensity=.65;}});
        app.scene.add(this.model.root);
        app.renderer.instance.shadowMap.needsUpdate=true;
    }
    update(){
        if (document.hidden || !document.body.classList.contains('room-entered') ||
            (!this.app.camera.freeCam && this.app.camera.currentKeyframe !== CameraKey.DESK)) return;
        if(this.reduced.matches){
            if(this.model.swivel.rotation.y!==0){this.model.swivel.rotation.y=0;this.app.renderer.invalidate();}
            return;
        }
        const dt=Math.min(this.app.time.delta,50);this.elapsed+=dt;this.frame+=dt;
        if(this.frame<1000/30)return;this.frame%=1000/30;
        // A small, unhurried swivel followed by a rest; the wheelbase never moves.
        const t=(this.elapsed%18000)/8000;
        const angle=t<1?Math.sin(t*Math.PI*2)*Math.pow(Math.sin(t*Math.PI),2)*.24:0;
        if(Math.abs(this.model.swivel.rotation.y-angle)<.00001)return;
        this.model.swivel.rotation.y=angle;
        // Keep the cached room shadows during this small ambient movement.
        this.app.renderer.invalidate(true);
    }
    destroy(){
        this.app.scene.remove(this.model.root);
        const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
        this.model.root.traverse(node=>{if(node instanceof THREE.Mesh){geometries.add(node.geometry);([] as THREE.Material[]).concat(node.material).forEach(m=>materials.add(m));}});
        geometries.forEach(g=>g.dispose());materials.forEach(m=>{if(m instanceof THREE.MeshStandardMaterial)m.map?.dispose();m.dispose();});
    }
}
