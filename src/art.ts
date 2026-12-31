import templeImg from "./assets/temple.webp";
import highlandsImg from "./assets/scenes/highlands.webp";
import exileImg from "./assets/scenes/exile.webp";
import secondTempleImg from "./assets/scenes/second-temple.webp";
import romanSiegeImg from "./assets/scenes/roman-siege.webp";
import academiesImg from "./assets/scenes/academies.webp";
import andalusImg from "./assets/scenes/andalus.webp";
import medievalExileImg from "./assets/scenes/medieval-exile.webp";
import safedImg from "./assets/scenes/safed.webp";
import aliyahImg from "./assets/scenes/aliyah.webp";
import diplomacyImg from "./assets/scenes/diplomacy.webp";
import memorialShoahImg from "./assets/scenes/memorial-shoah.webp";
import statehoodImg from "./assets/scenes/statehood.webp";
import defenseImg from "./assets/scenes/defense.webp";
import memorialOct7Img from "./assets/scenes/memorial-oct7.webp";
import { artKey } from "./catalog";
import type { HistoricalEvent } from "./schema";

const artGallery: Record<string, { src: string; alt: string }> = {
  temple: {
    src: templeImg,
    alt: "Artistic reconstruction of the First Temple in Jerusalem",
  },
  highlands: {
    src: highlandsImg,
    alt: "Iron Age Judean terraced hillsides with olive groves and carved stone stele",
  },
  exile: {
    src: exileImg,
    alt: "Ancient Near Eastern fortified city walls at twilight as travelers depart",
  },
  "second-temple": {
    src: secondTempleImg,
    alt: "Sunlit Second Temple limestone colonnade and golden menorah courtyard",
  },
  "roman-siege": {
    src: romanSiegeImg,
    alt: "Dusk view of a Judean desert stone fortress and Roman siege ramp",
  },
  academies: {
    src: academiesImg,
    alt: "Oil-lamp-lit ancient stone study hall with open parchment scrolls",
  },
  andalus: {
    src: andalusImg,
    alt: "Moorish limestone courtyard with astrolabe, bound manuscripts, and pomegranate tree",
  },
  "medieval-exile": {
    src: medievalExileImg,
    alt: "Twilight European cobblestone lane lit by wrought-iron lanterns",
  },
  safed: {
    src: safedImg,
    alt: "Sixteenth-century Galilee stone alleyway and wooden printing press in Safed",
  },
  aliyah: {
    src: aliyahImg,
    alt: "Early twentieth-century steamship arriving off Jaffa harbor at sunrise",
  },
  diplomacy: {
    src: diplomacyImg,
    alt: "Wood-paneled diplomatic conference table with treaties, brass compass, and maps",
  },
  "memorial-shoah": {
    src: memorialShoahImg,
    alt: "Memorial candle flame on weathered dark granite beside receding tracks in quiet mist",
  },
  statehood: {
    src: statehoodImg,
    alt: "1948 Tel Aviv civic hall at dusk with proclamation scroll and olive branch",
  },
  defense: {
    src: defenseImg,
    alt: "Dramatic twilight panorama of Jerusalem limestone ramparts overlooking the Judean hills",
  },
  "memorial-oct7": {
    src: memorialOct7Img,
    alt: "Glowing memorial candle on dark Jerusalem stone overlooking quiet twilight hills",
  },
};

export function artInfo(e: HistoricalEvent) {
  return artGallery[artKey(e)] ?? artGallery.temple;
}
