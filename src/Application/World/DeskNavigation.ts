import * as THREE from 'three';
import Application from '../Application';
import {CameraKey} from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';
import CompactWorkspace, { isWorkspaceScreen, smallWorkspace } from './CompactWorkspace';

/** One navigation path for pointer, touch and keyboard users. */
export default class DeskNavigation {
    constructor(private app:Application) {
        const destinations:[string,string,CameraKey][]=[
            ['Creative work · MacBook','16-inch MacBook Pro on stand',CameraKey.LAPTOP],
            ['Development · Display','Studio Display with aluminium stand',CameraKey.MONITOR],
            ['Social profiles · iPad','13-inch iPad Pro with Magic Keyboard',CameraKey.TABLET],
            ['Résumé · Printer','Desktop printer',CameraKey.PRINTER],
        ];
        const shell=document.createElement('nav');shell.id='desk-navigation';shell.setAttribute('aria-label','Studio navigation');
        const back=document.createElement('button');back.type='button';back.textContent='Back to desk';back.hidden=true;
        const menu=document.createElement('details'),summary=document.createElement('summary');summary.id='desk-explore';summary.textContent='Explore';
        const panel=document.createElement('div');panel.id='room-device-controls';
        menu.append(summary,panel);shell.append(back,menu);document.body.append(shell);
        const readable=document.createElement('button');
        readable.type='button';readable.id='desk-readable';readable.textContent='Full screen';
        readable.hidden=true;shell.append(readable);
        let focusedScreen: CameraKey | undefined;
        const hint=document.createElement('p');hint.id='desk-hint';hint.textContent='Choose a device to explore. Tab to Explore for keyboard navigation.';document.body.append(hint);
        try{hint.hidden=sessionStorage.getItem('desk-discovered')==='yes';}catch{}
        const tip=document.createElement('div');tip.id='desk-object-label';tip.hidden=true;document.body.append(tip);
        const clear=()=>{tip.hidden=true;};
        const navigate=(key:CameraKey,sceneOnly=false)=>{
            workspace.close();
            clear();menu.open=false;hint.hidden=true;
            try{sessionStorage.setItem('desk-discovered','yes');}catch{}
            if(app.camera.freeCam)UIEventBus.dispatch('freeCamToggle',false);
            if(!sceneOnly && smallWorkspace.matches && isWorkspaceScreen(key)){
                workspace.open(key);
                return;
            }
            app.camera.transition(key, 620);
            UIEventBus.dispatch(key===CameraKey.DESK?'leftMonitor':'enterMonitor',{});
            back.hidden=key===CameraKey.DESK;

            (key===CameraKey.DESK?summary:back).focus({preventScroll:true});
            if(key===CameraKey.PRINTER)app.world.printer.preview();

        };
        const workspace = new CompactWorkspace(
            () => navigate(CameraKey.DESK),
            key => navigate(key, true),
            () => { workspace.close(); app.world.printer.print(); },
        );
        readable.onclick=()=>{
            if(focusedScreen && isWorkspaceScreen(focusedScreen)) workspace.open(focusedScreen);
        };
        back.onclick=()=>navigate(CameraKey.DESK);
        destinations.forEach(([label,,key])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>navigate(key);b.onblur=clear;panel.append(b);});
        const posterWall = document.createElement('button');
        posterWall.type = 'button';
        posterWall.textContent = 'Poster wall';
        posterWall.onclick = () => {
            menu.open = false;
            clear();
            app.world.interactions?.openPosterWall();
        };
        panel.append(posterWall);
        shell.addEventListener('mousedown',e=>e.stopPropagation());
        UIEventBus.on('enterMonitor',()=>{
            back.hidden=false;hint.hidden=true;clear();
            focusedScreen=app.camera.targetKeyframe ?? app.camera.currentKeyframe;
            const screenFocused = focusedScreen && isWorkspaceScreen(focusedScreen);
            readable.hidden = !screenFocused;
            summary.textContent = screenFocused ? 'Switch device' : 'Explore';
        });
        UIEventBus.on('leftMonitor',()=>{back.hidden=true;readable.hidden=true;focusedScreen=undefined;summary.textContent='Explore';clear();});
        document.addEventListener('keydown',e=>{if(e.key!=='Escape'||workspace.opened||document.body.classList.contains('workspace-open'))return;if(menu.open){menu.open=false;summary.focus();clear();return;}if(!back.hidden){e.stopImmediatePropagation();navigate(CameraKey.DESK);}});
        document.addEventListener('click',e=>{if(!shell.contains(e.target as Node)){menu.open=false;}});
        const ray=new THREE.Raycaster(), pointer=new THREE.Vector2();
        const pickAreas:THREE.Box3[]=[];
        UIEventBus.on('studioReady',()=>{
            for(const [,device] of destinations){
                const object=app.scene.getObjectByName(device);
                if(object)pickAreas.push(new THREE.Box3().setFromObject(object));
            }
        });
        const cameraView = () => app.camera.targetKeyframe ?? app.camera.currentKeyframe;
        const pick = (e: PointerEvent, screenOnly = false): CameraKey | undefined => {
            const view = cameraView();
            if (workspace.opened || !document.body.classList.contains('room-entered') || app.camera.freeCam ||
                view === CameraKey.POSTERS || view === CameraKey.ORBIT_CONTROLS_START || !(e.target instanceof Element) ||
                !e.target.closest('#css, #webgl') || e.target.closest('button,a,summary,nav,input,dialog')) return;
            const screen = e.target.closest<HTMLElement>('[data-screen-device]');
            if (screen) return destinations.find(([, , key]) => key === screen.dataset.screenDevice)?.[2];
            // Projected panels already identify themselves on hover. Save 3D picking for intentional clicks.
            if (screenOnly) return;
            const background = view && isWorkspaceScreen(view) ? CameraKey.DESK : undefined;
            pointer.set(e.clientX/app.sizes.width*2-1,1-e.clientY/app.sizes.height*2);
            ray.setFromCamera(pointer,app.camera.instance);
            if(pickAreas.length===destinations.length&&!pickAreas.some(box=>ray.ray.intersectsBox(box)))return background;
            const nearest=ray.intersectObjects(app.scene.children,true).find(h=>{for(let n:THREE.Object3D|null=h.object;n;n=n.parent)if(!n.visible)return false;return true;});
            for (let node: THREE.Object3D | null = nearest?.object ?? null; node; node = node.parent) {
                const name = node.userData.device || node.name;
                const device = destinations.find(([, model]) => model === name);
                if (device) return device[2];
            }
            return background;
        };
        let start: { x: number; y: number; id: number; destination: CameraKey } | undefined;
        document.addEventListener('pointerdown', e => {
            if (!e.isPrimary || e.button !== 0) return;
            const destination = pick(e);
            start = destination && destination !== cameraView()
                ? { x: e.clientX, y: e.clientY, id: e.pointerId, destination } : undefined;
        }, true);
        const cancelPick = () => { start = undefined; clear(); };
        document.addEventListener('pointercancel', cancelPick);
        window.addEventListener('blur', cancelPick);
        document.addEventListener('pointerup',e=>{
            const first=start;
            if(!first || e.pointerId!==first.id)return;
            start=undefined;
            // Keep the original hit when the camera moves slightly between press and release.
            if (Math.hypot(e.clientX-first.x,e.clientY-first.y) >= 8) return;
            const view = cameraView();
            if (first.destination !== view) navigate(first.destination, Boolean(view && isWorkspaceScreen(view)));
        },true);
        let last=0;
        document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||performance.now()-last<100)return;last=performance.now();const key=pick(e,true);const device=key!==cameraView() && destinations.find(([, , destination])=>destination===key);if(!device){clear();return;}tip.textContent=device[0];tip.style.left=Math.min(e.clientX+14,innerWidth-240)+'px';tip.style.top=Math.max(8,e.clientY-42)+'px';tip.hidden=false;});
    }
}
