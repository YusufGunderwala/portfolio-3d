import Application from '../Application';
import Resources from '../Utils/Resources';
import ComputerSetup from './Computer';
import MonitorScreen from './MonitorScreen';
import Environment from './Environment';
import FloorLamp from './FloorLamp';
import StudioChair from './StudioChair';
import StudioStorage from './StudioStorage';
import StudioInteractions from './StudioInteractions';
import ResumePrinter from './ResumePrinter';
import LaptopScreen from './LaptopScreen';
import TabletScreen from './TabletScreen';
import Cursor from './Cursor';
import Hitboxes from './Hitboxes';
import AudioManager from '../Audio/AudioManager';
export default class World {
    application: Application;
    scene: THREE.Scene;
    resources: Resources;

    // Objects in the scene
    environment: Environment;
    lamp: FloorLamp;
    chair: StudioChair;
    storage: StudioStorage;
    interactions: StudioInteractions;
    laptop: LaptopScreen;
    tablet: TabletScreen;
    printer: ResumePrinter;
    computerSetup: ComputerSetup;
    monitorScreen: MonitorScreen;
    cursor: Cursor;
    audioManager: AudioManager;
    ready=false;
    preparationProgress=0;
    private preparationTimer:number|undefined;
    private preparationFrame:number|undefined;
    private disposed=false;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        this.resources = this.application.resources;
        // Wait for resources
        this.resources.on('ready', () => {
            const stages=[
                ()=>{this.environment=new Environment();},
                ()=>{this.computerSetup=new ComputerSetup();},
                ()=>{this.monitorScreen=new MonitorScreen();},
                ()=>{this.printer=new ResumePrinter(this.application);this.laptop=new LaptopScreen(this.application);},
                ()=>{this.tablet=new TabletScreen(this.application);},
                ()=>{this.chair=new StudioChair(this.application);this.storage=new StudioStorage(this.application);},
                ()=>{this.lamp=new FloorLamp(this.application);this.audioManager=new AudioManager();this.interactions=new StudioInteractions(this.application);},
                ()=>{this.application.renderer.instance.compile(this.scene,this.application.camera.instance);}
            ];
            let index=0;
            const next=()=>{
                if(this.disposed)return;
                stages[index++]();this.preparationProgress=index/stages.length;
                document.dispatchEvent(new CustomEvent('studioPreparation',{detail:{progress:this.preparationProgress}}));
                if(index<stages.length)schedule();
                else{this.ready=true;this.application.renderer.invalidate();document.dispatchEvent(new Event('studioReady'));}
            };
            // Yield a paint between expensive geometry, environment-map and shader work.
            const schedule=()=>{this.preparationFrame=requestAnimationFrame(()=>{this.preparationTimer=window.setTimeout(next,0);});};
            schedule();
        });
    }

    update() {
        if(this.laptop)this.laptop.update();
        if (this.chair) this.chair.update();
        if (this.storage) this.storage.update();
        if (this.interactions) this.interactions.update();
        if (this.printer) this.printer.update();
        if (this.lamp) this.lamp.update();
        if (this.audioManager) this.audioManager.update();
    }
    cancelPreparation(){this.disposed=true;cancelAnimationFrame(this.preparationFrame!);clearTimeout(this.preparationTimer);}
}
