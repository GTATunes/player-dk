export default interface AudioDriver {
    get input(): WritableStream<Float32Array>;
    get destroyed(): boolean;

    destroy(): Promise<void>;
}
