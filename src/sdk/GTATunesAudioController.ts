import type BroadcastController from './interfaces/BroadcastController';
import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import { PCM_FORMAT } from '../consts/PCM_FORMAT';
import EventEmitter from 'eventemitter3';

export default class GTATunesAudioController
    extends EventEmitter<{
        ended: [];
    }>
    implements BroadcastController
{
    public readonly output: ReadableStream<Float32Array>;

    public readonly framesPerChunk: number;
    public readonly samplesPerChunk: number;
    public readonly chunkDuration: number;

    private reader?: ReadableStreamDefaultReader<Float32Array>;
    private generator?: GTATunesPlayer.PCMFrameGenerator;

    private buffer = new Float32Array(0);
    private nextChunkTime = 0;
    private generation = 0;
    private reading = false;
    private ended = false;
    private endPending = false;

    constructor() {
        super();

        const chunkDuration = 100; // 100ms audio chunks

        this.framesPerChunk = Math.round((PCM_FORMAT.sampleRate * chunkDuration) / 1000);

        if (!Number.isSafeInteger(this.framesPerChunk) || this.framesPerChunk < 1) {
            throw new RangeError('Invalid chunk duration.');
        }

        this.samplesPerChunk = this.framesPerChunk * PCM_FORMAT.channels;

        this.chunkDuration = (this.framesPerChunk / PCM_FORMAT.sampleRate) * 1000;

        this.output = new ReadableStream<Float32Array>(
            {
                pull: async controller => {
                    await this.waitForNextChunk();

                    // The previous chunk has now had time to finish playing.
                    if (this.endPending && !this.generator && this.buffer.length === 0) {
                        this.endPending = false;
                        this.emit('ended');
                    }

                    controller.enqueue(this.generateChunk());

                    this.fillBuffer();
                },

                cancel: () => {
                    this.clearSource();
                    this.generator = undefined;
                }
            },
            {
                highWaterMark: 0
            }
        );
    }

    public setSource(source: ReadableStream<Float32Array>): void {
        this.clearSource();

        this.reader = source.getReader();
        this.generator = undefined;
        this.ended = false;

        this.fillBuffer();
    }

    public setGenerator(generator: GTATunesPlayer.PCMFrameGenerator): void {
        this.generator = generator;
    }

    public clearSource(): void {
        this.generation++;

        const reader = this.reader;

        this.reader = undefined;
        this.buffer = new Float32Array(0);
        this.reading = false;
        this.ended = false;
        this.endPending = false;

        if (reader) {
            void reader
                .cancel()
                .catch(() => {})
                .finally(() => reader.releaseLock());
        }
    }

    public clearGenerator(): void {
        this.generator = undefined;
        this.fillBuffer();
    }

    private generateChunk(): Float32Array {
        if (this.generator) {
            const chunk = this.generator(this.framesPerChunk);

            if (chunk.length !== this.samplesPerChunk) {
                throw new Error('Invalid generated PCM chunk size.');
            }

            return chunk;
        }

        const output = new Float32Array(this.samplesPerChunk);

        // Output silence while waiting for sufficient audio.
        if (!this.ended && this.buffer.length < this.samplesPerChunk) {
            return output;
        }

        const length = Math.min(this.buffer.length, this.samplesPerChunk);

        output.set(this.buffer.subarray(0, length));

        this.buffer = this.buffer.slice(length);

        return output;
    }

    private fillBuffer(): void {
        if (
            !this.reader ||
            this.reading ||
            this.ended ||
            this.generator ||
            this.buffer.length >= this.samplesPerChunk * 5
        ) {
            return;
        }

        const reader = this.reader;
        const generation = this.generation;

        this.reading = true;

        void reader
            .read()
            .then(({ done, value }) => {
                if (generation !== this.generation) {
                    return;
                }

                if (done) {
                    this.ended = true;
                    this.endPending = true;
                    return;
                }

                if (value.length % PCM_FORMAT.channels !== 0) {
                    throw new Error('Incomplete PCM frame.');
                }

                const buffer = new Float32Array(this.buffer.length + value.length);

                buffer.set(this.buffer);
                buffer.set(value, this.buffer.length);

                this.buffer = buffer;
            })
            .catch(error => {
                if (generation === this.generation) {
                    this.ended = true;
                    console.error('PCM source error:', error);
                }
            })
            .finally(() => {
                if (generation === this.generation) {
                    this.reading = false;
                    this.fillBuffer();
                }
            });
    }

    private async waitForNextChunk(): Promise<void> {
        const now = performance.now();

        this.nextChunkTime = Math.max(now, this.nextChunkTime);

        const delay = this.nextChunkTime - now;

        this.nextChunkTime += this.chunkDuration;

        if (delay > 0) {
            await new Promise<void>(resolve => {
                setTimeout(resolve, delay);
            });
        }
    }
}
