import { render } from 'preact';
import '@fontsource-variable/inter/index.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './styles/base.css';
import { loadSettings } from './db/settings';
import { App } from './app';
import { initPwa } from './pwa';
import { initLiveUpdate } from './lib/liveNative';

initPwa();

loadSettings().finally(() => { render(<App />, document.getElementById('app')!); initLiveUpdate(); });
