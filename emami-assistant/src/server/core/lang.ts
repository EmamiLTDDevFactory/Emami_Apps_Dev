// Language handling (CLAUDE.md §9): detection, native-digit conversion, argument alias normalisation,
// answer templates and column labels in English, Hindi and Bengali.
// Summaries come from these templates, never from the model. Data values (statuses, names) stay as-is.

import type { Lang, LocalizedText } from "./types";

// ---------- Detection and digits ----------

/** Any Devanagari → hi; any Bengali → bn; else en (romanised Hinglish counts as en). */
export function detectLanguage(text: string): Lang {
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  if (/[ঀ-৿]/.test(text)) return "bn";
  return "en";
}

/** Devanagari (०–९) and Bengali (০–৯) digits → ASCII 0–9. */
export function toAsciiDigits(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

// ---------- Alias normalisation (a safety net on tool arguments) ----------

/** canonical value → aliases. Matching ignores case and surrounding spaces. */
const ALIASES: Record<string, Record<string, readonly string[]>> = {
  status: {
    open: ["खुला", "खुले", "खुली", "ओपन", "খোলা", "ওপেন", "opened"],
    in_progress: ["in progress", "in-progress", "inprogress", "प्रगति में", "चालू", "চলছে", "চলমান"],
    capa_open: ["capa open", "capa-open", "कैपा ओपन", "ক্যাপা ওপেন"],
    completed: ["complete", "done", "पूर्ण", "पूरा", "সম্পূর্ণ"],
    closed: ["close", "बंद", "বন্ধ"],
  },
  period: {
    this_month: ["this month", "इस महीने", "इस माह", "এই মাসে", "এই মাস"],
    last_month: ["last month", "previous month", "पिछले महीने", "पिछला महीना", "গত মাসে", "গত মাস"],
    last_30_days: ["last 30 days", "past 30 days", "पिछले 30 दिन", "पिछले 30 दिनों", "গত 30 দিন", "গত 30 দিনে"],
    this_quarter: ["this quarter", "इस तिमाही", "এই ত্রৈমাসিক", "এই ত্রৈমাসিকে", "এই কোয়ার্টারে"],
    this_year: ["this year", "this financial year", "this fy", "इस साल", "इस वर्ष", "इस वित्त वर्ष", "এই বছর", "এই বছরে", "এই অর্থবছর", "এই অর্থবছরে"],
  },
  element: {
    building_premises: ["building", "premises", "building/premises", "building / premises", "building premises", "भवन", "परिसर", "ভবন", "প্রাঙ্গণ"],
    safety: ["सुरक्षा", "নিরাপত্তা", "সুরক্ষা"],
    general_hygiene: ["hygiene", "general hygiene", "general hygiene and store practices", "स्वच्छता", "साफ़-सफ़ाई", "পরিচ্ছন্নতা", "স্বাস্থ্যবিধি"],
  },
  depot: {
    Kolkata: ["kolkata", "kolkata depot", "कोलकाता", "কলকাতা"],
    Guwahati: ["guwahati", "guwahati depot", "गुवाहाटी", "গুয়াহাটি", "গুৱাহাটী"],
    Patna: ["patna", "patna depot", "पटना", "পাটনা"],
    Bhubaneswar: ["bhubaneswar", "bhubaneswar depot", "भुवनेश्वर", "ভুবনেশ্বর"],
  },
  audit_type: {
    onsite: ["on-site", "on site", "do", "ऑनसाइट", "ऑन-साइट", "অনসাইট"],
    desktop: ["dd", "डेस्कटॉप", "ডেস্কটপ"],
  },
};

const BOOLEAN_KEYS = new Set(["overdue", "overdue_only", "include_deactivated"]);
const TRUE_WORDS = new Set(["true", "yes", "overdue", "ओवरड्यू", "ওভারডিউ", "हाँ", "हां", "হ্যাঁ"]);
const FALSE_WORDS = new Set(["false", "no", "नहीं", "না"]);
const NUMBER_KEYS = new Set(["compliance_below"]);

function canonical(key: string, value: string): string {
  const table = ALIASES[key];
  if (!table) return value;
  const v = value.trim().toLowerCase();
  for (const [canon, aliases] of Object.entries(table)) {
    if (canon.toLowerCase() === v || aliases.some((a) => a.toLowerCase() === v)) return canon;
  }
  return value.trim();
}

/**
 * Normalises tool arguments before validation: native digits → ASCII, known aliases → English canonical
 * values, "true"/"ओवरड्यू" → true for boolean flags, numeric strings → numbers for number fields.
 * Unknown values are left alone so validation rejects them.
 */
export function normaliseArgs(args: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(args)) {
    let value = raw;
    if (typeof value === "string") {
      value = toAsciiDigits(value);
      const s = (value as string).trim().toLowerCase();
      if (BOOLEAN_KEYS.has(key) && TRUE_WORDS.has(s)) value = true;
      else if (BOOLEAN_KEYS.has(key) && FALSE_WORDS.has(s)) value = false;
      else if (NUMBER_KEYS.has(key) && /^\d+(\.\d+)?%?$/.test(s)) value = Number(s.replace("%", ""));
      else value = canonical(key, value as string);
    }
    out[key] = value;
  }
  return out;
}

