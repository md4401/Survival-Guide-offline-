/** True in the Google Play build (STORE=play): updates come only from Play and the SMS feature is left out. */
export const PLAY = typeof __STORE__ !== 'undefined' && __STORE__ === 'play';
