import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import randomizeArray from '../utils/randomizeArray';
import AbstractSDKModule from './AbstractSDKModule';

export default class IIIModule extends AbstractSDKModule {
    generateBroadcast(options: {
        station: string;
        cache: GTATunesPlayer.III.BroadcastGeneratorCache;
    }): GTATunesPlayer.III.Broadcast;

    generateBroadcast(options: { station: string; cache?: undefined }): Promise<GTATunesPlayer.III.Broadcast>;

    public generateBroadcast(options: {
        station: string;
        cache?: GTATunesPlayer.III.BroadcastGeneratorCache;
    }): GTATunesPlayer.III.Broadcast | Promise<GTATunesPlayer.III.Broadcast> {
        const broadcast: GTATunesPlayer.III.Broadcast = {
            station_key: options.station,
            items: []
        };

        if (options.cache === undefined) {
            return Promise.all([this.sdk.rest.m.iii.getSongs(broadcast.station_key).then(i => randomizeArray(i))]).then(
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