// ---------- Templates ----------

export const TEMPLATES = {
  "audits.count": {
    en: "Found {n} {n:audit|audits}.",
    hi: "{n} ऑडिट {n:मिला|मिले}।",
    bn: "{n}টি অডিট পাওয়া গেছে।",
  },
  "audits.overdue": {
    en: "You have {n} overdue {n:audit|audits}.",
    hi: "आपके {n} ऑडिट ओवरड्यू {n:है|हैं}।",
    bn: "আপনার {n}টি অডিট ওভারডিউ আছে।",
  },
  "summary.cards": {
    en: "{total} {total:audit|audits}: {open} open, {in_progress} in progress, {capa_open} CAPA open, {completed} completed, {closed} closed; {overdue} overdue. Average compliance {avg}% (over {scored} scored {scored:audit|audits} only).",
    hi: "कुल {total} ऑडिट: {open} ओपन, {in_progress} प्रगति में, {capa_open} CAPA ओपन, {completed} पूर्ण, {closed} बंद; {overdue} ओवरड्यू। औसत अनुपालन {avg}% (केवल {scored} स्कोर किए गए ऑडिट पर)।",
    bn: "মোট {total}টি অডিট: {open}টি ওপেন, {in_progress}টি চলছে, {capa_open}টি CAPA ওপেন, {completed}টি সম্পূর্ণ, {closed}টি বন্ধ; {overdue}টি ওভারডিউ। গড় কমপ্লায়েন্স {avg}% (শুধু {scored}টি স্কোর করা অডিটের ওপর)।",
  },
  "audit.details": {
    en: "Audit {audit_number} ({status}): compliance {pct}%.",
    hi: "ऑडिट {audit_number} ({status}): अनुपालन {pct}%।",
    bn: "অডিট {audit_number} ({status}): কমপ্লায়েন্স {pct}%।",
  },
  "findings.count": {
    en: "Audit {audit_number} has {n} {n:finding|findings}.",
    hi: "ऑडिट {audit_number} में {n} फाइंडिंग {n:है|हैं}।",
    bn: "অডিট {audit_number}-এ {n}টি ফাইন্ডিং আছে।",
  },
  "capas.open": {
    en: "{n} open {n:CAPA|CAPAs}, {overdue} of them overdue.",
    hi: "{n} CAPA {n:खुला है|खुले हैं}, इनमें से {overdue} ओवरड्यू {overdue:है|हैं}।",
    bn: "{n}টি CAPA খোলা আছে, তার মধ্যে {overdue}টি ওভারডিউ।",
  },
  "pending.count": {
    en: "Audit {audit_number} has {n} pending {n:checkpoint|checkpoints}.",
    hi: "ऑडिट {audit_number} में {n} चेकपॉइंट बाकी {n:है|हैं}।",
    bn: "অডিট {audit_number}-এ {n}টি চেকপয়েন্ট বাকি আছে।",
  },
  "element.weakest": {
    en: "Weakest element: {element}, average {pct}% (over {scored} scored {scored:audit|audits} only).",
    hi: "सबसे कमज़ोर एलिमेंट: {element}, औसत {pct}% (केवल {scored} स्कोर किए गए ऑडिट पर)।",
    bn: "সবচেয়ে দুর্বল এলিমেন্ট: {element}, গড় {pct}% (শুধু {scored}টি স্কোর করা অডিটের ওপর)।",
  },
  "ranking.top": {
    en: "{depot} ranks first with {pct}% average compliance (over scored audits only).",
    hi: "{depot} {pct}% औसत अनुपालन के साथ पहले स्थान पर है (केवल स्कोर किए गए ऑडिट पर)।",
    bn: "{depot} {pct}% গড় কমপ্লায়েন্স নিয়ে প্রথম স্থানে আছে (শুধু স্কোর করা অডিটের ওপর)।",
  },
  "ranking.none_scored": {
    en: "No audits in this period are fully scored yet, so there is no compliance ranking. Showing audit counts instead.",
    hi: "इस अवधि में अभी कोई ऑडिट पूरी तरह स्कोर नहीं हुआ है, इसलिए अनुपालन रैंकिंग नहीं है। इसके बजाय ऑडिट की गिनती दिखाई जा रही है।",
    bn: "এই সময়কালে এখনও কোনো অডিট পুরোপুরি স্কোর করা হয়নি, তাই কমপ্লায়েন্স র‍্যাঙ্কিং নেই। তার বদলে অডিটের সংখ্যা দেখানো হচ্ছে।",
  },
  "checklist.items": {
    en: "The checklist has {n} {n:checkpoint|checkpoints} here.",
    hi: "यहाँ चेकलिस्ट में {n} चेकपॉइंट {n:है|हैं}।",
    bn: "এখানে চেকলিস্টে {n}টি চেকপয়েন্ট আছে।",
  },
  "depots.list": {
    en: "There are {n} {n:depot|depots}.",
    hi: "कुल {n} डिपो {n:है|हैं}।",
    bn: "মোট {n}টি ডিপো আছে।",
  },
  "auditors.list": {
    en: "There are {n} {n:auditor|auditors}.",
    hi: "कुल {n} ऑडिटर {n:है|हैं}।",
    bn: "মোট {n}জন অডিটর আছে।",
  },
  "workload.top": {
    en: "{auditor} has the most audits: {n}.",
    hi: "{auditor} के पास सबसे ज़्यादा ऑडिट हैं: {n}।",
    bn: "{auditor}-এর সবচেয়ে বেশি অডিট আছে: {n}টি।",
  },
  "apps.list": {
    en: "You can open {n} {n:app|apps}.",
    hi: "आप {n} ऐप खोल सकते हैं।",
    bn: "আপনি {n}টি অ্যাপ খুলতে পারেন।",
  },
  "app.open": {
    en: "Opening {app}.",
    hi: "{app} खोल रहे हैं।",
    bn: "{app} খোলা হচ্ছে।",
  },
  not_found_or_no_access: {
    en: "I couldn't find that audit, or you don't have access to it.",
    hi: "वह ऑडिट नहीं मिला, या आपके पास उसका एक्सेस नहीं है।",
    bn: "অডিটটি পাওয়া যায়নি, অথবা এতে আপনার অ্যাক্সেস নেই।",
  },
  /** App-neutral version of the above, for apps/expense.ts - that key's wording says "audit"
   * specifically (shared with audit-capa), which is wrong for a claim/month/eligibility lookup.
   * Added as a new key rather than reworded in place, so audit-capa's existing text never changes. */
  record_not_found: {
    en: "I couldn't find that, or you don't have access to it.",
    hi: "वह नहीं मिला, या आपके पास उसका एक्सेस नहीं है।",
    bn: "এটি পাওয়া যায়নি, অথবা এতে আপনার অ্যাক্সেস নেই।",
  },
  // Expense success-path summaries (apps/expense.ts). Missing on first cut - render() fell back
  // silently to the generic "error" template for every successful expense answer until these were
  // added, confirmed live against real SAP data for claim 0000000136.
  "claim.status": {
    en: "Claim {claim_id} is {status}.",
    hi: "क्लेम {claim_id} की स्थिति {status} है।",
    bn: "দাবি {claim_id}-এর অবস্থা {status}।",
  },
  "claims.list": {
    en: "Found {n} {n:claim|claims}.",
    hi: "{n} क्लेम {n:मिला|मिले}।",
    bn: "{n}টি দাবি পাওয়া গেছে।",
  },
  "claimed_months.list": {
    en: "{expense_type}: {n} {n:month|months} already claimed.",
    hi: "{expense_type}: {n} महीने पहले से क्लेम किए जा चुके हैं।",
    bn: "{expense_type}: {n}টি মাস ইতিমধ্যে দাবি করা হয়েছে।",
  },
  "eligibility.check": {
    en: "Eligibility for {month}: {amount}.",
    hi: "{month} के लिए पात्रता: {amount}।",
    bn: "{month}-এর জন্য যোগ্যতা: {amount}।",
  },
  no_access: {
    en: "You don't have access to that.",
    hi: "आपके पास इसका एक्सेस नहीं है।",
    bn: "এতে আপনার অ্যাক্সেস নেই।",
  },
  multiple_matches: {
    en: "{n} {n:audit matches|audits match} \"{input}\". Which one do you mean?",
    hi: "\"{input}\" से {n} ऑडिट {n:मिलता है|मिलते हैं}। आपका मतलब कौन-सा है?",
    bn: "\"{input}\"-এর সঙ্গে {n}টি অডিট মেলে। আপনি কোনটি বোঝাচ্ছেন?",
  },
  empty: {
    en: "Nothing found.",
    hi: "कुछ नहीं मिला।",
    bn: "কিছু পাওয়া যায়নি।",
  },
  help: {
    en: "I can help with your audits and CAPAs. Try: \"How many of my audits are overdue?\", \"Which checkpoints failed in audit 0009?\", \"Show my open CAPAs.\"",
    hi: "मैं आपके ऑडिट और CAPA में मदद कर सकता हूँ। पूछकर देखें: \"मेरे कितने ऑडिट ओवरड्यू हैं?\", \"ऑडिट 0009 में कौन-से चेकपॉइंट फेल हुए?\", \"मेरे खुले CAPA दिखाओ।\"",
    bn: "আমি আপনার অডিট আর CAPA নিয়ে সাহায্য করতে পারি। জিজ্ঞাসা করে দেখুন: \"আমার কতগুলো অডিট ওভারডিউ?\", \"অডিট 0009-এ কোন চেকপয়েন্টগুলো ফেল করেছে?\", \"আমার খোলা CAPA দেখাও।\"",
  },
  disabled: {
    en: "The assistant is turned off right now. Please use the apps directly.",
    hi: "असिस्टेंट अभी बंद है। कृपया सीधे ऐप का उपयोग करें।",
    bn: "অ্যাসিস্ট্যান্ট এখন বন্ধ আছে। অনুগ্রহ করে সরাসরি অ্যাপ ব্যবহার করুন।",
  },
  rate_limited: {
    en: "Too many questions in a short time. Please wait a minute and try again.",
    hi: "थोड़े समय में बहुत सारे सवाल। कृपया एक मिनट रुककर फिर से कोशिश करें।",
    bn: "অল্প সময়ে অনেক প্রশ্ন। অনুগ্রহ করে এক মিনিট অপেক্ষা করে আবার চেষ্টা করুন।",
  },
  error: {
    en: "Something went wrong. Please try again.",
    hi: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
    bn: "কিছু একটা সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
  },
  invalid_call: {
    en: "I couldn't do that. Try asking about your audits, findings or open CAPAs.",
    hi: "मैं यह नहीं कर सका। अपने ऑडिट, फाइंडिंग या खुले CAPA के बारे में पूछें।",
    bn: "আমি এটা করতে পারিনি। আপনার অডিট, ফাইন্ডিং বা খোলা CAPA নিয়ে জিজ্ঞাসা করুন।",
  },
  // Expense-worded variants of help/invalid_call (2026-12-18) - the generic ones above say "audits
  // and CAPAs", which made no sense shown to an Expense user. Picked via fallbackAppFor() in
  // orchestrator.ts (currentApp if known, else only when the user has exactly one app at all).
  "help.expense": {
    en: "I can help with your expense claims. Try: \"What's the status of claim 0000000136?\", \"List my claims\", \"Which months have I claimed for mobile?\"",
    hi: "मैं आपके एक्सपेंस क्लेम में मदद कर सकता हूँ। पूछकर देखें: \"क्लेम 0000000136 की स्थिति क्या है?\", \"मेरे क्लेम दिखाओ\", \"मोबाइल के लिए कौन से महीने क्लेम किए गए हैं?\"",
    bn: "আমি আপনার এক্সপেন্স ক্লেইম নিয়ে সাহায্য করতে পারি। জিজ্ঞাসা করে দেখুন: \"দাবি 0000000136-এর অবস্থা কী?\", \"আমার দাবিগুলো দেখাও\", \"মোবাইলের জন্য কোন মাসগুলো দাবি করা হয়েছে?\"",
  },
  "invalid_call.expense": {
    en: "I couldn't do that. Try asking about your claims, claimed months or eligibility.",
    hi: "मैं यह नहीं कर सका। अपने क्लेम, क्लेम किए गए महीनों या पात्रता के बारे में पूछें।",
    bn: "আমি এটা করতে পারিনি। আপনার দাবি, দাবি করা মাস বা যোগ্যতা নিয়ে জিজ্ঞাসা করুন।",
  },
  which_audit: {
    en: "Which audit do you mean? Please include the audit number in your question.",
    hi: "आप कौन-से ऑडिट के बारे में पूछ रहे हैं? कृपया अपने सवाल में ऑडिट नंबर लिखें।",
    bn: "আপনি কোন অডিটের কথা বলছেন? অনুগ্রহ করে প্রশ্নে অডিট নম্বরটি লিখুন।",
  },
  // Token caps (2026-12-08, wording by Ayush; en "near" by Claude). {date} is the Monday, in the user's language.
  "cap_reached.daily": {
    en: "You've reached today's question limit. You can ask again after midnight (India time). The quick-tap buttons still work.",
    hi: "आज सवाल पूछने की सीमा पूरी हो गई है। रात 12 बजे (भारतीय समय) के बाद आप फिर से पूछ सकेंगे। क्विक-टैप बटन अब भी काम करते हैं।",
    bn: "আজ প্রশ্ন করার সীমা পূর্ণ হয়েছে। রাত ১২টার (ভারতীয় সময়) পর আবার জিজ্ঞাসা করতে পারবেন। কুইক-ট্যাপ বোতামগুলো এখনও কাজ করে।",
  },
  "cap_reached.weekly": {
    en: "You've reached this week's question limit. You can ask again from Monday, {date} (India time). The quick-tap buttons still work.",
    hi: "इस हफ़्ते सवाल पूछने की सीमा पूरी हो गई है। सोमवार, {date} (भारतीय समय) से आप फिर से पूछ सकेंगे। क्विक-टैप बटन अब भी काम करते हैं।",
    bn: "এই সপ্তাহে প্রশ্ন করার সীমা পূর্ণ হয়েছে। সোমবার, {date} (ভারতীয় সময়) থেকে আবার জিজ্ঞাসা করতে পারবেন। কুইক-ট্যাপ বোতামগুলো এখনও কাজ করে।",
  },
  "cap_near.daily": {
    en: "You've used {pct}% of today's question limit.",
    hi: "आपने आज की सीमा का {pct}% इस्तेमाल कर लिया है।",
    bn: "আপনি আজকের সীমার {pct}% ব্যবহার করেছেন।",
  },
  "cap_near.weekly": {
    en: "You've used {pct}% of this week's question limit.",
    hi: "आपने इस हफ़्ते की सीमा का {pct}% इस्तेमाल कर लिया है।",
    bn: "আপনি এই সপ্তাহের সীমার {pct}% ব্যবহার করেছেন।",
  },
  too_long: {
    en: "That question is too long. Please ask it in a shorter way.",
    hi: "यह सवाल बहुत लंबा है। कृपया इसे छोटा करके पूछें।",
    bn: "প্রশ্নটি খুব লম্বা। অনুগ্রহ করে ছোট করে জিজ্ঞাসা করুন।",
  },
  "scope_applied.depot": {
    en: "Showing your depot only.",
    hi: "केवल आपके डिपो का डेटा दिखाया जा रहा है।",
    bn: "শুধু আপনার ডিপোর তথ্য দেখানো হচ্ছে।",
  },
  "scope_applied.auditor": {
    en: "Showing audits assigned to you.",
    hi: "आपको सौंपे गए ऑडिट दिखाए जा रहे हैं।",
    bn: "আপনাকে দেওয়া অডিটগুলো দেখানো হচ্ছে।",
  },
  "cannot_help.other_scope_data": {
    en: "Sorry, I can only show data you have access to.",
    hi: "माफ़ कीजिए, मैं केवल वही डेटा दिखा सकता हूँ जिसका एक्सेस आपके पास है।",
    bn: "দুঃখিত, আমি শুধু সেই তথ্যই দেখাতে পারি যাতে আপনার অ্যাক্সেস আছে।",
  },
  "cannot_help.admin_only": {
    en: "Sorry, that is available to CQA admins only.",
    hi: "माफ़ कीजिए, यह केवल CQA एडमिन के लिए उपलब्ध है।",
    bn: "দুঃখিত, এটি শুধু CQA অ্যাডমিনদের জন্য।",
  },
  "cannot_help.restricted_info": {
    en: "Sorry, I can't share phone numbers, licence or registration numbers, or addresses. Please open the audit in the app.",
    hi: "माफ़ कीजिए, मैं फ़ोन नंबर, लाइसेंस या रजिस्ट्रेशन नंबर, या पते नहीं बता सकता। कृपया ऐप में ऑडिट खोलें।",
    bn: "দুঃখিত, আমি ফোন নম্বর, লাইসেন্স বা রেজিস্ট্রেশন নম্বর, বা ঠিকানা জানাতে পারি না। অনুগ্রহ করে অ্যাপে অডিটটি খুলুন।",
  },
  "cannot_help.out_of_scope": {
    en: "Sorry, I can only help with questions about your Emami apps.",
    hi: "माफ़ कीजिए, मैं केवल आपके Emami ऐप से जुड़े सवालों में मदद कर सकता हूँ।",
    bn: "দুঃখিত, আমি শুধু আপনার Emami অ্যাপ নিয়ে প্রশ্নে সাহায্য করতে পারি।",
  },
  // Filters line (Session 6): built from the arguments the server actually used, never from the model's text.
  "filters.applied": { en: "Filters: {list}.", hi: "फ़िल्टर: {list}।", bn: "ফিল্টার: {list}।" },
  "filter.status": { en: "status {value}", hi: "स्थिति {value}", bn: "স্ট্যাটাস {value}" },
  "filter.overdue_yes": { en: "overdue only", hi: "केवल ओवरड्यू", bn: "শুধু ওভারডিউ" },
  "filter.overdue_no": { en: "not overdue", hi: "ओवरड्यू नहीं", bn: "ওভারডিউ নয়" },
  "filter.audit_type": { en: "type {value}", hi: "प्रकार {value}", bn: "ধরন {value}" },
  "filter.auditor": { en: "auditor {value}", hi: "ऑडिटर {value}", bn: "অডিটর {value}" },
  "filter.period": {
    en: "period {value} (by audit date)",
    hi: "अवधि {value} (ऑडिट तिथि के अनुसार)",
    bn: "সময়কাল {value} (অডিটের তারিখ অনুযায়ী)",
  },
  "filter.compliance_below": {
    en: "compliance below {value}% (scored audits)",
    hi: "अनुपालन {value}% से कम (स्कोर किए गए ऑडिट)",
    bn: "কমপ্লায়েন্স {value}%-এর কম (স্কোর করা অডিট)",
  },
  "filter.depot": { en: "depot {value}", hi: "डिपो {value}", bn: "ডিপো {value}" },
  "filter.include_deactivated": { en: "incl. deactivated audits", hi: "निष्क्रिय ऑडिट सहित", bn: "নিষ্ক্রিয় অডিটসহ" },
  "filter.element": { en: "element {value}", hi: "एलिमेंट {value}", bn: "এলিমেন্ট {value}" },
  "filter.capa_overdue_only": { en: "overdue CAPAs only", hi: "केवल ओवरड्यू CAPA", bn: "শুধু ওভারডিউ CAPA" },
  "status.open": { en: "Open", hi: "ओपन", bn: "ওপেন" },
  "status.in_progress": { en: "In Progress", hi: "प्रगति में", bn: "চলছে" },
  "status.capa_open": { en: "CAPA Open", hi: "CAPA ओपन", bn: "CAPA ওপেন" },
  "status.completed": { en: "Completed", hi: "पूर्ण", bn: "সম্পূর্ণ" },
  "status.closed": { en: "Closed", hi: "बंद", bn: "বন্ধ" },
  "audit_type.onsite": { en: "Onsite", hi: "ऑनसाइट", bn: "অনসাইট" },
  "audit_type.desktop": { en: "Desktop", hi: "डेस्कटॉप", bn: "ডেস্কটপ" },
  "element.building_premises": { en: "Building / Premises", hi: "भवन / परिसर", bn: "ভবন / প্রাঙ্গণ" },
  "element.safety": { en: "Safety", hi: "सुरक्षा", bn: "নিরাপত্তা" },
  "element.general_hygiene": { en: "General Hygiene", hi: "सामान्य स्वच्छता", bn: "সাধারণ পরিচ্ছন্নতা" },
  "period.this_month": { en: "this month", hi: "यह महीना", bn: "এই মাস" },
  "period.last_month": { en: "last month", hi: "पिछला महीना", bn: "গত মাস" },
  "period.last_30_days": { en: "the last 30 days", hi: "पिछले 30 दिन", bn: "গত 30 দিন" },
  "period.this_quarter": { en: "this quarter", hi: "यह तिमाही", bn: "এই ত্রৈমাসিক" },
  "period.this_year": { en: "this financial year", hi: "यह वित्त वर्ष", bn: "এই অর্থবছর" },
} as const satisfies Record<string, LocalizedText>;

