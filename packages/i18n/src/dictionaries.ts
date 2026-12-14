export type SupportedLocale = 'en' | 'gu' | 'hi' | 'mr';

export interface TranslationDictionary {
  brandName: string;
  brandTagline: string;
  navDashboard: string;
  navInventory: string;
  navOrders: string;
  navBills: string;
  navSettings: string;
  navCatalog: string;
  navMyOrders: string;
  navMyBills: string;
  signInTitle: string;
  signInButton: string;
  continueWithGoogle: string;
  storeRegistrationTitle: string;
  completeRegistration: string;
  placeOrder: string;
  generateBill: string;
  openDirections: string;
  restockTenKg: string;
  saveBackupAndClean: string;
  statusOnline: string;
  statusOffline: string;
  statusStoreWindow: string;
  signOutTitle: string;
  signOutMessage: string;
  signOutConfirm: string;
  cancel: string;
  backupConfirmTitle: string;
  backupConfirmMessage: string;
  backupConfirmAction: string;
  lowStockBanner: string;
  addNewSnack: string;
  themeSectionTitle: string;
  languageSectionTitle: string;
}

export const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    brandName: 'Jaydev Namkeens',
    brandTagline: 'Wholesale Snacks, Orders & Billing',
    navDashboard: 'Home',
    navInventory: 'Snack Stock',
    navOrders: 'Store Orders',
    navBills: 'Wholesale Bills',
    navSettings: 'Settings',
    navCatalog: 'Order Snacks',
    navMyOrders: 'My Orders',
    navMyBills: 'My Bills',
    signInTitle: 'Sign In to Jaydev Namkeens',
    signInButton: 'Sign In',
    continueWithGoogle: 'Continue with Google',
    storeRegistrationTitle: 'Complete Your Store Profile',
    completeRegistration: 'Save Store Details',
    placeOrder: 'Place Order',
    generateBill: 'Generate Bill',
    openDirections: 'Open Directions in Maps',
    restockTenKg: 'Restock +10 kg',
    saveBackupAndClean: 'Save Backup & Clear Old Records',
    statusOnline: 'All data up to date',
    statusOffline: 'No internet — your orders will save automatically when connected',
    statusStoreWindow: 'Last 30 days saved on device',
    signOutTitle: 'Sign out of Jaydev Namkeens?',
    signOutMessage: 'Any saved orders on this device will stay safe. You can sign back in anytime.',
    signOutConfirm: 'Sign Out',
    cancel: 'Cancel',
    backupConfirmTitle: 'Save 3-Month Backup & Clear Old Records?',
    backupConfirmMessage: 'We will safely upload a full backup copy first. Older records on this device will only be cleared after the backup is verified.',
    backupConfirmAction: 'Save Backup & Clear',
    lowStockBanner: 'Some snack varieties are running low',
    addNewSnack: 'Add New Snack',
    themeSectionTitle: 'Appearance & Color Theme',
    languageSectionTitle: 'App Language',
  },
  gu: {
    brandName: 'જયદેવ નમકીન્સ',
    brandTagline: 'હોલસેલ નાસ્તા સ્ટોક, ઓર્ડર અને બિલિંગ',
    navDashboard: 'હોમ',
    navInventory: 'નાસ્તા સ્ટોક',
    navOrders: 'સ્ટોર ઓર્ડર',
    navBills: 'હોલસેલ બિલ',
    navSettings: 'સેટિંગ્સ',
    navCatalog: 'નાસ્તો ઓર્ડર કરો',
    navMyOrders: 'મારા ઓર્ડર',
    navMyBills: 'મારા બિલ',
    signInTitle: 'જયદેવ નમકીન્સમાં સાઇન ઇન કરો',
    signInButton: 'સાઇન ઇન',
    continueWithGoogle: 'Google સાથે આગળ વધો',
    storeRegistrationTitle: 'તમારા સ્ટોરની વિગતો પૂર્ણ કરો',
    completeRegistration: 'સ્ટોર વિગતો સાચવો',
    placeOrder: 'ઓર્ડર મૂકો',
    generateBill: 'બિલ બનાવો',
    openDirections: 'મેપમાં રસ્તો ખોલો',
    restockTenKg: '+10 કિગ્રા ઉમેરો',
    saveBackupAndClean: 'બેકઅપ સાચવો અને જૂનો ડેટા સાફ કરો',
    statusOnline: 'બધી માહિતી અપડેટ છે',
    statusOffline: 'ઇન્ટરનેટ નથી — કનેક્ટ થતાં જ ઓર્ડર આપોઆપ મોકલાઈ જશે',
    statusStoreWindow: 'છેલ્લા 30 દિવસની વિગતો ફોનમાં સચવાયેલી છે',
    signOutTitle: 'જયદેવ નમકીન્સમાંથી સાઇન આઉટ કરવું છે?',
    signOutMessage: 'તમારી સાચવેલી વિગતો સુરક્ષિત રહેશે. તમે ગમે ત્યારે ફરી સાઇન ઇન કરી શકો છો.',
    signOutConfirm: 'સાઇન આઉટ',
    cancel: 'રદ કરો',
    backupConfirmTitle: '3 મહિનાનો બેકઅપ સાચવીને જૂનો ડેટા સાફ કરવો છે?',
    backupConfirmMessage: 'પહેલાં સંપૂર્ણ બેકઅપ સુરક્ષિત રીતે અપલોડ થશે, પછી જ 3 મહિનાથી જૂની વિગતો આ ઉપકરણમાંથી દૂર થશે.',
    backupConfirmAction: 'બેકઅપ સાચવો અને સાફ કરો',
    lowStockBanner: 'કેટલાક નાસ્તાનો સ્ટોક ઓછો થઈ ગયો છે',
    addNewSnack: 'નવો નાસ્તો ઉમેરો',
    themeSectionTitle: 'થીમ અને રંગ પસંદગી',
    languageSectionTitle: 'એપની ભાષા',
  },
  hi: {
    brandName: 'जयदेव नमकीन्स',
    brandTagline: 'होलसेल नमकीन स्टॉक, ऑर्डर और बिलिंग',
    navDashboard: 'होम',
    navInventory: 'नमकीन स्टॉक',
    navOrders: 'स्टोर ऑर्डर',
    navBills: 'होलसेल बिल',
    navSettings: 'सेटिंग्स',
    navCatalog: 'नमकीन ऑर्डर करें',
    navMyOrders: 'मेरे ऑर्डर',
    navMyBills: 'मेरे बिल',
    signInTitle: 'जयदेव नमकीन्स में साइन इन करें',
    signInButton: 'साइन इन',
    continueWithGoogle: 'Google से जारी रखें',
    storeRegistrationTitle: 'अपने स्टोर की जानकारी पूरी करें',
    completeRegistration: 'स्टोर विवरण सहेजें',
    placeOrder: 'ऑर्डर दें',
    generateBill: 'बिल बनाएं',
    openDirections: 'मैप में रास्ता खोलें',
    restockTenKg: '+10 किग्रा जोड़ें',
    saveBackupAndClean: 'बैकअप सहेजें और पुराना डेटा हटाएं',
    statusOnline: 'सभी जानकारी अपडेट है',
    statusOffline: 'इंटरनेट नहीं है — जुड़ते ही ऑर्डर अपने आप सहेजे जाएंगे',
    statusStoreWindow: 'पिछले 30 दिनों का रिकॉर्ड डिवाइस पर सुरक्षित है',
    signOutTitle: 'जयदेव नमकीन्स से साइन आउट करें?',
    signOutMessage: 'आपका सहेजा गया डेटा सुरक्षित रहेगा। आप कभी भी फिर से साइन इन कर सकते हैं।',
    signOutConfirm: 'साइन आउट',
    cancel: 'रद्द करें',
    backupConfirmTitle: '3 महीने का बैकअप सहेजें और पुराना रिकॉर्ड हटाएं?',
    backupConfirmMessage: 'पहले पूरा बैकअप सुरक्षित रूप से अपलोड किया जाएगा। पुष्टि होने के बाद ही 3 महीने से पुराना डेटा हटाया जाएगा।',
    backupConfirmAction: 'बैकअप सहेजें और हटाएं',
    lowStockBanner: 'कुछ नमकीन का स्टॉक कम हो रहा है',
    addNewSnack: 'नया नमकीन जोड़ें',
    themeSectionTitle: 'थीम और रंग चुनें',
    languageSectionTitle: 'ऐप की भाषा',
  },
  mr: {
    brandName: 'जयदेव नमकीन्स',
    brandTagline: 'घाऊक फरसाण स्टॉक, ऑर्डर आणि बिलिंग',
    navDashboard: 'होम',
    navInventory: 'फरसाण स्टॉक',
    navOrders: 'स्टोअर ऑर्डर',
    navBills: 'घाऊक बिले',
    navSettings: 'सेटिंग्ज',
    navCatalog: 'फरसाण ऑर्डर करा',
    navMyOrders: 'माझ्या ऑर्डर',
    navMyBills: 'माझी बिले',
    signInTitle: 'जयदेव नमकीन्स मध्ये साइन इन करा',
    signInButton: 'साइन इन',
    continueWithGoogle: 'Google सह पुढे जा',
    storeRegistrationTitle: 'तुमच्या दुकानाची माहिती पूर्ण करा',
    completeRegistration: 'दुकानाची माहिती जतन करा',
    placeOrder: 'ऑर्डर द्या',
    generateBill: 'बिल तयार करा',
    openDirections: 'मॅपमध्ये मार्ग उघडा',
    restockTenKg: '+10 किग्रॅ भरा',
    saveBackupAndClean: 'बॅकअप जतन करा आणि जुना डेटा काढा',
    statusOnline: 'सर्व माहिती अद्ययावत आहे',
    statusOffline: 'इंटरनेट नाही — कनेक्ट झाल्यावर ऑर्डर आपोआप जतन होतील',
    statusStoreWindow: 'मागील 30 दिवसांची माहिती डिव्हाइसवर जतन आहे',
    signOutTitle: 'जयदेव नमकीन्स मधून साइन आउट करायचे का?',
    signOutMessage: 'तुमची जतन केलेली माहिती सुरक्षित राहील. तुम्ही कधीही पुन्हा साइन इन करू शकता.',
    signOutConfirm: 'साइन आउट',
    cancel: 'रद्द करा',
    backupConfirmTitle: '3 महिन्यांचा बॅकअप जतन करून जुनी माहिती काढायची का?',
    backupConfirmMessage: 'प्रथम संपूर्ण बॅकअप सुरक्षितपणे अपलोड केला जाईल. खात्री झाल्यानंतरच 3 महिन्यांपूर्वीची माहिती काढली जाईल.',
    backupConfirmAction: 'बॅकअप जतन करा आणि काढा',
    lowStockBanner: 'काही फरसाणाचा स्टॉक कमी होत आहे',
    addNewSnack: 'नवीन फरसाण जोडा',
    themeSectionTitle: 'थीम आणि रंग निवडा',
    languageSectionTitle: 'अॅपची भाषा',
  },
};
