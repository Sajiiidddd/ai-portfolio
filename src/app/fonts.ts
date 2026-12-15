import { DotGothic16, Figtree, Funnel_Display, Geist_Mono, JetBrains_Mono, Jersey_10, Space_Grotesk } from "next/font/google";

export const pixel = DotGothic16({ weight: "400", subsets: ["latin"], variable: "--font-pixel", display: "swap" });
export const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
export const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const siteCode = Geist_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap" });

export const shipHead = Jersey_10({ weight: "400", subsets: ["latin"], variable: "--font-head", display: "swap" });
export const shipBody = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
export const filmHead = Funnel_Display({ subsets: ["latin"], variable: "--font-film", display: "swap" });
