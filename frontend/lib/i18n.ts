import { ru, type Dict } from "./dict/ru";
import { ky } from "./dict/ky";
import { en } from "./dict/en";
import { zh } from "./dict/zh";

export const LANGS = ["ru", "ky", "en", "zh"] as const;
export type Lang = (typeof LANGS)[number];
export type { Dict };

export const LANG_NAMES: Record<Lang, string> = { ru: "Русский", ky: "Кыргызча", en: "English", zh: "简体中文" };
export const LANG_SHORT: Record<Lang, string> = { ru: "Рус", ky: "Кыр", en: "Eng", zh: "中文" };
/** Коды для <html lang> и hreflang */
export const HTML_LANG: Record<Lang, string> = { ru: "ru", ky: "ky", en: "en", zh: "zh-Hans" };

export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

const dicts: Record<Lang, Dict> = { ru, ky, en, zh };
export const getDict = (lang: string): Dict => dicts[isLang(lang) ? lang : "ru"];
