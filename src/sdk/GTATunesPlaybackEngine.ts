import type AudioDriver from './interfaces/AudioDriver';
import type OggDecoder from './interfaces/OggDecoder';
import GTATunesAudioController from './GTATunesAudioController';
import { generateSilence, generateStatic } from '../utils/PCMGenerators';
import EventEmitter from 'eventemitter3';

export type GTATunesPlaybackEngineState = 'playing' | 'paused' | 'static' | 'stopped' | 'destroyed';

export default class GTATunesPlaybackEngine<Driver extends AudioDriver = AudioDriver> extends EventEmitter<{
    ended: [];
    'state.change': [state: GTATunesPlaybackEngineState];
}> {
    private audioAbort?: AbortController;
    private _state: GTATunesPlaybackEngineState = 'stopped';

    constructor(
        private readonly decoder: OggDecoder,
        public readonly audio: Driver,
        public readonly controller: GTATunesAudioController = new GTATunesAudioController()
    ) {
        super();

        controller.on('ended', () => {
            this.emit('ended');
        });

        controller.output.pipeTo(audio.input);
    }

    public get state(): GTATunesPlaybackEngineState {
        return this.audio.destroyed ? 'destroyed' : this._state;
    }

    private changeState(state: GTATunesPlaybackEngineState): void {
        this._state = state;
        this.emit('state.change', this._state);
    }

    public pause() {
        this.changeState('paused');
        this.controller.setGenerator(generateSilence);
    }

    public static() {
        this.changeState('static');
        this.controller.setGenerator(generateStatic);
    }

    public resume() {
        this.changeState('playing');
        this.controller.clearGenerator();
    }

    public async playURL(url: string): Promise<void> {
        this.audioAbort?.abort();
        this.controller.clearSource();

        const abort = new AbortController();

        this.audioAbort = abort;

        try {
            const response = await fetch(url, {
                signal: abort.signal
            });

            if (!response.ok || !response.body) {
                throw new Error(`Failed to fetch audio: ${response.status}`);
            }

            if (abort.signal.aborted) {
                return;
            }

            this.controller.setSource(this.decoder.decodeOgg(response.body));
        } catch (error) {
            if (!abort.signal.aborted) {
                throw error;
            }
        }
    }

    public stop(): void {
        this.audioAbort?.abort('playback stopped');
        this.audioAbort = undefined;

        this.controller.clearSource();
        this.controller.clearGenerator();
        this.changeState('stopped');
    }

    public destroy(): void {
        this.stop();

        if (!this.audio.destroyed) {
            this.audio.destroy();
        }

        if (this.state !== 'destroyed') {
            this.changeState('destroyed');
        }
    }
}