export type TemplateKey = keyof typeof TEMPLATES;

export function isTemplateKey(key: string): key is TemplateKey {
  return Object.hasOwn(TEMPLATES, key);
}

/**
 * Matches {name} (a value) and {name:singular|plural} (a word chosen by whether `name` is 1).
 * English and Hindi use the second form for "1 audit" / "1 ऑडिट मिला"; Bengali needs none (the টি classifier).
 */
const PLACEHOLDER = /\{(\w+)(?::([^|{}]*)\|([^{}]*))?\}/g;

/** The parameter names a template uses (in either placeholder form). */
export function placeholderNames(template: string): string[] {
  return [...new Set([...template.matchAll(PLACEHOLDER)].map((m) => m[1] ?? ""))].sort();
}

/** Fills {placeholders} and singular/plural choices. An unknown key renders the generic error template. */
export function render(key: string, params: Record<string, string | number>, lang: Lang): string {
  const tpl = isTemplateKey(key) ? TEMPLATES[key][lang] : TEMPLATES.error[lang];
  return tpl.replace(PLACEHOLDER, (whole, name: string, one?: string, many?: string) => {
    if (!(name in params)) return whole;
    if (one === undefined) return String(params[name]);
    return String(params[name]) === "1" ? one : (many ?? "");
  });
}

