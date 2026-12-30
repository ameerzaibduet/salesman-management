import { Bricolage_Grotesque, Noto_Nastaliq_Urdu } from "next/font/google";

export const display = Bricolage_Grotesque({ subsets: ["latin"], display: "swap", variable: "--font-display" });
export const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["600", "700"], display: "swap" });
