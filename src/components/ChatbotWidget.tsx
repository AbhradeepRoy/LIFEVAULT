import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Bot, User, CornerDownLeft } from "lucide-react";
import { SupportedLanguage } from "../data/translations";
import { DocumentRecord } from "../types";

interface ChatbotWidgetProps {
  lang: SupportedLanguage;
  documents: DocumentRecord[];
  theme: "light" | "dark";
}

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: Date;
}

const chatTranslations: Record<SupportedLanguage, {
  title: string;
  placeholder: string;
  send: string;
  close: string;
  initMsg: string;
  typing: string;
  askHint: string;
}> = {
  en: {
    title: "LifeVault AI Companion",
    placeholder: "Ask about stashed documents, passports, medicines...",
    send: "Send",
    close: "Close",
    initMsg: "Hello! I am your LifeVault AI Companion. I can read, analyze, and answer queries regarding any credentials, ID proofs, or medical prescriptions you have deposited inside your vault. How can I help you today?",
    typing: "Analyzing vault records...",
    askHint: "Try: 'Where is my passport?' or 'What did the doctor prescribe?'"
  },
  hi: {
    title: "लाइफवॉल्ट एआई सहायक",
    placeholder: "सुरक्षित दस्तावेजों या दवाओं के बारे में पूछें...",
    send: "भेजें",
    close: "बंद करें",
    initMsg: "नमस्ते! मैं आपका लाइफवॉल्ट एआई साथी हूँ। मैं आपके द्वारा रिपोजिटरी में जमा किए गए किसी भी दस्तावेज, आईडी प्रूफ या डॉक्टर के पर्चे का विश्लेषण कर सकता हूँ और आपके सवालों के जवाब दे सकता हूँ। आज मैं आपकी क्या सहायता कर सकता हूँ?",
    typing: "रिकॉर्ड का विश्लेषण कर रहा है...",
    askHint: "पूछें: 'मेरा ड्राइविंग लाइसेंस कहाँ है?'"
  },
  bn: {
    title: "লাইফভল্ট এআই অ্যাসিস্ট্যান্ট",
    placeholder: "নথিপত্র বা ওষুধ সম্পর্কে জিজ্ঞাসা করুন...",
    send: "পাঠান",
    close: "বন্ধ করুন",
    initMsg: "নমস্কার! আমি আপনার লাইফভল্ট এআই সহকারী। আপনার জমা করা পরিচয়পত্র, প্রশংসাপত্র বা প্রেসক্রিপশনগুলি বিশদ বিশ্লেষণ করে আমি আপনাকে সাহায্য করতে পারি। আজ আপনাকে কীভাবে সাহায্য করতে পারি?",
    typing: "রেকর্ড বিশ্লেষণ করা হচ্ছে...",
    askHint: "বলুন: 'আমার শিক্ষাগত নথিগুলি কোথায়?'"
  },
  ta: {
    title: "லைஃப்வால்ட் AI உதவியாளர்",
    placeholder: "ஆவணங்கள் அல்லது மருந்துகள் பற்றி கேளுங்கள்...",
    send: "அனுப்பு",
    close: "மூடு",
    initMsg: "வணக்கம்! நான் உங்கள் லைஃப்வால்ட் AI உதவியாளர். நீங்கள் சேமித்து வைத்துள்ள அடையாள அட்டைகள், சான்றிதழ்கள் அல்லது மருத்துவச் சீட்டுகள் பற்றிய விவரங்களை ஆராய்ந்து அவற்றைப் பற்றிய கேள்விகளுக்கு என்னால் பதிலளிக்க முடியும். இன்று உங்களுக்கு நான் எவ்வாறு உதவ முடியும்?",
    typing: "பதிவுகளை ஆய்வு செய்கிறது...",
    askHint: "கேளுங்கள்: 'எனது ஆதார் கார்டு எங்கே உள்ளது?'"
  },
  te: {
    title: "లైఫ్‌వాల్ట్ AI సహాయకుడు",
    placeholder: "పత్రాలు లేదా మందుల గురించి అడగండి...",
    send: "పంపించు",
    close: "మూసివేయి",
    initMsg: "నమస్తే! నేను మీ లైఫ్‌వాల్ట్ AI సహాయకుడిని. మీ వాల్ట్‌లో భద్రపరిచిన గుర్తింపు పత్రాలు, సర్టిఫికేట్లు లేదా మెడికల్ ప్రిస్క్రిప్షన్‌లను చదివి వాటికి సంబంధించిన సందేహాలను నేను నివృత్తి చేయగలను. నేడు మీకు ఎలా సహాయపడగలను?",
    typing: "రికార్డులను విశ్లేషిస్తోంది...",
    askHint: "అడగండి: 'నా ఇన్సూరెన్స్ డాక్యుమెంట్ ఎక్కడ ఉంది?'"
  },
  mr: {
    title: "लाइफवॉल्ट एआय सहाय्यक",
    placeholder: "कागदपत्रे किंवा औषधांबद्दल विचार करा...",
    send: "पाठवा",
    close: "बंद करा",
    initMsg: "नमस्कार! मी तुमचा लाइफवॉल्ट एआय सोबती आहे. तुम्ही तुमच्या व्हॉल्टमध्ये जमा केलेले कोणतेही कागदपत्र, ओळखपत्र किंवा डॉक्टरांचे प्रिस्क्रिप्शन वाचून मी तुमच्या सर्व प्रश्नांची उत्तरे देऊ शकतो. आज मी तुम्हाला कशी मदत करू शकतो?",
    typing: "फायलींचे विश्लेषण करत आहे...",
    askHint: "विचारा: 'माझे दहावीचे प्रमाणपत्र कुठे आहे?'"
  },
  gu: {
    title: "લાઇફવોલ્ટ AI સહાયક",
    placeholder: "દસ્તાવેજો અથવા દવાઓ વિશે પૂછો...",
    send: "મોકલો",
    close: "બંધ કરો",
    initMsg: "નમસ્તે! હું તમારો લાઇફવોલ્ટ AI સાથી છું. તમારા વૉલ્ટમાં સુરક્ષિત રીતે રાખવામાં આવેલા કોઈપણ આઈડી કાર્ડ, ડિഗ്രી સર્ટિફિકેટ વગેરેનું વિશ્લેષણ કરી હું તમારા પ્રશ્નોના ઉત્તર આપી શકું છું. આજે હું તમારી શું સહાય કરી શકું?",
    typing: "વિશ્લેષણ ચાલુ છે...",
    askHint: "પૂછો: 'મારું પાન કાર્ડ ક્યાં છે?'"
  },
  kn: {
    title: "ಲೈಫ್‌ವಾಲ್ಟ್ AI ಸಹಾಯಕ",
    placeholder: "ದಾಖಲೆಗಳು ಅಥವಾ ಔಷಧಿಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
    send: "ಕಳುಹಿಸಿ",
    close: "ಮುಚ್ಚಿ",
    initMsg: "ನಮಸ್ತೆ! ನಾನು ನಿಮ್ಮ ಲೈಫ್‌ವಾಲ್ಟ್ AI ಸಹಾಯಕ. ನಿಮ್ಮ ವಾಲ್ಟ್‌ನಲ್ಲಿ ಜಮೆಯಾಗಿರುವ ಯಾವುದೇ ಸವಲತ್ತುಗಳು, ಐಡಿಗಳು ಅಥವಾ ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳನ್ನು ಓದಿ ಉತ್ತರಿಸಬಲ್ಲೆ. ಇಂದು ನಾನು ನಿಮಗೆ ಯಾವ ರೀತಿಯಲ್ಲಿ ಸಹಾಯ ಮಾಡಲಿ?",
    typing: "ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    askHint: "ಕೇಳಿ: 'ನನ್ನ ಡ್ರೈವಿಂಗ್ ಲೈಸೆನ್ಸ್ ಎಲ್ಲಿದೆ?'"
  },
  ml: {
    title: "ലൈഫ്‌വോൾട്ട് AI സഹായി",
    placeholder: "രേഖകളെക്കുറിച്ചോ മരുന്നുകളെക്കുറിച്ചോ ചോദിക്കുക...",
    send: "അയയ്‌ക്കുക",
    close: "അടയ്ക്കുക",
    initMsg: "ഹലോ! ഞാൻ നിങ്ങളുടെ ലൈഫ്‌വോൾട്ട് AI സഹായിയാണ്. വോൾട്ടിൽ സൂക്ഷിച്ചിരിക്കുന്ന നിങ്ങളുടെ ഐഡി കാർഡുകൾ, സർട്ടിഫിക്കറ്റുകൾ, മെഡിക്കൽ കുറിപ്പടികൾ എന്നിവ പരിശോധിച്ച് അവയെക്കുറിച്ചുള്ള ഏതു ചോദ്യങ്ങൾക്കും എനിക്ക് മറുപടി നൽകാൻ സാധിക്കും. ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കണം?",
    typing: "രേഖകൾ പരിശോധിക്കുന്നു...",
    askHint: "ചോദിക്കുക: 'എന്റെ റേഷൻ കാർഡ് എവിടെയാണ്?'"
  },
  pa: {
    title: "ਲਾਈਫਵਾਲਟ AI ਸਹਾਇਕ",
    placeholder: "ਦਸਤਾਵੇਜ਼ਾਂ ਜਾਂ ਦਵਾਈਆਂ ਬਾਰੇ ਪੁੱਛੋ...",
    send: "ਭੇਜੋ",
    close: "ਬੰਦ ਕਰੋ",
    initMsg: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ ਲਾਈਫਵਾਲਟ AI ਸਹਾਇਕ ਹਾਂ। ਤੁਹਾਡੀ ਤਜਵੀਜ਼, ਆਈਡੀ ਜਾਂ ਹੋਰ ਦਸਤਾਵੇਜ਼ ਜੋ ਤੁਸੀਂ ਜਮ੍ਹਾ ਕੀਤੇ ਹਨ, ਉਹਨਾਂ ਬਾਰੇ ਕਿਸੇ ਵੀ ਪ੍ਰਸ਼ਨ ਦਾ ਉੱਤਰ ਦੇਣ ਵਿੱਚ ਮੈਂ ਸਮਰੱਥ ਹਾਂ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
    typing: "ਫਾਈਲਾਂ ਦੀ ਪੜਤਾਲ ਜਾਰੀ ਹੈ...",
    askHint: "ਪੁੱਛੋ: 'ਮੇਰਾ ਪਾਸਪੋਰਟ ਕਿੱਥੇ ਹੈ?'"
  },
  or: {
    title: "ଲାଇଫଭଲ୍ଟ AI ସହାୟକ",
    placeholder: "ଦସ୍ତାବେଜ କିମ୍ବା ମେଡିସିନ ବିଷୟରେ ପଚାରନ୍ତୁ...",
    send: "ପଠାନ୍ତୁ",
    close: "ବନ୍ଦ କରନ୍ତୁ",
    initMsg: "ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କର ଲାଇଫଭଲ୍ଟ AI ସହଯୋଗୀ | ଆପଣ ସୁରକ୍ଷିତ ରଖିଥିବା କୌଣସି ପରିଚୟ ପତ୍ର କିମ୍ବା ପ୍ରେସକ୍ରିପସନ ବିଷୟରେ ମୁଁ ବିଶ୍ଳେଷଣ କରି ଆପଣଙ୍କ ପ୍ରଶ୍ନର ଉତ୍ତର ଦେଇପାରିବି | କୁହନ୍ତୁ ଆଜି ମୁଁ ଆପڻଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିବି?",
    typing: "ତଥ୍ୟ ସମୀକ୍ଷା ଚାଲିଛି...",
    askHint: "ପଚାରନ୍ତୁ: 'ମୋର ମେଡିସିନ୍ ପତ୍ର କେଉଁଠି ଅଛି?'"
  },
  ur: {
    title: "لائف والٹ AI اسسٹنٹ",
    placeholder: "دستاویزات یا ادویات کے بارے میں پوچھیں...",
    send: "بھیجیں",
    close: "بند کریں",
    initMsg: "ہیلو! میں آپ کا لائف والٹ AI اسسٹنٹ ہوں۔ میں آپ کی محفوظ کردہ دستاویزات، اسناد یا طبی نسخوں کا تجزیہ کر کے آپ کے سوالات کا جواب دے سکتا ہوں۔ آج میں آپ کی کیا مدد کر سکتا ہوں؟",
    typing: "تجزیہ کیا جا رہا ہے...",
    askHint: "پوچھیں: 'میਰਾ شناختی کارڈ کہاں ہے؟'"
  }
};

