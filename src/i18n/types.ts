export type Locale = "en" | "bn";

export interface Dictionary {
  brand: {
    name: string;
    domain: string;
    tagline: string;
  };
  nav: {
    home: string;
    myThoughts: string;
    discover: string;
    collections: string;
    saved: string;
    aiStudio: string;
    settings: string;
    login: string;
    register: string;
  };
  capture: {
    prompt: string;
    placeholder: string;
    savePrivate: string;
    submitPublic: string;
    privacyHint: string;
  };
  common: {
    searchPlaceholder: string;
    languageLabel: string;
    loading: string;
    emptyTitle: string;
    errorTitle: string;
  };
}
