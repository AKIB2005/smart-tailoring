import type { ShopSettings } from '../domain/model';
type Language = ShopSettings['language'];
export const navigationText: Record<Language, Record<string,string>> = {
 en:{overview:'Overview',orders:'Order book',customers:'Customers',new:'New order',settings:'Settings',language:'Language (navigation)'},
 mr:{overview:'आढावा',orders:'ऑर्डर वही',customers:'ग्राहक',new:'नवीन ऑर्डर',settings:'सेटिंग्ज',language:'भाषा (नेव्हिगेशन)'},
 hi:{overview:'अवलोकन',orders:'ऑर्डर बही',customers:'ग्राहक',new:'नया ऑर्डर',settings:'सेटिंग्स',language:'भाषा (नेविगेशन)'},
};
