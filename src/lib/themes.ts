import { ThemeId } from "@/types/kitchen";

export interface ThemeMeta {
  id: ThemeId;
  labelEn: string;
  labelHi: string;
  swatch: string;
  isDark: boolean;
}

export const THEMES: ThemeMeta[] = [
  {
    id: "masala",
    labelEn: "Masala (Default)",
    labelHi: "मसाला (डिफ़ॉल्ट)",
    swatch: "#d9480f",
    isDark: false,
  },
  {
    id: "haldi",
    labelEn: "Haldi",
    labelHi: "हल्दी",
    swatch: "#ca8a04",
    isDark: false,
  },
  {
    id: "pudina",
    labelEn: "Pudina",
    labelHi: "पुदीना",
    swatch: "#059669",
    isDark: false,
  },
  {
    id: "tandoor-dark",
    labelEn: "Tandoor Dark",
    labelHi: "तंदूर डार्क",
    swatch: "#f97316",
    isDark: true,
  },
  {
    id: "dark-green",
    labelEn: "Dark Green",
    labelHi: "डार्क ग्रीन",
    swatch: "#10b981",
    isDark: true,
  },
  {
    id: "light",
    labelEn: "Light",
    labelHi: "लाइट",
    swatch: "#0f766e",
    isDark: false,
  },
  {
    id: "royal-blue",
    labelEn: "Royal Blue",
    labelHi: "रॉयल ब्लू",
    swatch: "#3b82f6",
    isDark: true,
  },
  {
    id: "kesariya",
    labelEn: "Kesariya",
    labelHi: "केसरिया",
    swatch: "#ea580c",
    isDark: false,
  },
  {
    id: "ios-glass",
    labelEn: "iOS Glass",
    labelHi: "आईओएस ग्लास",
    swatch: "#0ea5e9",
    isDark: false,
  },
];
