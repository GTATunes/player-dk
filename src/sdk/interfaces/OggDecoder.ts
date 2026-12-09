export default interface OggDecoder {
    /**
     * Decodes Ogg Opus/Vorbis into raw PCM.
     *
     * @remarks See PCM_FORMAT constant
     */
    decodeOgg(ogg: ReadableStream<Uint8Array>, signal?: AbortSignal): ReadableStream<Float32Array>;
}
