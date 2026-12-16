import type GTATunesRestSDK from '@gtatunes/rest-dk/sdk/GTATunesRestSDK';
import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import type GTATunesPlayerSDK from './GTATunesPlayerSDK';
import type GTATunesPlaybackEngine from './GTATunesPlaybackEngine';
import type GTATunesBroadcast from './GTATunesBroadcast';
import { EventEmitter } from 'eventemitter3';
import { customRef } from '@vue/reactivity';

export default class GTATunesPlayback<
    Item extends GTATunesPlayer.Generic.BroadcastItem = GTATunesPlayer.Generic.BroadcastItem,
    Engine extends GTATunesPlaybackEngine = GTATunesPlaybackEngine
> extends EventEmitter<{
    'broadcast.change': [broadcast: GTATunesBroadcast<Item>];
    'item.change': [item: Item, index: number];
}> {
    private _broadcast: GTATunesBroadcast<Item> | undefined = undefined;

    constructor(
        public readonly engine: Engine,
        protected readonly player: GTATunesPlayerSDK
    ) {
        super();

        this.engine.on('ended', async () => {
            if (!this.broadcast) {
                return;
            }

            await this.broadcast.next();
        });
    }

    async changeBroadcast(
        create: (engine: Engine, player: GTATunesPlayerSDK) => Promise<GTATunesBroadcast<Item>>
    ): Promise<void> {
        this.engine.stop();
        this.engine.static();
        this._broadcast = await create(this.engine, this.player);
        this._broadcast.on('item.change', (...args) => {
            this.emit('item.change', ...args);
        });
        this.emit('broadcast.change', this._broadcast);
        await this._broadcast.playIndex(0);
    }

    public get broadcast() {
        return this._broadcast;
    }

    protected get rest(): GTATunesRestSDK {
        return this.player.rest;
    }

    public toRefs() {
        const createRef = <T>(getter: () => T) => {
            let invalidate!: () => void;

            const value = customRef<T>((track, trigger) => {
                invalidate = trigger;

                return {
                    get() {
                        track();
                        return getter();
                    },
                    set() {
                        throw new Error('Ref is readonly.');
                    }
                };
            });

            return { value, invalidate };
        };

        const index = createRef(() => this.broadcast?.currentIndex ?? -1);
        const item = createRef(() => this.broadcast?.currentItem);
        const broadcastId = createRef(() => this.broadcast?.id);
        const items = createRef(() => this.broadcast?.items ?? []);
        const state = createRef(() => this.engine.state);

        this.on('broadcast.change', () => {
            index.invalidate();
            item.invalidate();
            broadcastId.invalidate();
            items.invalidate();
        });

        this.on('item.change', () => {
            index.invalidate();
            item.invalidate();
        });

        this.engine.on('state.change', (newState) => {
            state.invalidate();

            if (newState === 'destroyed' || newState === 'stopped') {
                this._broadcast = undefined;
                index.invalidate();
                item.invalidate();
                broadcastId.invalidate();
                items.invalidate();
            }
        });

        return {
            index: index.value,
            item: item.value,
            broadcastId: broadcastId.value,
            items: items.value,
            state: state.value
        } as const;
    }
}
