import { namesInHindi } from "@/lib/hindi";

const places: ReadonlyMap<string, string> = new Map([
  ["andamanandnicobarislands", "अंडमान और निकोबार द्वीपसमूह"],
  ["andhrapradesh", "आंध्र प्रदेश"],
  ["arunachalpradesh", "अरुणाचल प्रदेश"],
  ["assam", "असम"],
  ["bihar", "बिहार"],
  ["chandigarh", "चंडीगढ़"],
  ["chhattisgarh", "छत्तीसगढ़"],
  ["dadraandnagarhavelianddamananddiu", "दादरा और नगर हवेली तथा दमन और दीव"],
  ["delhi", "दिल्ली"],
  ["newdelhi", "नई दिल्ली"],
  ["goa", "गोवा"],
  ["gujarat", "गुजरात"],
  ["haryana", "हरियाणा"],
  ["himachalpradesh", "हिमाचल प्रदेश"],
  ["india", "भारत"],
  ["jammuandkashmir", "जम्मू और कश्मीर"],
  ["jharkhand", "झारखंड"],
  ["karnataka", "कर्नाटक"],
  ["kerala", "केरल"],
  ["ladakh", "लद्दाख"],
  ["lakshadweep", "लक्षद्वीप"],
  ["madhyapradesh", "मध्य प्रदेश"],
  ["maharashtra", "महाराष्ट्र"],
  ["manipur", "मणिपुर"],
  ["meghalaya", "मेघालय"],
  ["mizoram", "मिज़ोरम"],
  ["nagaland", "नागालैंड"],
  ["odisha", "ओडिशा"],
  ["puducherry", "पुदुचेरी"],
  ["punjab", "पंजाब"],
  ["rajasthan", "राजस्थान"],
  ["sikkim", "सिक्किम"],
  ["tamilnadu", "तमिलनाडु"],
  ["telangana", "तेलंगाना"],
  ["tripura", "त्रिपुरा"],
  ["uttarpradesh", "उत्तर प्रदेश"],
  ["uttarpardesh", "उत्तर प्रदेश"],
  ["uttarakhand", "उत्तराखंड"],
  ["westbengal", "पश्चिम बंगाल"],
  ["states", "राज्य"],
  ["unionterritories", "केंद्र शासित प्रदेश"],
  ["nationalteam", "राष्ट्रीय टीम"],
  ["managementteam", "प्रबंधन टीम"],
  ["internationalteam", "अंतरराष्ट्रीय टीम"],
]);

const placeTypes: ReadonlyMap<string, string> = new Map([
  ["national", "राष्ट्रीय"], ["international", "अंतरराष्ट्रीय"], ["management", "प्रबंधन"],
  ["country", "देश"], ["region", "क्षेत्र"], ["state", "राज्य"], ["unionterritory", "केंद्र शासित प्रदेश"],
  ["district", "जिला"], ["city", "शहर"], ["town", "कस्बा"], ["sector", "सेक्टर"],
  ["village", "गाँव"], ["colony", "कॉलोनी"], ["society", "सोसायटी"], ["zone", "क्षेत्र"],
]);

function key(label: string) {
  return label.toLowerCase().replace(/&/g, " and ").replace(/[^a-z]/g, "");
}

export function teamPlaceName(name: string, hindi: boolean) {
  return hindi ? places.get(key(name)) ?? namesInHindi(name) : name;
}

export function teamPlaceType(type: string, hindi: boolean) {
  return hindi ? placeTypes.get(key(type)) ?? namesInHindi(type) : type;
}
