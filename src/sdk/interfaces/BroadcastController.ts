import type { GTATunesPlayer } from '../../types/gtatunes-player-sdk';

export default interface BroadcastController {
    readonly output: ReadableStream<Float32Array>;

    setSource(source: ReadableStream<Float32Array>): void;
    setGenerator(generator: GTATunesPlayer.PCMFrameGenerator): void;
    clearGenerator(): void;

    clearSource(): void;
}
