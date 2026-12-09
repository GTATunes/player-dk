import { PCM_FORMAT } from '../consts/PCM_FORMAT';

export function generateSilence(frames: number): Float32Array {
    return new Float32Array(frames * PCM_FORMAT.channels);
}

export function generateStatic(frames: number): Float32Array {
    return Float32Array.from({ length: frames * PCM_FORMAT.channels }, () => (Math.random() * 2 - 1) * 0.05);
}
