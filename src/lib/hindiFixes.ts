/**
 * Words the automatic Hindi translation gets wrong for a seva / temple site. Each rule turns the machine's wording
 * into the wording a devotee would actually expect. Add a line here whenever another word reads badly in Hindi:
 * `from` is every wrong form the translation produces, `to` is what the page should say instead.
 *
 * Matching is on whole words (Devanagari letters either side count as part of a word), so "घटना" does not
 * clip the inside of a longer word. A rule marked `exact` only applies when the wrong wording is the whole text of a
 * label (a menu item, a button, a tag), which is how single everyday words like "घर" are kept safe in sentences.
 * Longer, more specific rules go first.
 */
export interface HindiFix {
  from: readonly string[];
  to: string;
  /** Only when it is the whole text of the element. */
  exact?: boolean;
  /** What the English was, for whoever edits this list. */
  english?: string;
  /** Also at the start of a longer word (खातूश्यामजी → खाटूश्यामजी). */
  inside?: boolean;
}

export const HINDI_FIXES: readonly HindiFix[] = [
  // the tagline, which the translation rewords
  { from: ["सहयोग, सेवा और दान"], to: "सहयोग, सेवा और समर्पण" },
  // Events: "incidents / happenings" is wrong, these are programmes: satsang, jagran, bhandara, katha.
  { english: "Events", from: ["घटनाएँ", "घटनाएं"], to: "कार्यक्रम" },
  { from: ["घटनाओं"], to: "कार्यक्रमों" },
  // Only as a label: inside a sentence "घटना" is often right ("the whole event of the war").
  { english: "Event", from: ["घटना"], to: "कार्यक्रम", exact: true },
  { from: ["इवेंट", "इवेंट्स"], to: "कार्यक्रम" },
  { english: "Join (button)", from: ["जोड़ना"], to: "जुड़ें", exact: true },
  { english: "Register (button)", from: ["पंजीकरण करवाना"], to: "पंजीकरण करें" },
  { english: "Retrospective Gallery", from: ["पूर्वव्यापी गैलरी"], to: "यादगार झलकियाँ" },
  { english: "Retreat", from: ["रिट्रीट"], to: "शिविर" },
  { english: "weekdays", from: ["बैठा"], to: "शनिवार", exact: true },
  { from: ["मंगल"], to: "मंगलवार", exact: true },
  { from: ["गुरु"], to: "गुरुवार", exact: true },

  // Menus and headings
  { english: "Home (menu)", from: ["घर", "होम"], to: "मुख्य पृष्ठ", exact: true },
  { english: "Get Involved (footer)", from: ["उलझना", "शामिल हो जाओ"], to: "जुड़ें" },
  { english: "Sign In (footer)", from: ["दाखिल करना"], to: "लॉगिन करें" },
  { english: "Sign In", from: ["लॉग इन करें", "साइन इन करें", "लॉग इन", "साइन इन"], to: "लॉगिन करें", exact: true },
  { english: "Get in touch", from: ["संपर्क में रहो", "संपर्क में रहें"], to: "संपर्क करें" },
  { english: "Get started", from: ["शुरू हो जाओ"], to: "शुरू करें" },
  { english: "Our Mission", from: ["हमारा विशेष कार्य"], to: "हमारा संकल्प" },
  { english: "Our Vision", from: ["हमारा नज़रिया", "हमारा नजरिया"], to: "हमारी दृष्टि" },
  { english: "Who We Are", from: ["हम जो हैं"], to: "हमारा परिचय" },
  { english: "Know More", from: ["अधिक जानते हैं"], to: "और जानें" },
  { english: "Explore chapters", from: ["अध्यायों का जानें"], to: "क्षेत्रीय इकाइयाँ देखें" },
  { english: "Explore Management Team", from: ["का जानें"], to: "देखें" },
  { english: "Explore", from: ["अन्वेषण करना", "अन्वेषण करें", "अन्वेषण", "एक्सप्लोर करें", "एक्सप्लोर"], to: "जानें" },
  { english: "Browse", from: ["ब्राउज़ करें", "ब्राउज़ करना"], to: "देखें" },

  // Numbers on the home page
  { english: "Temples Associated", from: ["संबंधित मंदिर"], to: "जुड़े मंदिर" },
  { english: "Devotees Connected", from: ["भक्त जुड़े हुए हैं"], to: "जुड़े हुए भक्त" },
  { english: "States Covered", from: ["शामिल राज्य"], to: "राज्यों में उपस्थिति" },
  { english: "Currently Streaming", from: ["वर्तमान में स्ट्रीमिंग हो रही है"], to: "अभी सीधा प्रसारण" },

  // Forms and actions
  { english: "Email Address", from: ["मेल पता"], to: "ईमेल पता" },
  { english: "Remember me", from: ["मुझे याद करो"], to: "मुझे याद रखें" },
  { english: "Sign Up", from: ["साइन अप करें", "साइन अप", "साइनअप"], to: "पंजीकरण करें" },
  { english: "Donate", from: ["दान करना", "दान करो"], to: "दान करें" },
  { english: "Book Artists", from: ["पुस्तक कलाकार"], to: "कलाकार बुक करें" },
  { english: "Go Live", from: ["रहने जाओ"], to: "लाइव करें", exact: true },

  // Donation page
  { english: "Custom amount", from: ["रिवाज़", "रिवाज"], to: "अपनी राशि", exact: true },
  { english: "Credit / Debit Card", from: ["जमा करना / खर्च करना का कार्ड"], to: "क्रेडिट / डेबिट कार्ड" },
  { english: "UPI", from: ["है मैं"], to: "UPI", exact: true },
  { english: "QR Code", from: ["क्यू आर संहिता"], to: "QR कोड" },
  { english: "Wallet", from: ["बटुआ"], to: "वॉलेट", exact: true },
  { english: "Temple Dev.", from: ["मंदिर देव."], to: "मंदिर विकास" },
  { english: "Free", from: ["मुक्त"], to: "निःशुल्क", exact: true },
  { english: "Premium", from: ["अधिमूल्य"], to: "प्रीमियम", exact: true },
  // "सेवादार" is already Hindi in the page; passing it through translation turns it into this.
  { english: "Sevadar", from: ["परिवहनदार"], to: "सेवादार" },
  { english: "Monthly Prasadam", from: ["मंदिर का प्रसाद मासिक"], to: "हर महीने मंदिर का प्रसाद" },

  // The British spelling "Organisations" is left half-translated (in English letters, with a stray dash).
  { english: "Organisations", from: ["organizations-", "Organizations-", "organisations-"], to: "संस्थाएँ", exact: true },

  // Names and spellings. Khatu is written खाटू, also when it is joined to the next word (खाटूश्यामजी).
  { english: "Khatu", from: ["खातू", "खातु", "खाटु"], to: "खाटू", inside: true },
  { english: "Barbarik", from: ["बर्बरिका", "बर्बरीका", "बारबरिका", "बरबरीक", "बर्बरिक", "बारबरीक"], to: "बर्बरीक" },
  { english: "Annadan", from: ["अन्नादान"], to: "अन्नदान" },
  { english: "Kathavachak", from: ["कथवाचक"], to: "कथावाचक" },
  { from: ["श्यामा"], to: "श्याम" },
  { from: ["कन्हिया"], to: "कन्हैया" },
  // One spelling everywhere (after the Khatu rule above has fixed "खातू"): खाटू श्याम जी, श्याम जगत फाउंडेशन.
  { english: "Khatu Shyam Ji", from: ["खाटूश्यामजी", "खाटू श्यामजी", "खाटूश्याम जी"], to: "खाटू श्याम जी" },
  { english: "Shyam Jagat Foundation", from: ["श्यामजगत"], to: "श्याम जगत फाउंडेशन" },
  { english: "Shringar (aarti)", from: ["श्रृंगार"], to: "शृंगार" },
  { english: "Gajab (bhajan)", from: ["गजब"], to: "ग़ज़ब" },
  { english: "Ambulance", from: ["एम्बुलेंस"], to: "एंबुलेंस" },
  { english: "Empowerment", from: ["सशक्तिकरण"], to: "सशक्तीकरण" },
  { english: "Employment", from: ["रोज़गार", "रोज़गार"], to: "रोजगार" },

  // ── Seva names, as the team writes them ──
  { english: "Pani Ki Pyau", from: ["पानी की प्याऊ"], to: "पेयजल सेवा", exact: true },
  { english: "Juta Seva Sankalp Kendra", from: ["जूता सेवा संकल्प केंद्र"], to: "चरण पादुका सेवा संकल्प केंद्र" },
  { english: "Vriddhashram (Elders' Care)", from: ["वृद्धाश्रम (बुजुर्गों की देखभाल)", "वृद्धाश्रम (बुज़ुर्गों की देखभाल)"], to: "वृद्धजन सेवा", exact: true },
  { english: "Education Support", from: ["शिक्षा सहयोग"], to: "शिक्षा सहायता" },
  { english: "Seva of your choice", from: ["अपनी इच्छा की सेवा", "आपकी पसंद की सेवा"], to: "अपनी इच्छानुसार सेवा" },
  { english: "Offered with love by the Shyam family", from: ["श्याम परिवार द्वारा प्रेम से अर्पित"], to: "श्याम परिवार की ओर से सप्रेम समर्पित" },

  // ── The site's standard words (menus, footer, buttons) ──
  { english: "Our Initiatives", from: ["हमारी पहल", "हमारी पहलें"], to: "हमारी सेवा पहल", exact: true },
  { english: "About Shyam Jagat Foundation", from: ["श्याम जगत फाउंडेशन के बारे में"], to: "श्याम जगत फाउंडेशन का परिचय", exact: true },
  { english: "About Baba Shyam", from: ["बाबा श्याम के बारे में"], to: "बाबा श्याम का परिचय", exact: true },
  { english: "Dharamshalas", from: ["धर्मशालाएं"], to: "धर्मशालाएँ" },
  { from: ["धर्मशालाओं"], to: "धर्मशालाएँ", exact: true },
  { english: "Organisations (footer)", from: ["संगठन", "संगठनों"], to: "संस्थाएँ", exact: true },
  { english: "Artists (link)", from: ["कलाकारों"], to: "कलाकार", exact: true },
  { english: "Join as a Devotee", from: ["एक भक्त के रूप में शामिल हों", "भक्त के रूप में शामिल हों"], to: "भक्त के रूप में जुड़ें", exact: true },
  { english: "Join the Community", from: ["समुदाय में शामिल हों", "समुदाय से जुड़ें", "समुदाय में शामिल होइए"], to: "श्याम परिवार से जुड़ें", exact: true },
  { english: "Give Seva", from: ["सेवा प्रदान करें", "सेवा दें", "सेवा दीजिए"], to: "सेवा में योगदान दें", exact: true },
  { english: "Live Aarti", from: ["लाइव आरती"], to: "आरती का सीधा प्रसारण", exact: true },
  { english: "Success Stories", from: ["सफलता की कहानियाँ", "सफलता की कहानियां"], to: "प्रेरणादायक कहानियाँ" },
  { english: "Coming Soon", from: ["जल्द आ रहा है", "जल्द आ रही है", "जल्द आ रहे हैं", "जल्द ही आ रहा है", "शीघ्र आ रहा है"], to: "शीघ्र प्रारंभ", exact: true },
  { english: "Register Your Temple", from: ["अपना मंदिर पंजीकृत करें", "अपने मंदिर को पंजीकृत करें"], to: "अपने मंदिर का पंजीकरण करें" },
  { english: "Refund Policy", from: ["भुगतान वापसी की नीति", "धनवापसी की नीति", "रिफंड नीति", "वापसी नीति"], to: "धनवापसी नीति", exact: true },
  // My events lists (profile)
  { english: "Live now (list)", from: ["अब सीधा प्रसारण हो रहा है", "अब लाइव"], to: "अभी चल रहे", exact: true },
  { english: "Registered (list)", from: ["दर्ज कराई", "दर्ज"], to: "पंजीकृत", exact: true },
  { english: "Awaiting approval (list)", from: ["मंजूरी का इंतजार", "मंज़ूरी का इंतज़ार", "अनुमोदन की प्रतीक्षा में"], to: "स्वीकृति की प्रतीक्षा", exact: true },
  { english: "Approved (list)", from: ["अनुमत", "मंजूर"], to: "स्वीकृत", exact: true },
  { english: "Cancelled (list)", from: ["रद्द कर दिया गया"], to: "रद्द", exact: true },
  { english: "Completed (list)", from: ["पुरा होना।", "पूरा होना।", "पुरा होना", "पूरा होना", "पूरा हुआ"], to: "पूर्ण", exact: true },
  { english: "Expired (list)", from: ["खत्म हो चुका", "ख़त्म हो चुका", "समय सीमा समाप्त"], to: "समाप्त", exact: true },
  { english: "My referrals", from: ["मेरे संदर्भ", "मेरे रेफरल"], to: "मेरे रेफ़रल", exact: true },
  // Pop-up buttons: "Decline" came out as "a fall in value", and a team's President as the country's.
  { english: "Accept (button)", from: ["स्वीकार करना"], to: "स्वीकार करें", exact: true },
  { english: "Decline (button)", from: ["गिरावट", "पतन"], to: "अस्वीकार करें", exact: true },
  { english: "View (button)", from: ["देखना"], to: "देखें", exact: true },
  { english: "President (designation)", from: ["राष्ट्रपति"], to: "अध्यक्ष" },

  { english: "Seva Appeal (ad label)", from: ["सेवा अपील"], to: "सेवा आह्वान" },
  { english: "Rain Basera (night shelter)", from: ["वर्षा आश्रय", "रेन बसेरा", "बारिश आश्रय", "वर्षा बसेरा"], to: "रैन बसेरा" },
  { english: "Old Age Home", from: ["वृद्धावस्था गृह", "ओल्ड एज होम", "वृद्ध आयु घर", "वृद्धाश्रम घर"], to: "वृद्धाश्रम" },
  // "Invoice" is translated as "चालान", which also means a traffic fine or a police case.
  { english: "Invoice", from: ["चालान"], to: "इनवॉइस" },
  { english: "Volunteers", from: ["स्वयं सेवक", "स्वयं सेवकों"], to: "स्वयंसेवक" },
  { english: "Refer (profile bar)", from: ["संदर्भ देना", "देखें संदर्भ"], to: "रेफ़र करें", exact: true },

  // ── Baba Shyam: the story must be told right ──
  // "Krishna blessed him (Barbarik) to be worshipped by His own name": the translation names Bhima instead.
  { from: ["भीम को उनके अपने नाम श्याम से पूजे जाने"], to: "बर्बरीक को अपने नाम श्याम से पूजे जाने" },
  { english: "Support of the defeated (Haare ka Sahara)", from: ["हारे हुए की शक्ति", "खोए हुओं के सहारा", "हारे हुओं का सहारा"], to: "हारे का सहारा" },
  { from: ["पराजितों के परम रक्षक"], to: "हारे के सहारे" },
  { from: ["युद्ध की पूरी कार्यक्रम को"], to: "युद्ध की पूरी घटना को" },
  { english: "Whoever remembers with a true heart, Baba Shyam listens", from: ["सत्य दिल से जो याद करे, बाबा श्याम की बातें हैं।", "सच्चे दिल से जो याद करे, बाबा श्याम उसकी सुनते हैं।"], to: "जो सच्चे मन से बाबा श्याम को याद करता है, बाबा उसकी पुकार सुनते हैं।" },
  { english: "As devotees gather", from: ["जैसे ही श्रद्धालु एकत्र होते हैं"], to: "जब भी श्रद्धालु एकत्र हों" },
  { english: "Shri Shyam Chalisa: a prayer of forty verses", from: ["चालीस श्लोकों की"], to: "चालीस चौपाइयों की" },
  { english: "August – September", from: ["अगस्त सितम्बर"], to: "अगस्त – सितंबर" },
  { english: "Sacrifice (teaching)", from: ["त्याग करना"], to: "त्याग", exact: true },
  { english: "Truth (teaching)", from: ["सच"], to: "सत्य", exact: true },
  { english: "Sources", from: ["सूत्रों का कहना है"], to: "स्रोत", exact: true },
  { english: "Location (plan your visit)", from: ["जगह"], to: "स्थान", exact: true },
  { english: "Getting there", from: ["वहाँ पर होना", "वहां पर होना", "वहाँ पहुँचना"], to: "कैसे पहुँचें", exact: true },
  { english: "Where to stay", from: ["कहाँ रहा जाए", "कहां रहा जाए", "कहाँ रहें"], to: "कहाँ ठहरें", exact: true },

  // ── Words that mean something else in Hindi ──
  { english: "on Shyam Jagat Foundation", from: ["श्याम जगत फाउंडेशन के दिन"], to: "श्याम जगत फाउंडेशन पर" },
  { english: "Fair compensation", from: ["उचित मुआवजा", "उचित मुआवज़ा"], to: "उचित पारिश्रमिक" },
  { english: "Fundraising", from: ["धन उगाही"], to: "धन संग्रह" },
  { english: "Offerings (money)", from: ["दान की गई वस्तुओं का"], to: "दान का" },
  { english: "Recent offerings", from: ["हाल ही में पेश की गई वस्तुएँ", "हाल ही में पेश की गई वस्तुएं"], to: "हाल की भेंटें" },
  { english: "Choose your offering", from: ["अपना प्रस्ताव चुनें"], to: "अपनी भेंट चुनें" },
  { english: "Together we can make a difference", from: ["हम सभी मिलकर कुछ अलग कर सकते हैं"], to: "मिलकर हम बदलाव ला सकते हैं" },
  { english: "Write what you would like your seva to go towards", from: ["आप अपनी सेवा से क्या हासिल करना चाहते हैं, इसे अपने शब्दों में लिखें।"], to: "अपने शब्दों में लिखें कि आप अपनी सेवा किस कार्य के लिए देना चाहते हैं।" },
  { english: "They appear by themselves", from: ["स्वयं-स्वरूप प्रदर्शित होती रहेंगी"], to: "अपने आप दिखाई देती रहेंगी" },
  { english: "We check, then it appears", from: ["हम जाँच करते हैं, फिर यह प्रकट होता है", "हम जांच करते हैं, फिर यह प्रकट होता है"], to: "हम जाँचते हैं, फिर यह दिखाई देता है" },
  { english: "How it works", from: ["यह काम किस प्रकार करता है"], to: "यह कैसे काम करता है" },
  { english: "Four quiet steps", from: ["चार शांत कदम"], to: "चार सरल चरण" },
  { english: "Here to help", from: ["मदद करने के लिए यहाँ हूँ", "मदद करने के लिए यहां हूं"], to: "मदद के लिए हम यहाँ हैं" },
  { english: "Supporting devotion", from: ["भक्ति का समर्थन करना"], to: "भक्ति में सहयोग" },
  { english: "Name (A to Z)", from: ["नाम (अ से जेड तक)"], to: "नाम (A से Z)" },
  { english: "Is temple registration free?", from: ["क्या मंदिर में पंजीकरण निःशुल्क है?"], to: "क्या मंदिर का पंजीकरण निःशुल्क है?" },
  { english: "Our first artists are on their way", from: ["हमारे पहले कलाकार रास्ते में हैं"], to: "हमारे पहले कलाकार जल्द ही यहाँ होंगे" },
  { english: "Take the leap of faith", from: ["विश्वास की छलांग लगाइए।"], to: "आस्था के साथ पहला कदम बढ़ाइए।" },
  { english: "Event organiser", from: ["ईवेंट व्यवस्थापक", "इवेंट व्यवस्थापक"], to: "कार्यक्रम आयोजक" },
  { english: "Hub dashboard", from: ["केंद्र डैशबोर्ड"], to: "केंद्रीय डैशबोर्ड" },
  { english: "10:00 PM", from: ["रात के 10 बजे"], to: "रात 10:00 बजे" },

  // ── Labels: the plural form ("-ों") is used where Hindi wants the plain word ──
  { english: "Frequently asked questions", from: ["अक्सर पूछे जाने वाले प्रश्नों"], to: "अक्सर पूछे जाने वाले प्रश्न", exact: true },
  { english: "Temples (link)", from: ["मंदिरों"], to: "मंदिर", exact: true },
  { english: "Trustees (tab)", from: ["न्यासियों"], to: "न्यासी", exact: true },
  { english: "Devotees (tab)", from: ["भक्तों"], to: "भक्त", exact: true },
  { english: "Organisers (tab)", from: ["आयोजकों"], to: "आयोजक", exact: true },
  { english: "Administrators (tab)", from: ["व्यवस्थापकों"], to: "प्रशासक", exact: true },
  { english: "Dancers (tab)", from: ["नर्तकों"], to: "नर्तक", exact: true },
  { english: "Musicians (tab)", from: ["संगीतकारों"], to: "संगीतकार", exact: true },
  { english: "Products", from: ["उत्पादों"], to: "उत्पाद", exact: true },
  { english: "Everyone (tab)", from: ["सब लोग"], to: "सभी", exact: true },
  { english: "Stay (tag)", from: ["रहना"], to: "आवास", exact: true },
  { english: "Every day", from: ["रोज रोज", "रोज़ रोज़"], to: "प्रतिदिन", exact: true },
  { english: "Open (button)", from: ["खुला"], to: "खोलें", exact: true },
  { english: "Back to home", from: ["घर वापिस जा रहा हूँ", "घर वापस जा रहा हूँ", "होम पेज पर लौटें"], to: "मुख्य पृष्ठ पर लौटें", exact: true },
  { english: "Step 1", from: ["स्टेप 1"], to: "चरण 1", exact: true },
  { english: "Step 2", from: ["चरण दो", "स्टेप 2"], to: "चरण 2", exact: true },
  { english: "Make your Sankalp", from: ["अपना संकल्प बनाओ", "अपना संकल्प बनाइए", "अपना संकल्प बनाएं"], to: "अपना संकल्प लें", exact: true },
  { english: "Make your Arpan", from: ["अपना अर्पण बनाइए", "अपना अर्पण बनाओ", "अपना अर्पण बनाएं"], to: "अपना अर्पण करें", exact: true },
];

