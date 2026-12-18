/** Identifier of this build (git commit + run number), injected by Vite. "dev" when built locally. */
declare const __BUILD_ID__: string;
/** "play" for the Google Play build (no self-update, no SMS), "sideload" for the APK from GitHub. Set with the STORE environment variable at build time. */
declare const __STORE__: 'play' | 'sideload';