export default function ChatbotWidget({ lang, documents, theme }: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasNewBadge, setHasNewBadge] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isDark = theme === "dark";
  const tr = chatTranslations[lang] || chatTranslations["en"];

  // Initialize with greeting if empty
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          sender: "assistant",
          text: tr.initMsg,
          timestamp: new Date()
        }
      ]);
    }
  }, [lang]);

  // Scroll to bottom whenever messages list grows
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const queryText = inputValue.trim();
    if (!queryText) return;

    // Clear user input
    setInputValue("");

    // Add user message to stack
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text: queryText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: queryText,
          documents: documents,
          preferredLanguage: lang,
          chatHistory: messages.slice(-8).map(m => ({
            sender: m.sender,
            text: m.text
          }))
        })
      });

      if (!response.ok) {
        throw new Error("Failed to reach server API.");
      }

      const data = await response.json();
      const assistantText = data.reply || "No reply processed.";

      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: "assistant",
          text: assistantText,
          timestamp: new Date()
        }
      ]);
    } catch (error: any) {
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: "assistant",
          text: "I experienced difficulty connecting with my document index modules. Please confirm your internet connection and try querying again.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleToggle = () => {
    setIsOpen(!isOpen);
    setHasNewBadge(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans text-left">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={handleToggle}
          id="btn-chatbot-float-trigger"
          className="relative h-14 w-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border border-emerald-400/30 group"
          title={tr.title}
        >
          {hasNewBadge && (
            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-pink-500 text-[9px] font-bold text-white items-center justify-center">1</span>
            </span>
          )}
          <MessageSquare className="h-6 w-6 group-hover:rotate-6 transition-transform" />
        </button>
      )}

      {/* Expanded Chat Applet */}
      {isOpen && (
        <div 
          id="chatbot-expanded-container"
          className={`w-92 sm:w-100 h-132 sm:h-144 rounded-2xl shadow-2xl border flex flex-col overflow-hidden transition-all duration-300 animate-fade-in ${
            isDark 
              ? "bg-zinc-950 border-zinc-800 text-zinc-100" 
              : "bg-white border-slate-200 text-slate-850"
          }`}
        >
          {/* Header Segment */}
          <div className="p-4 bg-emerald-600 dark:bg-emerald-700/90 text-white flex items-center justify-between shadow-md border-b border-emerald-500/20">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                <Bot className="h-5 w-5 text-emerald-100 animate-pulse" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-sans tracking-wide">{tr.title}</h3>
                <span className="text-[9px] font-semibold text-emerald-100 bg-emerald-500/30 px-1.5 py-0.2 rounded font-mono">
                  ● ONLINE COUNSEL
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition text-xs font-semibold cursor-pointer flex items-center gap-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Guidelines / Help Prompt in Chat Context */}
          <div className={`p-2.5 text-[9.5px] border-b text-center tracking-wide font-sans ${isDark ? "bg-zinc-900/40 border-zinc-900 text-zinc-400" : "bg-slate-50 border-slate-100 text-slate-600"}`}>
            💡 {tr.askHint}
          </div>

          {/* Messages Stream Segment */}
          <div 
            className={`flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin ${
              isDark ? "bg-zinc-950/20" : "bg-slate-50/40"
            }`}
          >
            {messages.map((m) => {
              const isAssis = m.sender === "assistant";
              return (
                <div 
                  key={m.id} 
                  className={`flex gap-2.5 items-start max-w-[85%] ${
                    isAssis ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right"
                  }`}
                >
                  <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border mt-0.5 ${
                    isAssis 
                      ? (isDark ? "bg-zinc-900 border-zinc-800 text-emerald-400" : "bg-slate-100 border-slate-200 text-emerald-600") 
                      : "bg-emerald-600 border-emerald-500 text-white"
                  }`}>
                    {isAssis ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  </div>

                  <div className="space-y-1">
                    <div className={`p-3 rounded-2xl text-xs leading-relaxed font-sans ${
                      isAssis 
                        ? (isDark ? "bg-zinc-900/80 border border-zinc-850 text-zinc-200 rounded-tl-none" : "bg-white border border-slate-150 text-slate-800 rounded-tl-none shadow-xs") 
                        : "bg-emerald-600 text-white rounded-tr-none"
                    }`}>
                      {m.text}
                    </div>
                    <span className="text-[8px] font-mono text-zinc-500 px-1">
                      {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex gap-2.5 items-start max-w-[80%] mr-auto text-left animate-pulse">
                <div className={`h-7 w-7 rounded-full flex items-center justify-center border ${isDark ? "bg-zinc-900 border-zinc-800 text-emerald-400" : "bg-slate-100 border-slate-200 text-emerald-600"}`}>
                  <Bot className="h-4 w-4" />
                </div>
                <div className="space-y-1.5">
                  <div className={`p-3 rounded-2xl rounded-tl-none text-xs ${isDark ? "bg-zinc-900/50 border border-zinc-850 text-zinc-400" : "bg-slate-50 border border-slate-150 text-slate-500"}`}>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="flex h-1.5 w-1.5 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                      </span>
                      {tr.typing}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Form Action Panel */}
          <form 
            onSubmit={handleSend}
            className={`p-3 border-t flex items-center gap-2 ${
              isDark ? "bg-zinc-900/30 border-zinc-850" : "bg-white border-slate-150"
            }`}
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={tr.placeholder}
              className={`flex-1 min-w-0 py-2.5 px-3.5 rounded-xl text-xs font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 ${
                isDark 
                  ? "bg-zinc-950 border-zinc-800 text-zinc-200 placeholder-zinc-500" 
                  : "bg-slate-50 border-slate-250 text-slate-800 placeholder-slate-400 shadow-2xs"
              }`}
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              id="btn-chatbot-send-msg"
              className="h-9 w-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs border border-emerald-500/25 shrink-0"
              title={tr.send}
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
