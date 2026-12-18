import type { GTATunes } from '@gtatunes/rest-dk/types/gtatunes';

export namespace GTATunesPlayer {
    type PCMFrameGenerator = (frames: number) => Float32Array;
    type GameBroadcastItem = SanAndreas.BroadcastItem | III.BroadcastItem | VI.BroadcastItem | ViceCity.BroadcastItem;

    namespace Generic {
        type Broadcast<Item extends BroadcastItem = BroadcastItem> = {
            station_key: string;
            items: Item[];
        };

        /**
         * @deprecated use GTATunesPlayer.GameBroadcastItem
         */
        type BroadcastItem = {
            audio_path: string;
        };
    }

    namespace SanAndreas {
        type BroadcastItem =
            GTATunes.SanAndreas.Segment | GTATunes.SanAndreas.Stations.Segment | GTATunes.SanAndreas.Stations.Song;
        type Broadcast = Generic.Broadcast<BroadcastItem>;
        type BroadcastGeneratorCache = {
            game_segments: GTATunes.SanAndreas.Segment[];
            station_segments: GTATunes.SanAndreas.Stations.Segment[];
            songs: GTATunes.SanAndreas.Stations.Song[];
        };
    }

    namespace III {
        type BroadcastItem = GTATunes.III.Stations.Song;
        type Broadcast = Generic.Broadcast<BroadcastItem>;
        type BroadcastGeneratorCache = {
            songs: GTATunes.III.Stations.Song[];
        };
    }

    namespace ViceCity {
        type BroadcastItem = GTATunes.ViceCity.Stations.Song;
        type Broadcast = Generic.Broadcast<BroadcastItem>;
        type BroadcastGeneratorCache = {
            songs: GTATunes.ViceCity.Stations.Song[];
        };
    }

    namespace VI {
        type BroadcastItem = GTATunes.VI.Stations.Song;
        type Broadcast = Generic.Broadcast<BroadcastItem>;
        type BroadcastGeneratorCache = {
            songs: GTATunes.VI.Stations.Song[];
        };
    }
}
