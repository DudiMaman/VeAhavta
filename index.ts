import { I18nManager } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Hebrew is the product default — force RTL before the first render.
// (Direction is re-synced to the selected language in src/i18n/applyLanguage.ts;
// on the very first launch a restart may be needed for full RTL on Android.)
if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
