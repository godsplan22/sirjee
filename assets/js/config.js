/*
  Sirjee download site: content settings.

  LOCAL PREVIEW ONLY. Keep `draft: true` and leave the licence fields empty
  until the licence has been checked on the regulator's public register.
  Empty fields show as "Pending verification" on the page.
*/
window.SIRJEE_CONFIG = {
  draft: true,

  app: {
    name: "Sirjee",
    version: "1.0",
    build: "1",
    sizeLabel: "7.8 MB",
    minAndroid: "Android 7.0",
    builtFor: "Android 16 (API 36)",
    packageName: "user.SirJee.app",
    file: "downloads/sirjee-v1.0.apk",
    fileName: "sirjee-v1.0.apk",
    sha256: "0f97928ca5a9bf45647aeb5bc159daf336e69a153da1f15f993fd04a4e97a340",
    signingSha256: "9B:7D:D5:F6:53:07:DE:DC:F7:EC:22:95:87:6D:47:E3:05:1D:7A:12:51:E7:5C:D2:85:89:C2:A0:03:37:1E:05"
  },

  // Must match the licence holder exactly. Confirm before going live.
  operator: {
    name: "BIG BOSS RAFEAL TRADING – FZCO",
    address: "IBP-S11-84141, DSO-IFZA, IFZA Properties, Dubai Silicon Oasis, P.O. Box 36666, Dubai, UAE"
  },

  // Fill in ONLY after checking the licence on the regulator's register.
  licence: {
    regulator: "",
    number: "",
    registerUrl: ""
  },

  // Countries covered by the licence, e.g. "United Arab Emirates".
  countries: "",

  support: {
    email: "",
    phone: "",
    helpline: ""
  },

  legal: {
    termsUrl: "",
    privacyUrl: ""
  }
};
