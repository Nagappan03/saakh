import type { LoanView, Metrics, Profile, SchemeMatch } from "./types";
import { lakh } from "./score";

const MP_CITIES = /indore|bhopal|jabalpur|gwalior|ujjain|dewas|sagar|ratlam|satna|rewa|madhya pradesh|\bmp\b/i;

/** Rule-based matcher over a curated list. Figures checked Nov 2026; borrowers should confirm with the bank. */
export function matchSchemes(p: Profile, m: Metrics, loan: LoanView): SchemeMatch[] {
  const amt = loan.suggested;
  const out: SchemeMatch[] = [];
  const mudraTier = amt <= 50000 ? "Shishu (up to ₹50,000)" : amt <= 500000 ? "Kishore (₹50,000 to ₹5 lakh)" : amt <= 1000000 ? "Tarun (₹5 lakh to ₹10 lakh)" : "Tarun Plus (₹10 to ₹20 lakh, only after repaying a Tarun loan)";
  out.push({
    id: "mudra", name: "PM MUDRA Yojana", nameHi: "प्रधानमंत्री मुद्रा योजना", by: "Government of India",
    fit: amt <= 1000000 ? "strong" : amt <= 2000000 ? "possible" : "no",
    why: {
      en: amt <= 2000000 ? `Collateral-free loan for a non-farm micro business. Suggested amount ${lakh(amt)} falls in ${mudraTier}.` : `Suggested amount ${lakh(amt)} is above MUDRA's ₹20 lakh ceiling.`,
      hi: amt <= 2000000 ? `गैर-कृषि सूक्ष्म व्यवसाय के लिए बिना गारंटी लोन। सुझाई गई राशि ${lakh(amt)} ${mudraTier} में आती है।` : `सुझाई गई राशि ${lakh(amt)} मुद्रा की ₹20 लाख सीमा से ज़्यादा है।`,
    },
    amount: "Up to ₹20 lakh", needs: ["Aadhaar and PAN", "Udyam registration (recommended)", "6 to 12 months bank statement", "Business address proof"],
    source: "https://financialservices.gov.in/index.php/pradhan-mantri-mudra-yojana-pmmy",
  });
  out.push({
    id: "cgtmse", name: "CGTMSE credit guarantee", nameHi: "CGTMSE क्रेडिट गारंटी", by: "Ministry of MSME and SIDBI",
    fit: p.udyam ? (amt > 1000000 || p.type === "manufacturer" ? "strong" : "possible") : "possible",
    why: {
      en: `Lets the bank lend without collateral, with a government-backed guarantee (up to ₹10 crore for micro and small enterprises).${p.udyam ? "" : " Needs Udyam registration first."}`,
      hi: `सरकारी गारंटी के साथ बैंक बिना गिरवी के लोन दे सकता है (सूक्ष्म और लघु उद्यमों के लिए ₹10 करोड़ तक)।${p.udyam ? "" : " पहले उद्यम रजिस्ट्रेशन ज़रूरी है।"}`,
    },
    amount: "Guarantee on loans up to ₹10 crore", needs: ["Udyam registration", "Loan from a member bank or NBFC"],
    source: "https://dcmsme.gov.in/CLCS_TUS_Scheme/Credit_Guarantee_Scheme/Scheme_Guidelines.aspx",
  });
  out.push({
    id: "svanidhi", name: "PM SVANidhi", nameHi: "पीएम स्वनिधि", by: "Ministry of Housing and Urban Affairs",
    fit: p.type === "food_stall" ? "strong" : "no",
    why: {
      en: p.type === "food_stall" ? "Working-capital loans in steps for street vendors, with an interest subsidy and cashback on digital payments. Your steady UPI trail helps here." : "Only for street vendors.",
      hi: p.type === "food_stall" ? "रेहड़ी-पटरी वालों के लिए किस्तों में कार्यशील पूंजी लोन, ब्याज सब्सिडी और डिजिटल भुगतान पर कैशबैक के साथ। आपका नियमित UPI रिकॉर्ड इसमें मदद करता है।" : "केवल रेहड़ी-पटरी विक्रेताओं के लिए।",
    },
    amount: "Small step-up working-capital loans", needs: ["Vending certificate or letter of recommendation from the municipal body", "Aadhaar"],
    source: "https://pmsvanidhi.mohua.gov.in/",
  });
  out.push({
    id: "vishwakarma", name: "PM Vishwakarma", nameHi: "पीएम विश्वकर्मा", by: "Ministry of MSME",
    fit: p.type === "artisan" ? "strong" : "no",
    why: { en: p.type === "artisan" ? "Concessional credit for traditional artisans and craftspeople in the listed trades." : "Only for traditional artisans in the listed trades.", hi: p.type === "artisan" ? "सूचीबद्ध पारंपरिक कारीगरों के लिए रियायती ऋण।" : "केवल सूचीबद्ध पारंपरिक कारीगरों के लिए।" },
    amount: "Concessional collateral-free credit in two tranches", needs: ["Registration on the PM Vishwakarma portal"],
    source: "https://pmvishwakarma.gov.in/",
  });
  out.push({
    id: "standup", name: "Stand-Up India", nameHi: "स्टैंड-अप इंडिया", by: "Government of India",
    fit: p.womanOrScSt && p.newUnit ? "strong" : "no",
    why: { en: p.womanOrScSt && p.newUnit ? "₹10 lakh to ₹1 crore for a new enterprise led by a woman or SC/ST entrepreneur." : "Only for new (greenfield) units led by women or SC/ST entrepreneurs.", hi: p.womanOrScSt && p.newUnit ? "महिला या SC/ST उद्यमी के नए उद्यम के लिए ₹10 लाख से ₹1 करोड़।" : "केवल महिला या SC/ST उद्यमियों के नए उद्यम के लिए।" },
    amount: "₹10 lakh to ₹1 crore", needs: ["New (greenfield) enterprise", "Woman or SC/ST promoter"],
    source: "https://www.standupmitra.in/",
  });
  const inMp = MP_CITIES.test(p.city);
  const ageOk = p.ownerAge === undefined || (p.ownerAge >= 18 && p.ownerAge <= 40);
  out.push({
    id: "mp-udyam-kranti", name: "Mukhyamantri Udyam Kranti Yojana (MP)", nameHi: "मुख्यमंत्री उद्यम क्रांति योजना (म.प्र.)", by: "Government of Madhya Pradesh",
    fit: inMp && p.newUnit && ageOk ? "strong" : "no",
    why: {
      en: !inMp ? "Only for Madhya Pradesh residents." : !p.newUnit ? "For new units only; an existing shop like this one doesn't qualify, but an expansion as a new unit might." : !ageOk ? "Owner must be 18 to 40." : "₹1 to 50 lakh for a new unit in MP, with 3% a year interest subsidy for up to 7 years.",
      hi: !inMp ? "केवल मध्य प्रदेश के निवासियों के लिए।" : !p.newUnit ? "केवल नई इकाइयों के लिए; मौजूदा दुकान पात्र नहीं, पर नई इकाई के रूप में विस्तार हो सकता है।" : !ageOk ? "मालिक की उम्र 18 से 40 होनी चाहिए।" : "म.प्र. में नई इकाई के लिए ₹1 से 50 लाख, 7 साल तक 3% सालाना ब्याज सब्सिडी।",
    },
    amount: "₹1 to 50 lakh (manufacturing), ₹1 to 25 lakh (services)", needs: ["MP resident, age 18 to 40, 12th pass", "Udyam registration", "New unit", "Family income up to ₹12 lakh a year"],
    source: "https://centralbank.bank.in/en/mmuky",
  });
  const order = { strong: 0, possible: 1, no: 2 } as const;
  return out.sort((a, b) => order[a.fit] - order[b.fit]);
}
