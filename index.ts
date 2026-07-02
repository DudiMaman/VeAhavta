import { registerRootComponent } from 'expo';

import App from './App';

// Text direction is owned by src/i18n/applyLanguage.ts, which syncs
// I18nManager to the persisted language after store hydration (an
// unconditional forceRTL here would fight LTR languages on every launch).

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
