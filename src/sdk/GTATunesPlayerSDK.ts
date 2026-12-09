import type GTATunesRestSDK from '@gtatunes/rest-dk/sdk/GTATunesRestSDK';
import SanAndreasModule from '../modules/SanAndreasModule';
import IIIModule from '../modules/IIIModule';
import VIModule from '../modules/VIModule';
import ViceCityModule from '../modules/ViceCityModule';

type ModuleMap = {
    sa: SanAndreasModule;
    iii: IIIModule;
    vi: VIModule;
    vc: ViceCityModule;
};

export default class GTATunesPlayerSDK {
    public readonly m: Readonly<ModuleMap>;

    constructor(public readonly rest: GTATunesRestSDK) {
        this.m = {
            sa: new SanAndreasModule(this),
            iii: new IIIModule(this),
            vc: new ViceCityModule(this),
            vi: new VIModule(this)
        };
    }
}
