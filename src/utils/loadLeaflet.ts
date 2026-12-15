declare global {
  interface Window {
    L?: any;
  }
}

const LEAFLET_CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const RESOURCE_TIMEOUT_MS = 15000;

let stylesheetPromise: Promise<void> | null = null;
let scriptPromise: Promise<any> | null = null;

function loadStylesheet() {
  if (stylesheetPromise) return stylesheetPromise;

  stylesheetPromise = new Promise<void>((resolve, reject) => {
    const link = document.createElement('link');
    const timeout = window.setTimeout(() => {
      link.remove();
      reject(new Error('Leaflet stylesheet load timed out'));
    }, RESOURCE_TIMEOUT_MS);

    link.rel = 'stylesheet';
    link.href = LEAFLET_CSS_URL;
    link.crossOrigin = 'anonymous';
    link.onload = () => {
      window.clearTimeout(timeout);
      resolve();
    };
    link.onerror = () => {
      window.clearTimeout(timeout);
      link.remove();
      reject(new Error('Leaflet stylesheet could not be loaded'));
    };
    document.head.appendChild(link);
  }).catch((error: unknown) => {
    stylesheetPromise = null;
    throw error;
  });

  return stylesheetPromise;
}

function loadScript() {
  if (window.L) return Promise.resolve(window.L);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<any>((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => {
      script.remove();
      reject(new Error('Leaflet script load timed out'));
    }, RESOURCE_TIMEOUT_MS);

    script.src = LEAFLET_JS_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      window.clearTimeout(timeout);
      if (window.L) {
        resolve(window.L);
      } else {
        script.remove();
        reject(new Error('Leaflet loaded without exposing its API'));
      }
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('Leaflet script could not be loaded'));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

export async function loadLeaflet() {
  const resources = await Promise.all([loadStylesheet(), loadScript()]);
  return resources[1];
}
