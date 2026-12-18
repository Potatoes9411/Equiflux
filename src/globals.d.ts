declare const IS_DEV: boolean;
declare const IS_EXTENSION: boolean;
declare const VERSION: string;
declare const Equiflux: typeof import("./index");

declare module "*.css" {
    const css: string;
    export default css;
}