const DEVANAGARI = "\\u0900-\\u097F";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const alternatives = (from: readonly string[]) => [...from].sort((a, b) => b.length - a.length).map(escape).join("|");

/** One compiled pattern per rule. */
export const COMPILED_FIXES = HINDI_FIXES.map((fix) => ({
  exact: Boolean(fix.exact),
  to: fix.to,
  pattern: fix.exact
    ? new RegExp(`^(\\s*)(?:${alternatives(fix.from)})(\\s*)$`, "u")
    : fix.inside
      ? // the start of a word, never "खातून"
        new RegExp(`(?<![${DEVANAGARI}])(?:${alternatives(fix.from)})(?!न)`, "gu")
      : new RegExp(`(?<![${DEVANAGARI}])(?:${alternatives(fix.from)})(?![${DEVANAGARI}])`, "gu"),
}));

/** Short forms that keep their dot: डॉ. (Dr.), प्रो. (Prof.), सं. (No.), मो. (Mob.), क्र. (Sr.), ई. (A.D.). */
const SHORT_FORMS = ["डॉ", "प्रो", "सं", "मो", "क्र", "ई"];
const SENTENCE_END = new RegExp(`(?<![${DEVANAGARI}])([${DEVANAGARI}]+)\\.(?=\\s|$|["”’)])`, "gu");

/** A Hindi sentence ends with a purna viram (।), not a full stop: "भोजन सेवा." becomes "भोजन सेवा।". */
export function fullStops(text: string): string {
  return text.replace(SENTENCE_END, (whole, word: string) => (SHORT_FORMS.includes(word) ? whole : `${word}।`));
}

/** The text with every known bad Hindi wording replaced. Returns the same string when nothing needed fixing. */
export function polishHindi(text: string): string {
  // Almost every rule is about Hindi words; the one exception is a leftover English word.
  if (!/[ऀ-ॿ]/.test(text) && !/organi[sz]ations-/i.test(text)) return text;
  let out = text;
  for (const { pattern, to, exact } of COMPILED_FIXES) {
    out = exact ? out.replace(pattern, (_m, pre: string, post: string) => `${pre}${to}${post}`) : out.replace(pattern, to);
  }
  return fullStops(out);
}
