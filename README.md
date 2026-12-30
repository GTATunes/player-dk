# @gtatunes/player-dk

GTATunes Player Developer Kit

## Installation

Add the following package definition to your `package.json`:

```json
{
    "dependencies": {
        "@gtatunes/player-dk": "github:gtatunes/player-dk#v0.0.5-prerelease"
    }
}
```

```bash
npm install @gtatunes/player-dk # soon™
```

## Setup

The packages entry point exposes a function to create an instance of the `GTATunesPlayerSDK`.

*Note: You will need to create a `GTATunesRestSDK` instance for the `GTATunesPlayerSDK` constructor.*

```ts
const rest = createGTATunesRestSDK(); // see @gtatunes/rest-dk

const player = createGTATunesPlayer(
    rest
);
```

## SDK Modules

The SDK exposes modules for each supported game through the `m` property.

| Game | Module Key | Available |
|---|---|---|
| [III](https://github.com/GTATunes/player-dk/blob/main/src/modules/IIIModule.ts) | `iii` | **Yes** |
| [Vice City](https://github.com/GTATunes/player-dk/blob/main/src/modules/ViceCityModule.ts) | `vc` | **Yes** |
| [San Andreas](https://github.com/GTATunes/player-dk/blob/main/src/modules/SanAndreasModule.ts) | `sa` | **Yes** |
| ~~V~~ | ~~`v`~~ | **No** |
| ~~IV~~ | ~~`iv`~~ | **No** |
| [VI](https://github.com/GTATunes/player-dk/blob/main/src/modules/VIModule.ts) | `vi` | **Yes** |

## Broadcast Generation

Each game module exposes a `generateBroadcast` method that can be used for generating a `GTATunesPlayer.Generic.Broadcast`

## Implementing a GTATunes Compatible Player

To create a player compatible with the GTATunes playback engine, you'll need to implement three interfaces: `AudioDriver`, `OggDecoder`, and `BroadcastController`.

Each interface handles a different part of the playback pipeline, allowing you to implement the player for different environments without modifying the core SDK.

### [AudioDriver](https://github.com/GTATunes/player-dk/blob/main/src/sdk/interfaces/AudioDriver.ts)

The audio driver is responsible for delivering PCM audio to your target playback environment (e.g., `HTMLAudioElement`, MPV, or another audio backend).

It exposes a `WritableStream<Float32Array>` that accepts PCM audio from the playback engine. Your implementation is responsible for consuming this data and forwarding it to the underlying audio output.

The interface also provides a `destroyed` property for checking its lifecycle state and a `destroy()` method for releasing resources when the driver is no longer needed.

See [`src/consts/PCM_FORMAT.ts`](https://github.com/GTATunes/player-dk/blob/main/src/consts/PCM_FORMAT.ts) for the required PCM format.

### [OggDecoder](https://github.com/GTATunes/player-dk/blob/main/src/sdk/interfaces/OggDecoder.ts)

The OGG decoder is responsible for converting audio streams received from the GTATunes API into raw PCM audio.

The `decodeOgg()` method accepts a `ReadableStream<Uint8Array>` containing OGG Opus/Vorbis data and returns a `ReadableStream<Float32Array>` containing the decoded PCM audio.

An optional `AbortSignal` can also be provided to cancel the decoding process when playback is interrupted or the audio source changes.

See [`src/consts/PCM_FORMAT.ts`](https://github.com/GTATunes/player-dk/blob/main/src/consts/PCM_FORMAT.ts) for the required PCM output format.

### [BroadcastController](https://github.com/GTATunes/player-dk/blob/main/src/sdk/interfaces/BroadcastController.ts)

The broadcast controller manages the PCM audio stream used by the playback engine. It acts as an intermediary between audio sources and the audio driver, providing a consistent stream of PCM data for playback.

It exposes a `ReadableStream<Float32Array>` through its `output` property, along with methods for managing audio sources:

- `setSource()` - Sets a `ReadableStream<Float32Array>` as the current audio source.
- `setGenerator()` - Sets a PCM frame generator for producing audio on demand.
- `clearGenerator()` - Disables the current PCM generator.
- `clearSource()` - Clears the current audio source and its buffered data.

This interface is useful for implementing buffering, handling audio transitions, and generating audio when no active source is available.

See the [`GTATunesAudioController`](https://github.com/GTATunes/player-dk/blob/main/src/sdk/GTATunesAudioController.ts) implementation for an example of how this interface can be implemented.

### How the Interfaces Work Together

These interfaces are designed to be implementation-agnostic, meaning the GTATunes playback engine doesn't need to know how audio is decoded or where it ultimately gets played.

A typical implementation follows this flow:

1. **OggDecoder** receives the OGG audio stream from the GTATunes API and decodes it into PCM audio.
2. **BroadcastController** manages the PCM stream, allowing audio sources and generated PCM audio to be handled through a consistent output.
3. **AudioDriver** consumes the PCM stream and delivers it to the underlying playback environment.

```text
GTATunes API
     │
     ▼
  OggDecoder
     │
     │ PCM audio
     ▼
BroadcastController
     │
     │ PCM audio
     ▼
  AudioDriver
     │
     ▼
Playback Environment
(HTMLAudioElement, MPV, etc.)
```

You are not required to follow a specific internal implementation for any of these interfaces. For example, a `BroadcastController` could use buffering, direct stream forwarding, or another approach entirely, provided it satisfies the interface contract.

This separation makes it possible to support different environments and playback technologies while keeping the core GTATunes playback logic consistent.

## Basic Playback

The `GTATunesPlaybackEngine` is responsible for handling the audio playback pipeline. It connects your `OggDecoder`, `AudioDriver`, and `BroadcastController` implementations, allowing you to play audio from a GTATunes audio URL without manually managing the underlying streams.

### Creating the Playback Engine

First, create instances of your audio driver and OGG decoder.

```ts
import GTATunesPlaybackEngine from '@gtatunes/player-dk/sdk/GTATunesPlaybackEngine';

const audioDriver = new MyAudioDriver();
const oggDecoder = new MyOggDecoder();

const engine = new GTATunesPlaybackEngine(
    oggDecoder,
    audioDriver
);
```

You can also provide your own `BroadcastController` implementation as the third constructor argument. If omitted, the engine creates its default controller.

### Playing Audio

To play audio, pass a GTATunes audio URL to `playURL()`.

```ts
await engine.playURL(audioUrl);
engine.resume();
```

The engine handles the audio pipeline automatically:

1. Fetches the audio from the provided URL.
2. Passes the response stream to your OGG decoder.
3. Supplies the decoded PCM stream to the broadcast controller.
4. Pipes the controller's output into your audio driver.

Calling `resume()` enables normal PCM playback and updates the engine state to `playing`.

### Playback Controls

The playback engine provides several methods for controlling audio output.

| Method | Description |
| --- | --- |
| `pause()` | Outputs generated silence instead of decoded audio. |
| `resume()` | Resumes normal decoded audio playback. |
| `static()` | Replaces the output with generated static. |
| `stop()` | Aborts the active request and clears the current audio source and generator. |
| `destroy()` | Stops playback and destroys the audio driver. |

Pausing or switching to static does not discard the current audio source. Calling `resume()` clears the active generator and allows the controller to continue consuming the source.

### Playback State and Events

The engine exposes a readonly `state` property with the following possible values:

- `playing` - Normal PCM playback.
- `paused` - Generated silence is being output.
- `static` - Generated static is being output.
- `stopped` - Playback has been stopped.
- `destroyed` - The audio driver has been destroyed.

You can listen for state changes using the `state.change` event.

```ts
engine.on('state.change', (state) => {
    console.log('Playback state:', state);
});
```

The engine also emits an `ended` event when the active PCM source has been consumed by the broadcast controller.

```ts
engine.on('ended', () => {
    console.log('Audio source ended.');
});
```

Note that `ended` indicates that the PCM source has been consumed by the controller. It does not necessarily mean that all audio has finished playing through the underlying output device.

### Cleaning Up

When you no longer need the playback engine, call `destroy()` to stop playback and release the audio driver's resources.

```ts
engine.destroy();
```

The playback engine should be treated as a disposable resource after calling `destroy()`.

---

## GTATunes Playback

While `GTATunesPlaybackEngine` handles the underlying audio pipeline, `GTATunesPlayback` provides a higher-level interface for managing GTATunes broadcasts.

It connects a playback engine to a `GTATunesPlayerSDK` instance and handles broadcast changes, item transitions, and automatic advancement when an item finishes playing.

### Creating a Playback Instance

Create a playback engine and pass it alongside your player SDK instance.

```ts
import GTATunesPlayback from '@gtatunes/player-dk/sdk/GTATunesPlayback';

const playback = new GTATunesPlayback(
    engine,
    player
);
```

The playback instance uses the supplied engine for audio output and the player SDK to access GTATunes functionality.

### Changing Broadcasts

Use `changeBroadcast()` to load a new broadcast.

```ts
await playback.changeBroadcast(async (engine, player) => {
    // generate game specific broadcast
    const { items } = await player.m.sa.generateBroadcast({
        station: 'master_sounds'
    });

    // return newly created broadcast
    return new GTATunesBroadcast('master_sounds', engine, player.rest, items);
});
```

The callback receives the playback engine and player SDK, allowing you to create a broadcast using the appropriate game module.

When changing broadcasts, the playback instance:

1. Stops the current playback.
2. Switches the engine to generated static.
3. Creates the new broadcast using the provided callback.
4. Emits `broadcast.change`.
5. Starts playing the first item in the broadcast.

The broadcast is available through the `broadcast` property.

```ts
const broadcast = playback.broadcast;

console.log(broadcast?.currentItem);
console.log(broadcast?.currentIndex);
```

### Broadcast and Item Events

`GTATunesPlayback` exposes events for tracking broadcast and item changes.

```ts
playback.on('broadcast.change', (broadcast) => {
    console.log('Broadcast changed:', broadcast);
});

playback.on('item.change', (item, index) => {
    console.log('Now playing:', item.name);
    console.log('Item index:', index);
});
```

The `item.change` event is useful for updating your application's current track information, metadata, and playback interface.

When the playback engine emits `ended`, `GTATunesPlayback` automatically advances the active broadcast to its next item.

### Reactive References

For applications using Vue or another framework that supports Vue's reactivity system, `toRefs()` provides reactive references to the current playback information.

```ts
const {
    index,
    item,
    broadcastId,
    items,
    state
} = playback.toRefs();
```

These references are readonly and update automatically when the broadcast, current item, or playback state changes.

| Reference | Description |
| --- | --- |
| `index` | Index of the currently playing item. |
| `item` | Currently playing broadcast item. |
| `broadcastId` | ID of the active broadcast. |
| `items` | Items belonging to the active broadcast. |
| `state` | Current playback engine state. |

For example, in Vue:

```ts
import { watch } from 'vue';

watch(item, (currentItem) => {
    console.log('Now playing:', currentItem?.name);
});
```

### Cleaning Up

When finished with playback, destroy the underlying engine.

```ts
engine.destroy();
```

This stops playback and releases the audio driver's resources. The `GTATunesPlayback` instance itself does not provide a separate `destroy()` method.
