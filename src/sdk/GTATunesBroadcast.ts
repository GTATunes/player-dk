import type GTATunesRestSDK from '@gtatunes/rest-dk/sdk/GTATunesRestSDK';
import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import type GTATunesPlaybackEngine from './GTATunesPlaybackEngine';
import EventEmitter from 'eventemitter3';
import type { GTATunes } from '@gtatunes/rest-dk/types/gtatunes';

export default class GTATunesBroadcast<Item extends GTATunesPlayer.GameBroadcastItem> extends EventEmitter<{
    'item.change': [item: Item, index: number];
}> {
    private _items: Item[] = [];
    private _currentIndex: number = -1;

    constructor(
        public readonly id: string,
        public readonly engine: GTATunesPlaybackEngine,
        protected readonly rest: GTATunesRestSDK,
        items: Item[] = []
    ) {
        super();
        this._items = items;
    }

    public async playIndex(index: number): Promise<void> {
        const item = this._items[index];

        if (!item || this._currentIndex === index) {
            return;
        }

        let query: any | undefined = undefined;

        if ("$type" in item && typeof item.$type === 'string' && item.$type === 'gtatunes.sa.song') {
            const song = item as unknown as GTATunes.SanAndreas.Stations.Song;

            query = {
                intro: Math.floor(Math.random() * song.intro_count),
                outro: Math.floor(Math.random() * song.outro_count)
            }
        }

        await this.engine.playURL(
            this.rest.urls.create(item.audio_path, {
                uriParams: [],
                query
            })
        );
        this._currentIndex = index;
        this.emit('item.change', item, index);
    }

    public next(): Promise<void> {
        return this.playIndex(this._currentIndex + 1);
    }

    public previous(): Promise<void> {
        return this.playIndex(this._currentIndex - 1);
    }

    public addItems(...items: Item[]): number {
        return this._items.push(...items);
    }

    public get previousItem(): Item | undefined {
        return this._items[this._currentIndex - 1];
    }

    public get nextItem(): Item | undefined {
        return this._items[this._currentIndex + 1];
    }

    public get currentItem(): Readonly<Item | undefined> {
        if (this._currentIndex === -1) {
            return undefined;
        }

        return this._items[this._currentIndex];
    }

    public get currentIndex(): Readonly<number> {
        return this._currentIndex;
    }

    public get items(): Readonly<Item[]> {
        return this._items;
    }
}
