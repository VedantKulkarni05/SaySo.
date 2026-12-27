// Local translations of reviewed rule wording and guide controls.
// Original MahaDBT passages are kept separately and never translated by this module.
/** @param {"en" | "mr" | "hi"} locale */
export function eligibilityMessages(locale) {
  /** @param {string} en @param {string} mr @param {string} hi */
  const t = (en, mr, hi) => ({ en, mr, hi })[locale];
  const comparisons = {
    lt: t("less than", "पेक्षा कमी", "से कम"),
    lte: t("at most", "किंवा त्यापेक्षा कमी", "या उससे कम"),
    eq: t("exactly", "इतकेच", "के बराबर"),
    gte: t("at least", "किंवा त्यापेक्षा जास्त", "या उससे अधिक"),
    gt: t("more than", "पेक्षा जास्त", "से अधिक"),
  };
  return {
    /** @param {string} value @param {keyof typeof comparisons} operator */
    compare: (value, operator) => locale === "en" ? comparisons[operator] + " " + value : value + " " + comparisons[operator],
    /** @param {number[]} values */
    classes: values => t("Class ", "इयत्ता ", "कक्षा ") + values.join(t(" or ", " किंवा ", " या ")),
    /** @param {string} classes */
    classPrompt: classes => t(`Are you studying in ${classes}?`, `तुम्ही ${classes} मध्ये शिकत आहात का?`, `क्या आप ${classes} में पढ़ रहे हैं?`),
    /** @param {string} classes */
    classRule: classes => t(`You must be studying in ${classes}.`, `तुम्ही ${classes} मध्ये शिकत असणे आवश्यक आहे.`, `आपका ${classes} में पढ़ना आवश्यक है।`),
    scoreContexts: {
      class10Percent: t("in Class 10", "इयत्ता 10 वीमध्ये", "कक्षा 10 में"),
      firstAttemptSscPercent: t("on your first SSC attempt", "SSC (दहावी) परीक्षेच्या पहिल्याच प्रयत्नात", "SSC (दसवीं) की परीक्षा के पहले प्रयास में"),
      class11Percent: t("at the end of Class 11", "इयत्ता 11 वीच्या शेवटी", "कक्षा 11 के अंत में"),
    },
    /** @param {string} threshold @param {string} context */
    scorePrompt: (threshold, context) => t(`Did you score ${threshold} ${context}?`, `तुम्हाला ${context} ${threshold} गुण मिळाले का?`, `क्या आपको ${context} ${threshold} अंक मिले?`),
    /** @param {string} threshold @param {string} context @param {boolean} renewal */
    scoreRule: (threshold, context, renewal) => t(
      `${renewal ? "Renewal" : "This scholarship"} requires ${threshold} ${context}.`,
      `${renewal ? "नूतनीकरणासाठी" : "या शिष्यवृत्तीसाठी"} ${context} ${threshold} गुण आवश्यक आहेत.`,
      `${renewal ? "नवीनीकरण के लिए" : "इस छात्रवृत्ति के लिए"} ${context} ${threshold} अंक आवश्यक हैं।`),
    /** @param {string} threshold */
    incomePrompt: threshold => t(`Is your parents’ combined annual income ${threshold}?`, `तुमच्या पालकांचे एकत्रित वार्षिक उत्पन्न ${threshold} आहे का?`, `क्या आपके माता-पिता की संयुक्त वार्षिक आय ${threshold} है?`),
    /** @param {string} threshold */
    incomeRule: threshold => t(`Your parents’ combined annual income must be ${threshold}.`, `तुमच्या पालकांचे एकत्रित वार्षिक उत्पन्न ${threshold} असणे आवश्यक आहे.`, `आपके माता-पिता की संयुक्त वार्षिक आय ${threshold} होनी चाहिए।`),
    physicsOrMathsUndergraduate: {
      prompt: t("Are you pursuing an undergraduate degree in Physics or Mathematics?", "तुम्ही भौतिकशास्त्र किंवा गणित या विषयात पदवीचे शिक्षण घेत आहात का?", "क्या आप भौतिकी या गणित में स्नातक की पढ़ाई कर रहे हैं?"),
      requirement: t("You must be pursuing undergraduate studies in Physics or Mathematics.", "भौतिकशास्त्र किंवा गणित या विषयात पदवीचे शिक्षण घेत असणे आवश्यक आहे.", "भौतिकी या गणित में स्नातक की पढ़ाई करना ज़रूरी है।"),
    },
    stateVidyaniketanClass10: {
      prompt: t("Did you pass Class 10 at a State Government Vidyaniketan?", "तुम्ही राज्य शासकीय विद्यानिकेतनमधून दहावी उत्तीर्ण झालात का?", "क्या आपने राज्य सरकार के विद्यानिकेतन से दसवीं पास की है?"),
      requirement: t("You must have passed Class 10 at a State Government Vidyaniketan.", "राज्य शासकीय विद्यानिकेतनमधून दहावी उत्तीर्ण असणे आवश्यक आहे.", "राज्य सरकार के विद्यानिकेतन से दसवीं पास करना ज़रूरी है।"),
    },
    residentPrompt: t("Are you a Maharashtra resident?", "तुम्ही महाराष्ट्राचे रहिवासी आहात का?", "क्या आप महाराष्ट्र के निवासी हैं?"),
    /** @param {boolean} value */
    residentRule: value => value
      ? t("You must be a Maharashtra resident.", "तुम्ही महाराष्ट्राचे रहिवासी असणे आवश्यक आहे.", "आपका महाराष्ट्र का निवासी होना आवश्यक है।")
      : t("Maharashtra residents are excluded.", "महाराष्ट्रातील रहिवाशांना ही योजना लागू नाही.", "महाराष्ट्र के निवासी इस योजना में शामिल नहीं हैं।"),
    jobPrompt: t("Do you have a part-time or full-time job?", "तुम्ही अर्धवेळ किंवा पूर्णवेळ नोकरी करता का?", "क्या आप अंशकालिक या पूर्णकालिक नौकरी करते हैं?"),
    /** @param {boolean} value */
    jobRule: value => value
      ? t("You must have a part-time or full-time job.", "तुम्ही अर्धवेळ किंवा पूर्णवेळ नोकरी करणे आवश्यक आहे.", "आपकी अंशकालिक या पूर्णकालिक नौकरी होना आवश्यक है।")
      : t("You must not have a part-time or full-time job.", "तुम्ही अर्धवेळ किंवा पूर्णवेळ नोकरी करत नसावे.", "आपको अंशकालिक या पूर्णकालिक नौकरी नहीं करनी चाहिए।"),
    studyPrompt: t("Are you studying in Maharashtra?", "तुम्ही महाराष्ट्रात शिकत आहात का?", "क्या आप महाराष्ट्र में पढ़ रहे हैं?"),
    /** @param {boolean} value */
    studyRule: value => value
      ? t("You must study in Maharashtra.", "तुम्ही महाराष्ट्रात शिकत असणे आवश्यक आहे.", "आपका महाराष्ट्र में पढ़ना आवश्यक है।")
      : t("You must study outside Maharashtra.", "तुम्ही महाराष्ट्राबाहेर शिकत असणे आवश्यक आहे.", "आपका महाराष्ट्र के बाहर पढ़ना आवश्यक है।"),
    renewalQuestion: t("Are you renewing this scholarship?", "तुम्ही या शिष्यवृत्तीचे नूतनीकरण करत आहात का?", "क्या आप इस छात्रवृत्ति का नवीनीकरण कर रहे हैं?"),
    explanations: {
      met: t("Your answer meets this requirement.", "तुमचे उत्तर ही अट पूर्ण करते.", "आपका जवाब यह शर्त पूरी करता है।"),
      "not-met": t("Your answer does not meet this requirement.", "तुमचे उत्तर ही अट पूर्ण करत नाही.", "आपका जवाब यह शर्त पूरी नहीं करता है।"),
      unanswered: t("This question has not been answered.", "या प्रश्नाचे उत्तर दिलेले नाही.", "इस सवाल का जवाब नहीं दिया गया है।"),
      unsure: t("You chose Not sure. Confirm this requirement on MahaDBT.", "तुम्ही माहीत नाही हा पर्याय निवडला. ही अट महाडीबीटीवर तपासा.", "आपने पता नहीं चुना। इस शर्त की पुष्टि MahaDBT पर करें।"),
    },
    summaries: {
      "criteria-not-met": t("At least one checked requirement is not met.", "तपासलेल्या अटींपैकी किमान एक अट पूर्ण झालेली नाही.", "जाँची गई शर्तों में से कम से कम एक पूरी नहीं हुई है।"),
      "needs-verification": t("More information needed. Review the skipped or uncertain answers.", "अधिक माहिती आवश्यक आहे. वगळलेली किंवा अनिश्चित उत्तरे पुन्हा तपासा.", "और जानकारी आवश्यक है। छोड़े गए या अनिश्चित जवाबों की समीक्षा करें।"),
      "official-verification-required": t("Official verification required. Check the unresolved rules on MahaDBT before applying.", "अधिकृत पडताळणी आवश्यक आहे. अर्ज करण्यापूर्वी उर्वरित अस्पष्ट अटी महाडीबीटीवर तपासा.", "आधिकारिक पुष्टि आवश्यक है। आवेदन से पहले अस्पष्ट शर्तें MahaDBT पर जाँचें।"),
      "checked-criteria-met": t("You may be eligible. Confirm the remaining requirements on MahaDBT.", "तुम्ही पात्र असू शकता. उर्वरित अटी महाडीबीटीवर तपासा.", "आप पात्र हो सकते हैं। बाकी शर्तों की पुष्टि MahaDBT पर करें।"),
    },
    notices: {
      "Confirm institutional recognition and merit selection with the department.": t("Confirm institutional recognition and merit selection with the department.", "संस्थेची मान्यता आणि गुणवत्तेनुसार निवड याबाबत विभागाकडे खात्री करा.", "संस्था की मान्यता और मेधा के आधार पर चयन की पुष्टि विभाग से करें।"),
      "Confirm whether 60% in Class 10 is a minimum.": t("Confirm whether 60% in Class 10 is a minimum.", "दहावीचे 60% गुण ही किमान मर्यादा आहे का ते तपासा.", "पुष्टि करें कि दसवीं में 60% अंक न्यूनतम सीमा है या नहीं।"),
      "Class 12 requires at least 60% in Science and more than 60% in Maths and Physics. Confirm how the subject marks are calculated.": t("Class 12 requires at least 60% in Science and more than 60% in Maths and Physics. Confirm how the subject marks are calculated.", "बारावीत विज्ञानात किमान 60% आणि गणित व भौतिकशास्त्रात 60% पेक्षा जास्त गुण आवश्यक आहेत. विषयांचे गुण कसे मोजतात ते तपासा.", "बारहवीं में विज्ञान में कम से कम 60% और गणित व भौतिकी में 60% से अधिक अंक ज़रूरी हैं। विषयों के अंकों की गणना की पुष्टि करें।"),
      "The record says undergraduate students only but also lists Classes 11 and 12. Confirm the eligible study level.": t("The record says undergraduate students only but also lists Classes 11 and 12. Confirm the eligible study level.", "नोंदीत फक्त पदवीचे विद्यार्थी असा उल्लेख आहे, पण इयत्ता 11 वी व 12 वी देखील दिल्या आहेत. पात्र शिक्षण स्तर तपासा.", "रिकॉर्ड में केवल स्नातक के विद्यार्थी लिखा है, लेकिन कक्षा 11 और 12 भी दी गई हैं। पात्र कक्षा की पुष्टि करें।"),
      "The benefit for Classes 11 and 12 needs confirmation.": t("The benefit for Classes 11 and 12 needs confirmation.", "इयत्ता 11 वी व 12 वीच्या लाभाची खात्री करा.", "कक्षा 11 और 12 के लाभ की पुष्टि करें।"),
      "This scholarship is for Scheduled Caste (SC) students. Check this requirement privately.": t("This scholarship is for Scheduled Caste (SC) students. Check this requirement privately.", "ही शिष्यवृत्ती अनुसूचित जातीच्या (SC) विद्यार्थ्यांसाठी आहे. ही अट स्वतः खाजगीपणे तपासा.", "यह छात्रवृत्ति अनुसूचित जाति (SC) के विद्यार्थियों के लिए है। इस शर्त को निजी रूप से स्वयं जाँचें।"),
      "There is no income limit for the Scholarship": t("There is no income limit for the Scholarship", "या शिष्यवृत्तीसाठी उत्पन्नाची मर्यादा नाही.", "इस छात्रवृत्ति के लिए आय की कोई सीमा नहीं है।"),
      "Confirm whether a new application in Class 12 is accepted.": t("Confirm whether a new application in Class 12 is accepted.", "इयत्ता 12 वीमध्ये नवीन अर्ज स्वीकारला जातो का, ते तपासा.", "पुष्टि करें कि कक्षा 12 में नया आवेदन स्वीकार किया जाता है या नहीं।"),
      "Confirm whether marks are inclusive minimums and how other streams are treated.": t("Confirm whether marks are inclusive minimums and how other streams are treated.", "नमूद गुण हे किमान गुण असून त्या मर्यादेइतके गुणही ग्राह्य आहेत का, तसेच इतर शाखांसाठी काय नियम आहेत, ते तपासा.", "पुष्टि करें कि बताए गए अंक न्यूनतम सीमा हैं और बराबर अंक भी मान्य हैं या नहीं, तथा अन्य विषयों पर कौन से नियम लागू होते हैं।"),
      "Confirm postgraduate admission requirements with MahaDBT.": t("Confirm postgraduate admission requirements with MahaDBT.", "पदव्युत्तर प्रवेशाच्या अटी महाडीबीटीवर तपासा.", "स्नातकोत्तर प्रवेश की शर्तों की पुष्टि MahaDBT पर करें।"),
      "Satisfactory progress needs confirmation beyond the marks check.": t("Satisfactory progress needs confirmation beyond the marks check.", "गुणांच्या तपासणीव्यतिरिक्त समाधानकारक शैक्षणिक प्रगतीची अटही तपासा.", "अंकों की जाँच के अलावा संतोषजनक शैक्षणिक प्रगति की शर्त की भी पुष्टि करें।"),
      "Confirm the recognised college and location criteria with MahaDBT.": t("Confirm the recognised college and location criteria with MahaDBT.", "मान्यताप्राप्त महाविद्यालय आणि ठिकाणासंबंधी अटी महाडीबीटीवर तपासा.", "मान्यता प्राप्त कॉलेज और स्थान से जुड़ी शर्तों की पुष्टि MahaDBT पर करें।"),
    },
    options: { yes: t("Yes", "हो", "हाँ"), no: t("No", "नाही", "नहीं"), unsure: t("Not sure", "माहीत नाही", "पता नहीं"), skip: t("Skip", "वगळा", "छोड़ें") },
    skipped: t("Skipped", "वगळले", "छोड़ा गया"),
    verify: t("Verify with MahaDBT", "महाडीबीटीवर तपासा", "MahaDBT पर पुष्टि करें"),
    separate: t("Check separately", "स्वतंत्रपणे तपासा", "अलग से जाँचें"),
    questions: t("Questions", "प्रश्न", "सवाल"),
    results: t("Results", "निकाल", "नतीजे"),
    progress: t("Progress", "प्रगती", "प्रगति"),
    /** @param {number} n @param {number} total */
    questionNumber: (n, total) => t(`Question ${n} of ${total}`, `एकूण ${total} पैकी प्रश्न ${n}`, `कुल ${total} में से सवाल ${n}`),
    yourResults: t("Your results", "तुमचा निकाल", "आपके नतीजे"),
    restart: t("Start over", "पुन्हा सुरू करा", "फिर से शुरू करें"),
    local: t("This guide checks selected requirements. Answers stay on this page and disappear on refresh.", "या मार्गदर्शकात निवडक अटी तपासल्या जातात. उत्तरे याच पृष्ठावर राहतात आणि पृष्ठ रीफ्रेश केल्यावर मिटतात.", "यह मार्गदर्शिका चुनिंदा शर्तें जाँचती है। जवाब इसी पेज पर रहते हैं और पेज रीफ़्रेश करने पर मिट जाते हैं।"),
    renewalNote: t("Renewals include an extra Class 11 marks check and a progress requirement.", "नूतनीकरणासाठी इयत्ता 11 वीच्या गुणांची आणि शैक्षणिक प्रगतीची अतिरिक्त अट आहे.", "नवीनीकरण में कक्षा 11 के अंक और शैक्षणिक प्रगति की अतिरिक्त शर्त है।"),
    back: t("Back", "मागे", "वापस"),
    continue: t("Continue", "पुढे", "आगे बढ़ें"),
    viewResults: t("View results", "निकाल पहा", "नतीजे देखें"),
    review: t("Review your answers", "तुमची उत्तरे तपासा", "अपने जवाबों की समीक्षा करें"),
    edit: t("Edit", "बदला", "बदलें"),
    /** @param {string} prompt */
    editLabel: prompt => t(`Edit answer to “${prompt}”`, `“${prompt}” याचे उत्तर बदला`, `“${prompt}” का जवाब बदलें`),
    yourAnswer: t("Your answer", "तुमचे उत्तर", "आपका जवाब"),
    /** @param {number} met @param {number} unmet @param {number} unresolved */
    counts: (met, unmet, unresolved) => t(`${met} met · ${unmet} unmet · ${unresolved} unanswered or uncertain`, `${met} पूर्ण · ${unmet} अपूर्ण · ${unresolved} अनुत्तरित किंवा अनिश्चित`, `${met} पूरी · ${unmet} अधूरी · ${unresolved} अनुत्तरित या अनिश्चित`),
    renewalPending: t("Renewal status is unknown. Additional rules may apply.", "नूतनीकरणाची स्थिती माहीत नाही. अतिरिक्त अटी लागू असू शकतात.", "नवीनीकरण की स्थिति पता नहीं है। अतिरिक्त शर्तें लागू हो सकती हैं।"),
    renewalUnanswered: t("Confirm whether you are renewing. The renewal requirements haven’t been checked.", "तुम्ही नूतनीकरण करत आहात का ते तपासा. नूतनीकरणाच्या अटी अजून तपासलेल्या नाहीत.", "पुष्टि करें कि आप नवीनीकरण कर रहे हैं या नहीं। नवीनीकरण की शर्तें अभी जाँची नहीं गई हैं।"),
    renewalIncluded: t("Renewal requirements included.", "नूतनीकरणाच्या अटी समाविष्ट केल्या आहेत.", "नवीनीकरण की शर्तें शामिल हैं।"),
    newApplication: t("New application.", "नवीन अर्ज.", "नया आवेदन।"),
    finalDecision: t("The department makes the final decision. Confirm outstanding requirements before applying.", "अंतिम निर्णय संबंधित विभाग घेतो. अर्ज करण्यापूर्वी उर्वरित अटी तपासा.", "अंतिम निर्णय संबंधित विभाग लेता है। आवेदन से पहले बाकी शर्तों की पुष्टि करें।"),
    reviewOrChange: t("Review or change answers", "उत्तरे पहा किंवा बदला", "जवाब देखें या बदलें"),
    sections: {
      eligibility: t("Eligibility", "पात्रता", "पात्रता"),
      benefits: t("Benefits", "लाभ", "लाभ"),
      summary: t("Overview", "थोडक्यात माहिती", "संक्षिप्त जानकारी"),
      renewal: t("Renewal", "नूतनीकरण", "नवीनीकरण"),
    },
    language: t("Choose language", "भाषा निवडा", "भाषा चुनें"),
    heading: t("Check eligibility", "पात्रता तपासा", "पात्रता जाँचें"),
    invalid: t("We couldn’t find that scheme. Choose one below.", "ही योजना सापडली नाही. खालीलपैकी एक योजना निवडा.", "वह योजना नहीं मिली। नीचे दी गई योजनाओं में से एक चुनें।"),
    /** @param {number} count */
    choose: count => t(`Choose one of ${count} college scholarships to check its requirements. Your answers stay on this page.`, `${count} महाविद्यालयीन शिष्यवृत्त्यांपैकी एक निवडून तिच्या अटी तपासा. तुमची उत्तरे याच पृष्ठावर राहतात.`, `शर्तें जाँचने के लिए ${count} कॉलेज छात्रवृत्तियों में से एक चुनें। आपके जवाब इसी पेज पर रहते हैं।`),
    explore: t("Explore all schemes", "सर्व योजना पहा", "सभी योजनाएँ देखें"),
    another: t("Choose another scheme", "दुसरी योजना निवडा", "दूसरी योजना चुनें"),
    guide: t("Eligibility guide", "पात्रता मार्गदर्शक", "पात्रता मार्गदर्शिका"),
    unavailable: t("Guided check unavailable", "मार्गदर्शित तपासणी उपलब्ध नाही", "मार्गदर्शित जाँच उपलब्ध नहीं है"),
    outsidePilot: t("This scheme is outside the pilot. You can still review who can apply.", "या योजनेसाठी सध्या मार्गदर्शित तपासणी उपलब्ध नाही. अधिकृत पात्रता अटी पाहता येतील.", "इस योजना के लिए अभी मार्गदर्शित जाँच उपलब्ध नहीं है। आप आधिकारिक पात्रता शर्तें देख सकते हैं।"),
    official: t("Official guidance", "अधिकृत मार्गदर्शन", "आधिकारिक मार्गदर्शन"),
    source: t("Source", "स्रोत", "स्रोत"),
    retrieved: t("Retrieved", "माहिती घेतल्याची तारीख", "जानकारी प्राप्त करने की तारीख"),
    visit: t("Visit MahaDBT 2.0", "महाडीबीटी 2.0 पहा", "MahaDBT 2.0 देखें"),
    newTab: t("opens in a new tab", "नवीन टॅबमध्ये उघडेल", "नए टैब में खुलेगा"),
    details: t("View scheme details", "योजनेची माहिती पहा", "योजना का विवरण देखें"),
    original: t("Original source text (English)", "मूळ अधिकृत मजकूर (इंग्रजी)", "मूल आधिकारिक पाठ (अंग्रेज़ी)"),
  };
}
