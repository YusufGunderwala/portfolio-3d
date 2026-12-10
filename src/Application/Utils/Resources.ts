import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import EventEmitter from './EventEmitter';
import Loading from './Loading';

const deferredAudio = (source: Resource) => source.type === 'audio' && source.name !== 'startup';

export default class Resources extends EventEmitter {
    sources: Resource[];
    // Not sure about this one
    items: {
        texture: { [name: string]: LoadedTexture | undefined };
        cubeTexture: { [name: string]: LoadedCubeTexture };
        gltfModel: { [name: string]: LoadedModel };
        audio: { [name: string]: LoadedAudio };
    };
    toLoad: number;
    loaded: number;
    loaders: {
        gltfLoader: GLTFLoader;
        textureLoader: THREE.TextureLoader;
        cubeTextureLoader: THREE.CubeTextureLoader;
        audioLoader: THREE.AudioLoader;
    };
    application: Application;
    loading: Loading;

    constructor(sources: Resource[]) {
        super();

        this.sources = sources;

        this.items = { texture: {}, cubeTexture: {}, gltfModel: {}, audio: {} };
        this.toLoad = this.sources.filter(source => !deferredAudio(source)).length;
        this.loaded = 0;
        this.application = new Application();
        this.loading = this.application.loading;

        this.setLoaders();
        this.startLoading();
        document.addEventListener('loadingScreenDone', () => {
            window.setTimeout(() => this.loadInteractionAudio(), 1000);
        }, { once: true });
    }

    setLoaders() {
        this.loaders = {
            gltfLoader: new GLTFLoader(),
            textureLoader: new THREE.TextureLoader(),
            cubeTextureLoader: new THREE.CubeTextureLoader(),
            // Background audio decoding does not invalidate the rendered room.
            audioLoader: new THREE.AudioLoader(new THREE.LoadingManager()),
        };
    }

    startLoading() {
        // Load each source
        for (const source of this.sources) {
            if (deferredAudio(source)) continue;
            if (source.type === 'gltfModel') {
                this.loaders.gltfLoader.load(source.path, (file) => {
                    this.sourceLoaded(source, file);
                });
            } else if (source.type === 'texture') {
                this.loaders.textureLoader.load(source.path, (file) => {
                    file.encoding = THREE.sRGBEncoding;
                    this.sourceLoaded(source, file);
                }, undefined, source.optional ? () => this.sourceLoaded(source, undefined) : undefined);
            } else if (source.type === 'cubeTexture') {
                this.loaders.cubeTextureLoader.load(source.path, (file) => {
                    this.sourceLoaded(source, file);
                });
            } else if (source.type === 'audio') {
                this.loaders.audioLoader.load(source.path, (buffer) => {
                    this.sourceLoaded(source, buffer);
                },undefined,()=>{
                    // Sound is optional; a failed audio download must not trap visitors in boot.
                    this.sourceLoaded(source,undefined as unknown as LoadedResource);
                });
            }
        }
    }

    private loadInteractionAudio() {
        for (const source of this.sources) {
            if (source.type !== 'audio' || !deferredAudio(source)) continue;
            this.loaders.audioLoader.load(source.path, buffer => {
                this.items.audio[source.name] = buffer;
            }, undefined, () => { /* Missing sound effects do not affect the workspace. */ });
        }
    }

    sourceLoaded(source: Resource, file: LoadedResource | undefined) {
        this.items[source.type][source.name] = file;

        this.loaded++;

        this.loading.trigger('loadedSource', [
            source.name,
            this.loaded,
            this.toLoad,
        ]);

        if (this.loaded === this.toLoad) {
            this.trigger('ready');
        }
    }
}