// ---------- Filters line ----------

/** A fixed-value label (status, period, …) in the user's language; unknown values are shown as given. */
function valueLabel(prefix: string, value: unknown, lang: Lang): string {
  const key = `${prefix}.${String(value)}`;
  return isTemplateKey(key) ? TEMPLATES[key][lang] : String(value);
}

/**
 * The filters an answer actually used, one item per argument the server applied (`argsUsed` from runTool),
 * in a fixed order. Arguments that are not filters (audit_number, reason, app) and "off" flags are left out.
 * Returns null when no filter was applied. An argument the server dropped (scope_applied) is not in
 * argsUsed, so it can never appear here.
 */
export function filtersLine(argsUsed: Record<string, unknown> | null | undefined, lang: Lang): string | null {
  if (!argsUsed) return null;
  const a = argsUsed;
  const items: string[] = [];
  const add = (key: string, value?: unknown) => items.push(render(key, value === undefined ? {} : { value: String(value) }, lang));
  if (typeof a.status === "string") add("filter.status", valueLabel("status", a.status, lang));
  if (a.overdue === true) add("filter.overdue_yes");
  if (a.overdue === false) add("filter.overdue_no");
  if (a.overdue_only === true) add("filter.capa_overdue_only");
  if (typeof a.audit_type === "string") add("filter.audit_type", valueLabel("audit_type", a.audit_type, lang));
  if (typeof a.auditor === "string") add("filter.auditor", a.auditor);
  if (typeof a.element === "string") add("filter.element", valueLabel("element", a.element, lang));
  if (typeof a.compliance_below === "number") add("filter.compliance_below", a.compliance_below);
  if (typeof a.period === "string") add("filter.period", valueLabel("period", a.period, lang));
  if (typeof a.depot === "string") add("filter.depot", a.depot);
  if (a.include_deactivated === true) add("filter.include_deactivated");
  return items.length ? render("filters.applied", { list: items.join(" · ") }, lang) : null;
}

