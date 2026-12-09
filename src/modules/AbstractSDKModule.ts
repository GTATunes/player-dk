import type GTATunesPlayerSDK from '../sdk/GTATunesPlayerSDK';

export default abstract class AbstractSDKModule {
    constructor(protected sdk: GTATunesPlayerSDK) {}
}
