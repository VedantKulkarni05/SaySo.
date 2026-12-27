// Match complete words, including Devanagari combining marks. Unknown words stay
// in the query so a familiar category doesn't swallow an unknown scheme name.
const groups = {
  eklavya: "एकलव्य एकलव्याची एकलव्यची एकलव्यचे एकलव्यच्या एकलव्यसाठी ekalavya",
  open: "ओपन खुली",
  merit: "मेरिट मेरिटसाठी मेरिटचे मेरिटची मेरिटच्या गुणवत्ता गुणवत्तेची",
  "lek ladki yojana": "लेक लाडकी योजना|लेक लाडकी योजनेसाठी|लेक लाडकी योजनेचे",
  "lek ladki": "लेक लाडकी|लेक लाडकीसाठी|लेक लाडकीचे|लेक लाडकीची",
  vayoshree: "वयोश्री",
  mukhyamantri: "मुख्यमंत्री",
  "savitribai phule": "सावित्रीबाई फुले|सावित्रीबाई फुले यांच्या",
  balsangopan: "बालसंगोपन",
  "rajarshri chhatrapati shahu maharaj merit scholarship": "राजर्षी छत्रपती शाहू महाराज गुणवत्ता शिष्यवृत्ती|राजर्षी छत्रपती शाहू महाराज गुणवत्ता शिष्यवृत्तीसाठी",
  "shahu maharaj": "शाहू महाराज|शाहू महाराजांची",
  "panjabrao deshmukh": "पंजाबराव देशमुख|पंजाबराव देशमुखांच्या",
  dr: "डॉ डॉक्टर",
  hostel: "वसतिगृह छात्रावास हॉस्टेल",
  maintenance: "निर्वाह देखभाल",
  allowance: "भत्ता भत्ते भत्त्याची",
  "technical education": "तंत्र शिक्षण|तंत्रशिक्षण|तकनीकी शिक्षा",
  "medical education": "वैद्यकीय शिक्षण|चिकित्सा शिक्षा",
  "higher education": "उच्च शिक्षण|उच्च शिक्षा",
  "animal husbandry": "पशुसंवर्धन पशुपालन",
  agriculture: "कृषी कृषि",
  "post matric": "पोस्ट मॅट्रिक|पोस्ट मैट्रिक|मॅट्रिकोत्तर|मॅट्रिकनंतरची",
  "pre matric": "प्री मॅट्रिक|प्री मैट्रिक|मॅट्रिकपूर्व",
  obc: "ओबीसी", vjnt: "व्हीजेएनटी वीजेएनटी", sbc: "एसबीसी", sebc: "एसईबीसी",
  tuition: "शिक्षणशुल्क ट्यूशन",
  fees: "शुल्क फीस फी",
  minority: "अल्पसंख्याक अल्पसंख्यक",
  tribal: "आदिवासी जनजातीय",
  "sewing machine": "शिलाई मशीन|सिलाई मशीन|शिवणयंत्र",
  subsidy: "सबसिडी सब्सिडी",
  solar: "सौर सोलर",
  sports: "क्रीडा खेल",
  fisheries: "मत्स्यव्यवसाय मत्स्यपालन",
  "financial assistance": "आर्थिक मदत|आर्थिक सहायता|अर्थसहाय्य",
  girls: "मुली मुलींसाठी लड़कियों लड़कियां छात्राओं ladkiyon mulinsathi",
  women: "महिला महिलांसाठी महिलाओं mahilaon",
  college: "महाविद्यालय महाविद्यालयीन महाविद्यालयात कॉलेज कॉलेजमध्ये कॉलेजच्या कॉलेजमधील कॉलेजसाठी",
  school: "शाळा शालेय शाळेतील शाळेत स्कूल स्कूली विद्यालय",
  farmer: "शेतकरी शेतकऱ्यांना शेतकऱ्यांसाठी शेतकऱ्यांचे किसान किसानों shetkari shetkaryansathi kisan kisano kisanon",
  pensioner: "पेन्शन पेन्शनधारक पेन्शनधारकांसाठी पेंशन पेंशनभोगी पेंशनरों निवृत्तीवेतन",
  "senior citizens": "ज्येष्ठ नागरिक|ज्येष्ठ नागरिकांसाठी|वरिष्ठ नागरिक|वरिष्ठ नागरिकों",
  divyang: "दिव्यांग दिव्यांगांसाठी दिव्यांगजन दिव्यांगजनों दिव्यांगों अपंग",
  documents: "प्रमाण कागद कागदपत्र कागदपत्रं कागदपत्रे कागदपत्रांची दस्तावेज दस्तावेज़ दस्तावेजों दस्तावेज़ों दस्तावेजे कागजात डॉक्युमेंट्स kagadpatre kagadpatra kagadpatr dastavej dastavez documents",
  eligibility: "पात्रता पात्र पात्रतेचे पात्रतेसाठी पात्रतेच्या पात्रतेची योग्यता निकष शर्ती अटी अर्हता नियम patrata patra yogyata",
  "income limit": "उत्पन्न मर्यादा|उत्पन्नाची मर्यादा|आय सीमा|आय की सीमा",
  benefits: "paisa paise कितने लाभ फायदे फायदा रक्कम राशि पैसे अनुदान लाभांची किती कितना कितनी labh laabh fayde fayda rakkam rakam kitna kitni kiti",
  renewal: "नूतनीकरण नुतनीकरण नवीनीकरण नूतनीकरणासाठी नूतनीकरणाची नवीकरण रिन्यूअल nutanikaran navinikaran",
  deadline: "मुदत संपली|मुदत संपली आहे|last day to apply|last date to apply|application deadline|application closing date|applications still open|applications open|still accepting applications|can i still apply|when can i apply|when is the last day|apply deadline|अर्ज कधीपर्यंत|आवेदन कब तक|अर्जाची शेवटची तारीख|आवेदन की आखिरी तिथि|अर्जाची अंतिम तारीख|अर्ज करण्याची शेवटची तारीख|आवेदन की अंतिम तिथि|आवेदन की आखिरी तारीख|अंतिम तारीख|शेवटची तारीख|अंतिम दिनांक|अंतिम तिथि|आखिरी तारीख|आख़िरी तारीख|कब तक|कधीपर्यंत|मुदत|last date|antim tarikh|shevatchi tarikh|kab tak",
  "who can apply": "कोण अर्ज करू शकतो|कोण अर्ज करू शकते|कोण अर्ज करू शकतात|कौन आवेदन कर सकता है|कौन आवेदन कर सकते हैं",
  apply: "अर्ज अर्जासाठी अर्जाची अर्जाचा आवेदन अप्लाई प्रक्रिया arj aavedan avedan",
  scholarship: "शिष्यवृत्ती शिष्यवृत्त्या शिष्यवृत्तीसाठी शिष्यवृत्तीची शिष्यवृत्तीचे शिष्यवृत्तीच्या शिष्यवृत्तीवर शिष्यवृत्तीचा शिष्यवृत्तीला शिष्यवृत्तीबद्दल छात्रवृत्ति छात्रवृत्तियाँ स्कॉलरशिप स्कॉलरशिपसाठी shishyavrutti shishyavritti chhatravritti",
  scheme: "योजना योजनांसाठी योजनेत योजनेबद्दल योजनेची योजनेचे योजनेसाठी योजनाएं योजनाएँ योजनाओं yojna yojana",
  student: "विद्यार्थी विद्यार्थ्यांना विद्यार्थ्यांसाठी विद्यार्थ्यांची विद्यार्थिनी छात्र छात्रों छात्रोंके vidyarthi vidyarthyansathi",
  "": "द्या देना kaunse lagenge milega यासाठी याची याचे या त्यासाठी त्याची त्याचे कोणतं किन मी मला माझ्यासाठी यादी कोणती कोणते कोणत्या कोणता काय कसा कशी कसे कधी कुठे कशा कोण कुणाला कोणकोणत्या कोणकोणती कोणकोणते आहे आहेत आहेका का आणि याबद्दल माहिती सांगा बद्दल साठी लागतात लागतील लागते हवे लागेल आवश्यक लागणार असतील लागणारी हवी करायचा करावी करावे करावा करू शकतो शकते शकतात मिळेल मिळते मिळतील मिळतो मिळतात येते उपलब्ध असतात महाराष्ट्र महाराष्ट्रातील सरकारी च्या ची चे चा मध्ये एक की मैं मुझे मेरा मेरी मेरे का के लिए को में पर क्या कौन कौनसी कौनसे सी से सा हैं है हूँ हूं और चाहिए जरूरी ज़रूरी लगते लगता बता बताएं चाहिए कैसे करें करना मिलेंगे मिलती मिलता मिलते मिलेगा सकती सकता सकते कर बारे जानकारी बताओ कब mi mala konti konte kay aahe ahe ahet aahet sathi lagtat lagtil kase kasa karaycha karu sang sanga milte miltat chi cha che chya ke liye mujhe kya kaun kon se si hai hain chahiye kaise kare karen milta milti lagte batao ka ki ko mein aur",
};

// A single word list uses spaces. Multi-word aliases are separated by pipes.
const phrases = new Map();
for (const [canonical, variants] of Object.entries(groups)) {
  for (const alias of variants.split(variants.includes("|") ? "|" : " ")) {
    phrases.set(alias.normalize("NFKC"), canonical);
  }
}
const longest = Math.max(...Array.from(phrases.keys(), phrase => phrase.split(" ").length));

/** @param {string} text */
export function normalizeAliases(text) {
  const words = text.split(" ");
  const result = [];
  for (let i = 0; i < words.length;) {
    let length = Math.min(longest, words.length - i);
    while (length > 1 && !phrases.has(words.slice(i, i + length).join(" "))) length--;
    const phrase = words.slice(i, i + length).join(" ");
    const token = phrases.get(phrase) ?? phrase;
    if (token) result.push(token);
    i += length;
  }
  return result.join(" ");
}
