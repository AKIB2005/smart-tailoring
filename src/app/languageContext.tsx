import { createContext, useContext } from 'react';
import type { ShopSettings } from '../domain/model';
import { workflowTranslations } from './workflowTranslations';
import { customerDashboardTranslations } from './customerDashboardTranslations';
import { wizardTranslations } from './wizardTranslations';
import { orderTranslations } from './orderTranslations';
import { safetyTranslations } from './safetyTranslations';
export const LanguageContext = createContext<ShopSettings['language']>('en');
type Entry = [string,string];
const words: Record<string,Entry> = {
 'New order':['नवीन ऑर्डर','नया ऑर्डर'], 'Customer':['ग्राहक','ग्राहक'], 'Garments':['कपडे','कपड़े'], 'Measurements':['मापे','नाप'], 'Delivery & bill':['डिलिव्हरी आणि बिल','डिलीवरी और बिल'],
 'Existing customer':['नोंदणीकृत ग्राहक','मौजूदा ग्राहक'], 'New customer':['नवीन ग्राहक','नया ग्राहक'], 'Customer name':['ग्राहकाचे नाव','ग्राहक का नाम'], 'Phone number':['फोन नंबर','फोन नंबर'],
 'Next':['पुढे','आगे'], 'Back':['मागे','पीछे'], 'Save order':['ऑर्डर जतन करा','ऑर्डर सेव करें'], 'Saving…':['जतन होत आहे…','सेव हो रहा है…'],
 'Quantity':['संख्या','संख्या'], 'Remove':['काढा','हटाएँ'], 'Shirt':['शर्ट','शर्ट'], 'Pant':['पँट','पैंट'],
 'Collar':['कॉलर','कॉलर'], 'Shoulder':['खांदा','कंधा'], 'Chest':['छाती','छाती'], 'Length':['लांबी','लंबाई'], 'Sleeve':['बाही','आस्तीन'], 'Waist':['कंबर','कमर'], 'Thigh':['मांडी','जाँघ'], 'Bottom':['बॉटम','बॉटम'],
 'Order':['ऑर्डर','ऑर्डर'], 'Ordered':['ऑर्डरची तारीख','ऑर्डर की तारीख'], 'Promised delivery':['ठरलेली डिलिव्हरी','तय डिलीवरी'], 'per garment':['प्रति कपडा','प्रति कपड़ा'], 'Stitching total':['एकूण शिलाई','कुल सिलाई'], 'Balance':['बाकी रक्कम','बकाया राशि'], 'Print receipt':['पावती छापा','रसीद प्रिंट करें'], 'Made with care. Just for you.':['काळजीपूर्वक तयार केले.','आपके लिए सावधानी से बनाया।'],
 'Customer name required':['ग्राहकाचे नाव टाका','ग्राहक का नाम दर्ज करें'],
};
export function translate(language:ShopSettings['language'],key:string,values?:Record<string,string|number>){const text=language==='en'?key:(words[key] ?? workflowTranslations[key] ?? customerDashboardTranslations[key] ?? wizardTranslations[key] ?? orderTranslations[key] ?? safetyTranslations[key])?.[language==='mr'?0:1] ?? key;return text.replace(/\{(\w+)\}/g,(match,name)=>values?.[name] === undefined ? match : String(values[name]));}
export function useText(){const language=useContext(LanguageContext);return (key:string,values?:Record<string,string|number>)=>translate(language,key,values);}
export function translateDiagnostic(language:ShopSettings['language'],diagnostic:string){
 const translated=translate(language,diagnostic);
 return language==='en'||translated!==diagnostic ? translated : translate(language,'An unexpected error occurred. Details: {details}',{details:diagnostic});
}