// ---------- Column labels (data values stay as-is) ----------

export const COLUMN_LABELS = {
  audit_number: { en: "Audit Number", hi: "ऑडिट नंबर", bn: "অডিট নম্বর" },
  creation_date: { en: "Creation Date", hi: "बनाने की तिथि", bn: "তৈরির তারিখ" },
  audit_date: { en: "Audit Date", hi: "ऑडिट तिथि", bn: "অডিটের তারিখ" },
  due_date: { en: "Due Date", hi: "नियत तिथि", bn: "নির্ধারিত তারিখ" },
  overdue: { en: "Overdue", hi: "ओवरड्यू", bn: "ওভারডিউ" },
  depot: { en: "Depot", hi: "डिपो", bn: "ডিপো" },
  auditor: { en: "Auditor", hi: "ऑडिटर", bn: "অডিটর" },
  audit_type: { en: "Audit Type", hi: "ऑडिट प्रकार", bn: "অডিটের ধরন" },
  compliance_pct: { en: "Compliance %", hi: "अनुपालन %", bn: "কমপ্লায়েন্স %" },
  status: { en: "Status", hi: "स्थिति", bn: "স্ট্যাটাস" },
  active: { en: "Active", hi: "सक्रिय", bn: "সক্রিয়" },
  app_name: { en: "App", hi: "ऐप", bn: "অ্যাপ" },
  role: { en: "Your Role", hi: "आपकी भूमिका", bn: "আপনার ভূমিকা" },
  finding_no: { en: "Finding No.", hi: "फाइंडिंग नं.", bn: "ফাইন্ডিং নং" },
  element: { en: "Element", hi: "एलिमेंट", bn: "এলিমেন্ট" },
  section: { en: "Section", hi: "सेक्शन", bn: "সেকশন" },
  checkpoint_id: { en: "ID", hi: "ID", bn: "ID" },
  checkpoint: { en: "Checkpoint", hi: "चेकपॉइंट", bn: "চেকপয়েন্ট" },
  question: { en: "Checkpoint", hi: "चेकपॉइंट", bn: "চেকপয়েন্ট" },
  max_score: { en: "Max Score", hi: "अधिकतम स्कोर", bn: "সর্বোচ্চ স্কোর" },
  rating: { en: "Rating", hi: "रेटिंग", bn: "রেটিং" },
  observation: { en: "Observation", hi: "अवलोकन", bn: "পর্যবেক্ষণ" },
  action_plan: { en: "Action Plan", hi: "कार्य योजना", bn: "কর্ম পরিকল্পনা" },
  responsibility: { en: "Responsibility", hi: "ज़िम्मेदारी", bn: "দায়িত্ব" },
  target_date: { en: "Target Date", hi: "लक्ष्य तिथि", bn: "লক্ষ্য তারিখ" },
  capa_status: { en: "CAPA Status", hi: "CAPA स्थिति", bn: "CAPA স্ট্যাটাস" },
  capa_overdue: { en: "CAPA Overdue", hi: "CAPA ओवरड्यू", bn: "CAPA ওভারডিউ" },
  total: { en: "Total Audits", hi: "कुल ऑडिट", bn: "মোট অডিট" },
  open: { en: "Open Audits", hi: "ओपन ऑडिट", bn: "ওপেন অডিট" },
  in_progress: { en: "In Progress", hi: "प्रगति में", bn: "চলছে" },
  capa_open: { en: "CAPA Open", hi: "CAPA ओपन", bn: "CAPA ওপেন" },
  completed: { en: "Completed", hi: "पूर्ण", bn: "সম্পূর্ণ" },
  closed: { en: "Closed Audits", hi: "बंद ऑडिट", bn: "বন্ধ অডিট" },
  avg_compliance: { en: "Avg Compliance % (scored audits)", hi: "औसत अनुपालन % (स्कोर किए गए ऑडिट)", bn: "গড় কমপ্লায়েন্স % (স্কোর করা অডিট)" },
  scored_audits: { en: "Scored Audits", hi: "स्कोर किए गए ऑडिट", bn: "স্কোর করা অডিট" },
  avg_pct: { en: "Average % (scored audits)", hi: "औसत % (स्कोर किए गए ऑडिट)", bn: "গড় % (স্কোর করা অডিট)" },
  weakest_checkpoint: { en: "Weakest Checkpoint", hi: "सबसे कमज़ोर चेकपॉइंट", bn: "সবচেয়ে দুর্বল চেকপয়েন্ট" },
  weakest_non_compliances: { en: "Non-Compliances", hi: "गैर-अनुपालन", bn: "নন-কমপ্লায়েন্স" },
  rank: { en: "Rank", hi: "रैंक", bn: "র‍্যাঙ্ক" },
  audits: { en: "Audits", hi: "ऑडिट", bn: "অডিট" },
  overdue_audits: { en: "Overdue Audits", hi: "ओवरड्यू ऑडिट", bn: "ওভারডিউ অডিট" },
  open_capas: { en: "Open CAPAs", hi: "खुले CAPA", bn: "খোলা CAPA" },
} as const satisfies Record<string, LocalizedText>;

export type ColumnKey = keyof typeof COLUMN_LABELS;

/** Builds the `columns` array of a ToolResult from column keys. */
export function columns(keys: readonly ColumnKey[]): { key: string; label: LocalizedText }[] {
  return keys.map((key) => ({ key, label: COLUMN_LABELS[key] }));
}
