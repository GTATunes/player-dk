import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import randomizeArray from '../utils/randomizeArray';
import AbstractSDKModule from './AbstractSDKModule';

export default class ViceCityModule extends AbstractSDKModule {
    generateBroadcast(options: {
        station: string;
        cache: GTATunesPlayer.ViceCity.BroadcastGeneratorCache;
    }): GTATunesPlayer.ViceCity.Broadcast;

    generateBroadcast(options: { station: string; cache?: undefined }): Promise<GTATunesPlayer.ViceCity.Broadcast>;

    public generateBroadcast(options: {
        station: string;
        cache?: GTATunesPlayer.ViceCity.BroadcastGeneratorCache;
    }): GTATunesPlayer.ViceCity.Broadcast | Promise<GTATunesPlayer.ViceCity.Broadcast> {
        const broadcast: GTATunesPlayer.ViceCity.Broadcast = {
            station_key: options.station,
            items: []
        };

        if (options.cache === undefined) {
            return Promise.all([this.sdk.rest.m.vc.getSongs(broadcast.station_key).then(i => randomizeArray(i))]).then(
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
