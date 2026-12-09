import type GTATunesRestSDK from '@gtatunes/rest-dk/sdk/GTATunesRestSDK';
import GTATunesPlayerSDK from './sdk/GTATunesPlayerSDK';

export default function createGTATunesPlayer(rest: GTATunesRestSDK) {
    return new GTATunesPlayerSDK(rest);
}
