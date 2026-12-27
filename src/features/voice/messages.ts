import type { Locale } from "@/components/ui/language-switcher";

export function voiceMessages(locale: Locale) {
  const t = (en: string, mr: string, hi: string) => ({ en, mr, hi })[locale];
  return {
    speak: t("Speak", "बोला", "बोलें"),
    stop: t("Stop", "थांबवा", "रोकें"),
    cancel: t("Cancel", "रद्द करा", "रद्द करें"),
    device: {
      en: t("Use device voice in English", "डिव्हाइसवर इंग्रजीत ऐका", "डिवाइस पर अंग्रेज़ी में सुनें"),
      mr: t("Use device voice in Marathi", "डिव्हाइसवर मराठीत ऐका", "डिवाइस पर मराठी में सुनें"),
      hi: t("Use device voice in Hindi", "डिव्हाइसवर हिंदीत ऐका", "डिवाइस पर हिंदी में सुनें"),
    },
    tryDevice: t("Playback failed. Try a device voice below the answer.", "आवाज चालला नाही. उत्तराखालील डिव्हाइसचा आवाज वापरून पाहा.", "ऑडियो नहीं चला। जवाब के नीचे डिवाइस की आवाज़ आज़माएँ।"),
    noVoice: t("No matching device voice available. You can read the answer above.", "योग्य आवाज उपलब्ध नाही. वरील उत्तर वाचा.", "इस भाषा की आवाज़ उपलब्ध नहीं है। ऊपर दिया गया जवाब पढ़ें।"),
    silent: t("No speech detected. Try again or type your question.", "आवाज ऐकू आला नाही. पुन्हा बोला किंवा प्रश्न लिहा.", "आवाज़ सुनाई नहीं दी। फिर से बोलें या सवाल लिखें।"),
    read: t("Read aloud", "ऐका", "सुनें"),
    readOriginal: t("Read original in English", "मूळ मजकूर इंग्रजीत ऐका", "मूल पाठ अंग्रेज़ी में सुनें"),
    loading: t("Preparing audio…", "आवाज तयार होत आहे…", "ऑडियो तैयार हो रहा है…"),
    permission: t("Waiting for microphone access…", "मायक्रोफोनच्या परवानगीची प्रतीक्षा आहे…", "माइक्रोफ़ोन की अनुमति का इंतज़ार है…"),
    recording: t("Listening · 20 seconds max", "ऐकत आहे · कमाल २० सेकंद", "सुन रहे हैं · अधिकतम २० सेकंड"),
    ready: t("Send this recording to Sarvam?", "हे रेकॉर्डिंग Sarvam कडे पाठवायचे?", "यह रिकॉर्डिंग Sarvam को भेजें?"),
    transcribe: t("Transcribe", "मजकूर मिळवा", "लिखित रूप पाएँ"),
    transcribing: t("Transcribing…", "मजकूर तयार होत आहे…", "आवाज़ को शब्दों में बदल रहे हैं…"),
    denied: t("Access denied. Check browser permissions.", "ब्राउझरच्या परवानग्या तपासा.", "ब्राउज़र की अनुमतियाँ जाँचें।"),
    unsupported: t("Recording needs a supported browser and a secure connection.", "रेकॉर्डिंगसाठी समर्थित ब्राउझर आणि सुरक्षित जोडणी आवश्यक आहे.", "रिकॉर्डिंग के लिए समर्थित ब्राउज़र और सुरक्षित कनेक्शन चाहिए।"),
    failed: t("Voice is unavailable. You can still type.", "आवाजाची सुविधा उपलब्ध नाही. प्रश्न लिहा.", "आवाज़ की सुविधा उपलब्ध नहीं है। सवाल लिखें।"),
    unclear: t("Try a shorter, clear recording or type your question.", "थोडक्यात स्पष्ट बोला किंवा प्रश्न लिहा.", "संक्षेप में साफ़ बोलें या सवाल लिखें।"),
    review: t("Check the transcript before sending.", "पाठवण्यापूर्वी मजकूर तपासा.", "भेजने से पहले शब्द जाँच लें।"),
    expired: t("Audio expired. Ask again to refresh it.", "ऐकण्यासाठी प्रश्न पुन्हा विचारा.", "सुनने के लिए सवाल दोबारा पूछें।"),
    limit: t("Voice limit reached. Try again later.", "आवाज वापराची मर्यादा संपली. नंतर प्रयत्न करा.", "आवाज़ की सीमा पूरी हुई। बाद में कोशिश करें।"),
    disabled: t("Voice is not configured.", "आवाजाची सुविधा सुरू नाही.", "आवाज़ की सुविधा चालू नहीं है।"),
    privacy: t("Sarvam processes voice clips and read-aloud text.", "आवाज आणि वाचायचा मजकूर Sarvam कडे पाठवला जातो.", "ऑडियो और पढ़ा जाने वाला पाठ Sarvam को भेजा जाता है।"),
  };
}
