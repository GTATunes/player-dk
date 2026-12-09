import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import randomizeArray from '../utils/randomizeArray';
import AbstractSDKModule from './AbstractSDKModule';

export default class VIModule extends AbstractSDKModule {
    generateBroadcast(options: {
        station: string;
        cache: GTATunesPlayer.VI.BroadcastGeneratorCache;
    }): GTATunesPlayer.VI.Broadcast;

    generateBroadcast(options: { station: string; cache?: undefined }): Promise<GTATunesPlayer.VI.Broadcast>;

    public generateBroadcast(options: {
        station: string;
        cache?: GTATunesPlayer.VI.BroadcastGeneratorCache;
    }): GTATunesPlayer.VI.Broadcast | Promise<GTATunesPlayer.VI.Broadcast> {
        const broadcast: GTATunesPlayer.VI.Broadcast = {
            station_key: options.station,
            items: []
        };

        if (options.cache === undefined) {
            return Promise.all([this.sdk.rest.m.vi.getSongs(broadcast.station_key).then(i => randomizeArray(i))]).then(
                ([songs]) =>
                    this.generateBroadcast({
                        station: broadcast.station_key,
                        cache: {
                            songs
                        }
                    })
            );
        }

        broadcast.items = options.cache.songs;
        return broadcast;
    }
}
