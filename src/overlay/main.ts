// Entry point of the embedded overlay bundle (dist/overlay.js).
import { startEmbedded } from './shell';

// `currentScript` is only available while the script is being evaluated.
startEmbedded(document.currentScript instanceof HTMLScriptElement ? document.currentScript : null);
