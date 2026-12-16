import type { GTATunesPlayer } from '../types/gtatunes-player-sdk';
import AbstractSDKModule from './AbstractSDKModule';
import randomizeArray from '../utils/randomizeArray';

export default class SanAndreasModule extends AbstractSDKModule {
    generateBroadcast(options: {
        station: string;
        /** @default 9 */
        songsPerAdvert?: number;
        /** @default 3 */
        songsPerSegment?: number;
        cache: GTATunesPlayer.SanAndreas.BroadcastGeneratorCache;
    }): GTATunesPlayer.SanAndreas.Broadcast;

    generateBroadcast(options: {
        station: string;
        /** @default 9 */
        songsPerAdvert?: number;
        /** @default 3 */
        songsPerSegment?: number;
        cache?: undefined;
    }): Promise<GTATunesPlayer.SanAndreas.Broadcast>;

    public generateBroadcast(options: {
        station: string;
        /** @default 9 */
        songsPerAdvert?: number;
        /** @default 3 */
        songsPerSegment?: number;
        cache?: GTATunesPlayer.SanAndreas.BroadcastGeneratorCache;
    }): GTATunesPlayer.SanAndreas.Broadcast | Promise<GTATunesPlayer.SanAndreas.Broadcast> {
        if (options.cache === undefined) {
            return this.generateBroadcastCache(options.station)
                .then(cache => this.generateBroadcast({
                    ...options,
                    cache
                }));
        }

        const broadcast: GTATunesPlayer.SanAndreas.Broadcast = {
            station_key: options.station,
            items: []
        };

        const SONGS_PER_ADVERT = Math.max(1, options.songsPerAdvert ?? 9);
        const SONGS_PER_SEGMENT = Math.max(1, options.songsPerSegment ?? 3);

        const { game_segments: adverts, songs, station_segments: segments } = options.cache;

        const jingleIndex = segments.findIndex(s => s.type === 'station_jingle');
        const jingle = segments.splice(jingleIndex, 1)[0];

        if (jingle) {
            broadcast.items.push(jingle);
        }

        let songCount = 0;

        while (songs.length > 0) {
            if (songCount > 0) {
                if (songCount % SONGS_PER_ADVERT === 0 && adverts.length > 0) {
                    const advert = adverts.shift();

                    if (advert) {
                        broadcast.items.push(advert);
                    }
                }

                if (songCount % SONGS_PER_SEGMENT === 0 && segments.length > 0) {
                    const segment = segments.shift();

                    if (segment) {
                        broadcast.items.push(segment);
                    }
                }
            }

            const song = songs.shift();

            if (!song) {
                break;
            }

            broadcast.items.push(song);
            songCount++;
        }

        return broadcast;
    }

    public generateBroadcastCache(station: string): Promise<GTATunesPlayer.SanAndreas.BroadcastGeneratorCache> {
        return Promise.all([
            this.sdk.rest.m.sa.getGameSegments().then(i => randomizeArray(i)),
            this.sdk.rest.m.sa.getStationSegments(station).then(i => randomizeArray(i)),
            this.sdk.rest.m.sa.getSongs(station).then(i => randomizeArray(i))
        ]).then(
            ([game_segments, station_segments, songs]) => ({
                game_segments,
                station_segments,
                songs
            })
        );
    }
}
