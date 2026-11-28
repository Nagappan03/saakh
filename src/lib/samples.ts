import type { Profile } from "./types";

export interface Sample { id: string; title: string; titleHi: string; blurb: string; blurbHi: string; profile: Profile }

/** Fictional Indore businesses with synthetic six-month statements (scripts/make-samples.ts). */
export const SAMPLES: Sample[] = [
  { id: "sharma-kirana", title: "Sharma Kirana Store", titleHi: "शर्मा किराना स्टोर", blurb: "Grocery shop, 6 years, mostly UPI", blurbHi: "किराना दुकान, 6 साल, ज़्यादातर UPI",
    profile: { businessName: "Sharma Kirana Store", ownerName: "Ramesh Sharma", city: "Indore", type: "kirana", yearsInBusiness: 6, udyam: true, gst: false } },
  { id: "sarafa-poha-corner", title: "Annapurna Poha Corner", titleHi: "अन्नपूर्णा पोहा कॉर्नर", blurb: "Street food stall, 3 years, cash-heavy", blurbHi: "स्ट्रीट फ़ूड स्टॉल, 3 साल, ज़्यादा नकद",
    profile: { businessName: "Annapurna Poha Corner", ownerName: "Sunita Malviya", city: "Indore", type: "food_stall", yearsInBusiness: 3, udyam: false, gst: false, womanOrScSt: true } },
  { id: "malwa-namkeen-works", title: "Malwa Namkeen Works", titleHi: "मालवा नमकीन वर्क्स", blurb: "Small namkeen maker, 9 years, running loan", blurbHi: "नमकीन निर्माता, 9 साल, चालू लोन",
    profile: { businessName: "Malwa Namkeen Works", ownerName: "Vijay Patidar", city: "Indore", type: "manufacturer", yearsInBusiness: 9, udyam: true, gst: true } },
];
