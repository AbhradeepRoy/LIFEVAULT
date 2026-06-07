import React, { useState, useEffect } from "react";
import { UserProfile, DocumentRecord, MedicationReminder, MainCategory, AdherenceLog } from "./types";
import { lockerCategories } from "./data/categories";
import ProfileSetup from "./components/ProfileSetup";
import UploadModal from "./components/UploadModal";
import RemindersDashboard from "./components/RemindersDashboard";
import { translations, SupportedLanguage } from "./data/translations";
import { playAlertChime, startAlertLoop, stopAlertLoop } from "./utils/audioAlert";
import { 
  ShieldCheck, 
  Search, 
  Plus, 
  Trash2, 
  Clock, 
  Lock, 
  Eye, 
  EyeOff, 
  CreditCard as CreditCardIcon, 
  User, 
  Calendar, 
  Heart, 
  FileText, 
  Sparkles, 
  Activity, 
  ChevronRight, 
  Users, 
  Pill, 
  FileUser, 
  GraduationCap, 
  Award, 
  Paperclip, 
  CheckCircle, 
  Briefcase 
} from "lucide-react";
import MedicalScheduler from "./components/MedicalScheduler";
import DocumentViewerModal from "./components/DocumentViewerModal";
import ChatbotWidget from "./components/ChatbotWidget";

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<MainCategory | "all" | "assistant">("all");
  
  // Theme and Translation States
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("cabinet_theme") as "dark" | "light") || "dark";
  });
  const [lang, setLang] = useState<SupportedLanguage>(() => {
    return (localStorage.getItem("cabinet_lang") as SupportedLanguage) || "en";
  });
  const [activeAlertReminder, setActiveAlertReminder] = useState<MedicationReminder | null>(null);

  // Vault state
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedViewingDoc, setSelectedViewingDoc] = useState<DocumentRecord | null>(null);
  
  // UI sensitive masking triggers
  const [revealedCardSecrets, setRevealedCardSecrets] = useState<string[]>([]); // holds document IDs

  useEffect(() => {
    if (theme === "light") {
      document.body.classList.add("light");
    } else {
      document.body.classList.remove("light");
    }
    localStorage.setItem("cabinet_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("cabinet_lang", lang);
  }, [lang]);

  // Active alarm check effect (runs every 8 seconds checking if current device hour & minute match any untaken medicine)
  useEffect(() => {
    const checkAlarms = () => {
      if (reminders.length === 0) return;
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      const Y = now.getFullYear();
      const M = String(now.getMonth() + 1).padStart(2, "0");
      const D = String(now.getDate()).padStart(2, "0");
      const localDateStr = `${Y}-${M}-${D}`;
      
      // Load current snoozed alarms directly from localStorage to keep values extremely fresh
      let currentSnoozes: Record<string, number> = {};
      try {
        const saved = localStorage.getItem("cabinet_snoozed_reminders");
        currentSnoozes = saved ? JSON.parse(saved) : {};
      } catch (e) {}

      // Look for enabled alerts whose scheduled hour and minute match current device time exactly, OR have an active expired snooze
      const matchingReminders = reminders.filter(r => {
        if (!r.isEnabled) return false;

        const nowMs = Date.now();
        const snoozeUntil = currentSnoozes[r.id];

        // If currently snoozed and the snooze duration has not yet elapsed, skip triggering
        if (snoozeUntil && nowMs < snoozeUntil) {
          return false;
        }

        // If the snooze duration has finished, trigger immediately
        if (snoozeUntil && nowMs >= snoozeUntil) {
          return true;
        }

        const rHour = r.hour;
        const rMin = r.minute ?? 0;
        return currentHour === rHour && currentMinute === rMin;
      });

      if (matchingReminders.length > 0) {
        // Read active logs
        const savedLogs = localStorage.getItem("cabinet_adherence_logs");
        let logs: AdherenceLog[] = [];
        if (savedLogs) {
          try { logs = JSON.parse(savedLogs); } catch (e) {}
        }

        // Find the first matching reminder that has NOT been taken on this local date
        const pendingAlarm = matchingReminders.find(r => {
          return !logs.some(log => log.dateStr === localDateStr && log.reminderId === r.id && log.isTaken);
        });

        if (pendingAlarm) {
          setActiveAlertReminder(pendingAlarm);
        }
      }
    };

    const timer = setInterval(checkAlarms, 8000);
    checkAlarms(); // Instant check
    return () => clearInterval(timer);
  }, [reminders]);

  // Handle repeating beep sound and haptic motor vibration sequences
  useEffect(() => {
    if (activeAlertReminder) {
      startAlertLoop();
    } else {
      stopAlertLoop();
    }
    return () => stopAlertLoop();
  }, [activeAlertReminder]);

  const t = translations[lang];

  useEffect(() => {
    // 1. Load Profile
    const savedProfile = localStorage.getItem("cabinet_holder_profile");
    if (savedProfile) {
      try {
        setProfile(JSON.parse(savedProfile));
      } catch (e) {
        console.error("Failed to parse user profile from local storage:", e);
      }
    }

    // 2. Load Documents
    const savedDocs = localStorage.getItem("cabinet_stashed_docs");
    if (savedDocs) {
      try {
        setDocuments(JSON.parse(savedDocs));
      } catch (e) {
        console.error("Failed to parse documents locker state:", e);
      }
    }

    // 3. Load Reminders
    const savedReminders = localStorage.getItem("cabinet_active_reminders");
    if (savedReminders) {
      try {
        setReminders(JSON.parse(savedReminders));
      } catch (e) {
        console.error("Failed to parse medication reminders state:", e);
      }
    }
  }, []);

  // Sync state modifications to storage
  const handleSaveProfile = (newProfile: UserProfile) => {
    setProfile(newProfile);
    setIsEditingProfile(false);
    localStorage.setItem("cabinet_holder_profile", JSON.stringify(newProfile));
  };

  const handleAddNewDocument = (newDoc: Omit<DocumentRecord, "id" | "uploadedAt">) => {
    const freshRecord: DocumentRecord = {
      ...newDoc,
      id: `doc-${Date.now()}`,
      uploadedAt: new Date().toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    };

    const updated = [...documents, freshRecord];
    setDocuments(updated);
    localStorage.setItem("cabinet_stashed_docs", JSON.stringify(updated));
    setShowUploadModal(false);
    
    // Automatically switch view tab to where document was created
    setActiveTab(newDoc.mainCategory);
  };

  const handleDeleteDocument = (id: string) => {
    if (confirm("Are you sure you want to permanently delete this document from your stashed locker files? This action cannot be undone.")) {
      const updated = documents.filter(doc => doc.id !== id);
      setDocuments(updated);
      localStorage.setItem("cabinet_stashed_docs", JSON.stringify(updated));
    }
  };

  const handleAddReminders = (newAlarms: MedicationReminder[]) => {
    const updated = [...reminders, ...newAlarms];
    setReminders(updated);
    localStorage.setItem("cabinet_active_reminders", JSON.stringify(updated));
    
    // Smoothly focus/scroll into timeline view
    setActiveTab("assistant");
  };

  const handleToggleReminderAlarm = (id: string) => {
    const updated = reminders.map(r => r.id === id ? { ...r, isEnabled: !r.isEnabled } : r);
    setReminders(updated);
    localStorage.setItem("cabinet_active_reminders", JSON.stringify(updated));
  };

  const handleDeleteReminderAlarm = (id: string) => {
    const updated = reminders.filter(r => r.id !== id);
    setReminders(updated);
    localStorage.setItem("cabinet_active_reminders", JSON.stringify(updated));
  };

  const handleClearAllReminders = () => {
    if (confirm("Clear all active medication schedules parsed from AI readers?")) {
      setReminders([]);
      localStorage.removeItem("cabinet_active_reminders");
    }
  };

  const handleDismissActiveAlarm = () => {
    if (activeAlertReminder) {
      const today = new Date();
      const Y = today.getFullYear();
      const M = String(today.getMonth() + 1).padStart(2, "0");
      const D = String(today.getDate()).padStart(2, "0");
      const dateStr = `${Y}-${M}-${D}`;
      const timeTaken = `${String(today.getHours()).padStart(2, "0")}:${String(today.getMinutes()).padStart(2, "0")}`;

      const newLog: AdherenceLog = {
        dateStr,
        reminderId: activeAlertReminder.id,
        medicationName: activeAlertReminder.medicationName,
        timeTaken,
        isTaken: true
      };

      const savedLogs = localStorage.getItem("cabinet_adherence_logs");
      let currentLogs: AdherenceLog[] = [];
      if (savedLogs) {
        try { currentLogs = JSON.parse(savedLogs); } catch (e) {}
      }

      const updated = [
        ...currentLogs.filter(log => !(log.dateStr === dateStr && log.reminderId === activeAlertReminder.id)),
        newLog
      ];

      localStorage.setItem("cabinet_adherence_logs", JSON.stringify(updated));

      // Also clear any active snooze for this medication when dismissed/taken
      try {
        const saved = localStorage.getItem("cabinet_snoozed_reminders");
        const snoozes = saved ? JSON.parse(saved) : {};
        delete snoozes[activeAlertReminder.id];
        localStorage.setItem("cabinet_snoozed_reminders", JSON.stringify(snoozes));
      } catch (e) {}

      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("local-adherence-update"));
      setActiveAlertReminder(null);
    }
  };

  const handleSnoozeActiveAlarm = () => {
    if (activeAlertReminder) {
      try {
        const snoozeTime = Date.now() + 10 * 60 * 1000; // 10 minutes in milliseconds
        const saved = localStorage.getItem("cabinet_snoozed_reminders");
        const snoozes = saved ? JSON.parse(saved) : {};
        snoozes[activeAlertReminder.id] = snoozeTime;
        localStorage.setItem("cabinet_snoozed_reminders", JSON.stringify(snoozes));
      } catch (e) {
        console.error("Failed to set snooze:", e);
      }
      setActiveAlertReminder(null);
    }
  };

  const handleToggleCardSecrets = (docId: string) => {
    if (revealedCardSecrets.includes(docId)) {
      setRevealedCardSecrets(revealedCardSecrets.filter(id => id !== docId));
    } else {
      setRevealedCardSecrets([...revealedCardSecrets, docId]);
    }
  };

  // Filter logic
  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.notes && doc.notes.toLowerCase().includes(searchQuery.toLowerCase()));
      
    // If user is searching, bypass the category tab constraint to find files globally!
    const matchesTab = searchQuery.trim() !== "" || activeTab === "all" || doc.mainCategory === activeTab;
    return matchesSearch && matchesTab;
  });

  // Category Icon Mapper
  const renderCategoryIcon = (categoryCode: string, sizeClass = "h-4 w-4") => {
    switch (categoryCode) {
      case "civil":
        return <FileText className={sizeClass} />;
      case "id_proofs":
        return <User className={sizeClass} />;
      case "financial":
        return <CreditCardIcon className={sizeClass} />;
      case "education":
        return <GraduationCap className={sizeClass} />;
      case "career":
        return <Briefcase className={sizeClass} />;
      case "achievements":
        return <Award className={sizeClass} />;
      case "medical":
        return <Activity className={sizeClass} />;
      default:
        return <Paperclip className={sizeClass} />;
    }
  };

  const isDark = theme === "dark";
  const bgClass = isDark ? "bg-zinc-950 text-zinc-100 selection:bg-emerald-500/30" : "bg-slate-50 text-slate-900 selection:bg-emerald-600/20";
  const headerClass = isDark ? "bg-zinc-950/85 border-zinc-900" : "bg-white/85 border-zinc-200 shadow-xs";
  const cardClass = isDark ? "bg-zinc-900 border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-slate-900 shadow-xs";
  const textTitle = isDark ? "text-white" : "text-slate-900";
  const textMuted = isDark ? "text-zinc-400" : "text-slate-600";
  const textSub = isDark ? "text-zinc-500" : "text-slate-400";
  const borderClass = isDark ? "border-zinc-800" : "border-zinc-200";

  return (
    <div id="cabinet-app-root" className={`min-h-screen transition-colors duration-200 ${bgClass}`}>
      
      {/* Top Main Navigation Bar */}
      <header className={`sticky top-0 backdrop-blur-md border-b z-40 transition-colors duration-200 ${headerClass}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="h-5.5 w-5.5" />
            </div>
            <div>
              <span className={`font-bold text-lg tracking-tight flex items-center gap-1.5 font-sans ${textTitle}`}>
                {t.appName}
              </span>
              <p className={`text-[9px] font-mono tracking-wider uppercase ${textSub}`}>
                {t.subTitle}
              </p>
            </div>
          </div>

          {/* Interactive Translation and Theme Toggles */}
          <div className="flex items-center gap-3">
            {/* Language Picker Dropdown */}
            <div className={`flex items-center gap-1.5 border px-2 py-1 rounded-lg text-xs transition ${isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-300' : 'bg-white border-zinc-200 text-slate-800'}`}>
              <span className="text-zinc-400">🌐</span>
              <select
                aria-label={t.selectLanguage}
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                className="bg-transparent border-none text-xs focus:outline-hidden cursor-pointer"
              >
                <option value="en" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>English</option>
                <option value="hi" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>हिन्दी / Hindi</option>
                <option value="bn" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>বাংলা / Bengali</option>
                <option value="ta" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>தமிழ் / Tamil</option>
                <option value="te" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>తెలుగు / Telugu</option>
                <option value="mr" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>मराठी / Marathi</option>
                <option value="gu" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>ગુજરાતી / Gujarati</option>
                <option value="kn" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>ಕನ್ನಡ / Kannada</option>
                <option value="ml" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>മലയാളം / Malayalam</option>
                <option value="pa" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>ਪੰਜਾਬੀ / Punjabi</option>
                <option value="or" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>ଓଡ଼ିଆ / Odia</option>
                <option value="ur" className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-900"}>اردو / Urdu</option>
              </select>
            </div>

            {/* Quick-toggle Dark / Light Indicator button */}
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              type="button"
              className={`p-1.5 px-2.5 rounded-lg border text-xs flex items-center gap-1.5 transition cursor-pointer ${isDark ? 'bg-zinc-900 border-zinc-800 text-yellow-400 hover:bg-zinc-800' : 'bg-white border-zinc-200 text-indigo-600 hover:bg-slate-50'}`}
              title="Toggle Light or Dark styling theme"
            >
              {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>

            {/* User Profile Info on top header */}
            {profile && (
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className={`text-xs font-bold font-sans flex items-center justify-end gap-1.5 ${isDark ? 'text-zinc-100' : 'text-slate-900'}`}>
                    {profile.name}
                    {profile.isAlive ? (
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" title="Active Account" />
                    ) : (
                      <span className="inline-flex items-center text-[9px] bg-red-500/10 border border-red-500/20 text-red-400 px-1.5 rounded-full font-mono">
                        Deceased (Rep)
                      </span>
                    )}
                  </p>
                  <p className="text-[10px] text-zinc-500 font-mono">{profile.email}</p>
                </div>

                <button
                  onClick={() => setIsEditingProfile(true)}
                  className={`border py-1.5 px-3 rounded-lg text-xs font-semibold font-sans flex items-center gap-1.5 transition cursor-pointer ${isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-100 hover:bg-zinc-850' : 'bg-white border-zinc-200 text-slate-800 hover:bg-slate-50 shadow-xs'}`}
                >
                  <User className="h-3.5 w-3.5 text-zinc-400" /> {t.modifyProfile}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Core Layout Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Scenario 1: Initial user needs to create a profile */}
        {(!profile || isEditingProfile) ? (
          <div className="py-6">
            <ProfileSetup 
              initialProfile={profile} 
              onSave={handleSaveProfile} 
              lang={lang}
            />
            {profile && (
              <div className="text-center mt-4">
                <button
                  onClick={() => setIsEditingProfile(false)}
                  className="text-xs text-blue-600 hover:underline font-semibold font-sans"
                >
                  Return to Locker Dashboard
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Scenario 2: Active stashed cabinet view */
          <div className="space-y-6">
            
            {/* Visual Header Banner */}
            <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 text-zinc-100 relative overflow-hidden shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-500/15 via-zinc-950/20 to-transparent pointer-events-none" />
              
              <div className="space-y-2 z-10">
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-[9px] uppercase font-bold tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">
                    Personalized Vault Space
                  </span>
                  {!profile.isAlive && (
                    <span className="text-[9px] uppercase font-bold tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1 font-mono">
                      <Users className="h-3 w-3" /> Representative Account
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight text-white animate-fade-in">
                  Secure Digital Cabinet
                </h1>
                
                {/* Holder summary info */}
                <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-xs text-zinc-400 font-sans pt-1">
                  <span>Dob: <strong className="text-zinc-200">{profile.dateOfBirth}</strong></span>
                  <span>•</span>
                  <span>Holder: <strong className="text-zinc-200">{profile.name}</strong></span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    🔐 Encrypted Index Store: <strong className="text-emerald-400 font-mono">{documents.length} Docs</strong>
                  </span>
                </div>

                {/* Dead man proof details */}
                {!profile.isAlive && profile.representative && (
                  <div className="mt-4 p-3.5 bg-amber-500/5 border border-amber-500/10 rounded-xl max-w-xl">
                    <p className="text-xs text-amber-400 font-bold font-mono">
                      ⚠️ Representative Management Details:
                    </p>
                    <p className="text-xs text-zinc-400 font-sans mt-1 leading-relaxed">
                      Administered by: <b className="text-zinc-200">{profile.representative.name}</b> ({profile.representative.relationship}) • Proof Certificate: <b className="text-zinc-300 font-mono">{profile.representative.relationProofName || "Attached Image file"}</b>
                    </p>
                  </div>
                )}
              </div>

              {/* Action Hub */}
              <div className="flex flex-wrap gap-2.5 z-10 shrink-0">
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition shadow-md shadow-emerald-900/10 cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Deposit Certificate
                </button>
                <button
                  onClick={() => setActiveTab("assistant")}
                  className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" /> Medical AI Reminders
                </button>
              </div>
            </div>

            {/* Cabinet Category Toolbar */}
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3 ${isDark ? 'border-zinc-800' : 'border-zinc-200'}`}>
              <div className="flex items-center overflow-x-auto gap-1.5 py-1 scrollbar-thin">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold font-sans whitespace-nowrap transition cursor-pointer ${
                    activeTab === "all"
                      ? "bg-emerald-600 text-white shadow-sm font-bold"
                      : isDark ? "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100" : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                  }`}
                >
                  {t.allCabinets} ({documents.length})
                </button>

                {lockerCategories.map(cat => {
                  const catCount = documents.filter(doc => doc.mainCategory === cat.code).length;
                  const localizedLabel = (() => {
                    switch (cat.code) {
                      case "civil": return t.civil;
                      case "id_proofs": return t.idProofs;
                      case "financial": return t.financial;
                      case "education": return t.education;
                      case "career": return t.career;
                      case "achievements": return t.achievements;
                      case "medical": return t.medical;
                      default: return cat.label;
                    }
                  })();
                  return (
                    <button
                      key={cat.code}
                      onClick={() => setActiveTab(cat.code as MainCategory)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold font-sans whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                        activeTab === cat.code
                          ? isDark ? "bg-zinc-850 border border-zinc-700 text-white shadow-sm font-bold" : "bg-slate-200 border border-slate-300 text-slate-900 shadow-xs font-bold"
                          : isDark ? "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {renderCategoryIcon(cat.code, "h-3.5 w-3.5")}
                      {localizedLabel} ({catCount})
                    </button>
                  );
                })}

                <button
                  onClick={() => setActiveTab("assistant")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold font-sans whitespace-nowrap flex items-center gap-1.5 border transition cursor-pointer ${
                    activeTab === "assistant"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-sm animate-pulse"
                      : "text-emerald-600 bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/10"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  {t.medicalAiReminders} ({reminders.length})
                </button>
              </div>

              {/* Quick Search */}
              {activeTab !== "assistant" && (
                <div className="relative w-full sm:w-64">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder={t.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`pl-9 block w-full rounded-xl border py-1.5 text-xs font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 ${isDark ? 'border-zinc-800 text-zinc-200 bg-zinc-900/40 placeholder-zinc-500' : 'border-zinc-300 text-slate-800 bg-white placeholder-slate-400 shadow-xs'}`}
                  />
                </div>
              )}
            </div>

            {/* Section View Router */}
            {activeTab === "assistant" ? (
              <RemindersDashboard
                uploadedDocuments={documents}
                reminders={reminders}
                onAddReminders={handleAddReminders}
                onToggleReminder={handleToggleReminderAlarm}
                onDeleteReminder={handleDeleteReminderAlarm}
                onClearAllReminders={handleClearAllReminders}
                lang={lang}
                theme={theme}
              />
            ) : (
              <div className="space-y-6">
                {activeTab === "medical" && (
                  <div className="mb-8 animate-fade-in">
                    <MedicalScheduler onAddReminders={handleAddReminders} lang={lang} theme={theme} />
                  </div>
                )}

                {/* Grid layout of certificates filtered */}
                {filteredDocs.length === 0 ? (
                  <div className="bg-zinc-900/40 rounded-2xl border border-zinc-800/80 p-12 text-center space-y-4">
                    <div className="h-14 w-14 bg-zinc-900 border border-zinc-850 rounded-full flex items-center justify-center text-zinc-500 mx-auto">
                      {activeTab === "all" ? <Lock className="h-7 w-7" /> : renderCategoryIcon(activeTab, "h-7 w-7")}
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-bold text-zinc-100 text-sm font-sans">{t.noDocFound}</h3>
                      <p className="text-xs text-zinc-500 max-w-sm mx-auto font-sans leading-relaxed">
                        {searchQuery 
                          ? `${t.noDocFound} ("${searchQuery}")`
                          : t.noDocDesc}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 hover:text-white font-sans text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Deposit Certificate
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
                    {filteredDocs.map((doc) => {
                      const isSensitiveRevealed = revealedCardSecrets.includes(doc.id);
                      const isFinancial = doc.mainCategory === "financial";
                      const isMedicine = doc.mainCategory === "medical";
                      const isResume = doc.subcategory === "resume";

                      return (
                        <div 
                          key={doc.id} 
                          className="bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/50 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between group"
                        >
                          {/* Card Upper Segment */}
                          <div className="p-5 space-y-4">
                            
                            {/* Card Category Header */}
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-sans">
                                {renderCategoryIcon(doc.mainCategory, "h-3 w-3 text-emerald-400")}
                                {doc.subcategory.replace("_", " ")}
                              </span>

                              <span className="text-[10px] text-zinc-500 font-mono tracking-wider bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-850">
                                {doc.fileSize}
                              </span>
                            </div>

                            {/* Card Title or Bank Card template */}
                            {isFinancial && doc.metadata?.isCardStored ? (
                              /* Secure Bank Card Visual Blueprint */
                              <div className="relative bg-gradient-to-br from-zinc-950 to-zinc-900 text-white rounded-xl p-4 space-y-4 shadow-md overflow-hidden border border-zinc-800 font-mono text-left w-full h-36">
                                <div className="absolute top-0 right-0 h-28 w-28 bg-[radial-gradient(circle_at_right,_var(--tw-gradient-stops))] from-emerald-500/15 via-transparent to-transparent pointer-events-none" />
                                
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-500 font-mono">
                                    Secure LifeVault Card
                                  </span>
                                  <span className="text-xs italic font-bold text-emerald-500">VISA / DEBIT</span>
                                </div>

                                <div className="text-sm tracking-widest py-1 text-zinc-100 font-bold">
                                  {isSensitiveRevealed 
                                    ? doc.metadata.cardNumber.replace(/(.{4})/g, "$1 ")
                                    : "•••• •••• •••• " + doc.metadata.cardNumber.slice(-4)
                                  }
                                </div>

                                <div className="flex justify-between items-end text-[10px]">
                                  <div>
                                    <span className="text-[8px] text-zinc-500 uppercase font-sans">Cardholder</span>
                                    <p className="truncate max-w-[120px] font-sans font-bold text-zinc-300">
                                      {doc.metadata.cardHolder || "HOLDER NAME"}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-[8px] text-zinc-500 uppercase font-sans">Expires</span>
                                    <p className="text-zinc-300">{doc.metadata.expiryDate || "MM/YY"}</p>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              /* Standard document text detail view */
                              <div className="space-y-1 text-left">
                                <h3 className="font-bold text-zinc-100 text-sm font-sans truncate leading-snug group-hover:text-white" title={doc.title}>
                                  {doc.title}
                                </h3>
                                <p className="text-[10px] text-zinc-500 font-mono">
                                  File: {doc.fileName}
                                </p>
                              </div>
                            )}

                            {/* Remarks / Comments block */}
                            {doc.notes && (
                              <p className="text-xs text-zinc-400 bg-zinc-950/45 p-2.5 rounded-lg border border-zinc-800/60 italic line-clamp-2 leading-relaxed">
                                "{doc.notes}"
                              </p>
                            )}

                            {/* Medical subcategory context indicators */}
                            {isMedicine && doc.subcategory === "prescription" && (
                              <div className="bg-emerald-500/5 border border-emerald-500/10 text-emerald-300 rounded-lg p-2 flex items-center justify-between">
                                <span className="text-[10px] font-bold font-sans flex items-center gap-1.5">
                                  <Sparkles className="h-3 w-3 text-emerald-400 animate-pulse" /> AI Analysis Ready
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("assistant")}
                                  className="text-[10px] font-extrabold font-sans text-emerald-400 underline hover:text-emerald-300 cursor-pointer"
                                >
                                  Run Smart Scan
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Card Interactive Footer Operations */}
                          <div className="bg-zinc-950/50 px-5 py-3.5 border-t border-zinc-800/80 flex items-center justify-between">
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {doc.uploadedAt}
                            </span>

                            <div className="flex items-center gap-2">
                              {/* View / reveal actions */}
                              {isFinancial && doc.metadata?.isCardStored && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleCardSecrets(doc.id)}
                                  className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded text-zinc-300 hover:text-zinc-100 text-[11px] font-semibold font-sans flex items-center gap-1.5 transition cursor-pointer"
                                >
                                  {isSensitiveRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                  {isSensitiveRevealed ? "Hide" : "Reveal"}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setSelectedViewingDoc(doc)}
                                className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 rounded text-zinc-300 hover:text-white text-[11px] font-semibold font-sans flex items-center gap-1 transition cursor-pointer"
                              >
                                View Doc
                              </button>

                              {doc.base64Data ? (
                                <a
                                  href={doc.base64Data}
                                  download={doc.fileName}
                                  className="px-2.5 py-1 bg-zinc-800 border border-zinc-750 hover:bg-zinc-700 rounded text-zinc-305 hover:text-white text-[11px] font-semibold font-sans transition flex items-center gap-1 cursor-pointer"
                                >
                                  Download Asset
                                </a>
                              ) : null}

                              {/* Delete checkpoint */}
                              <button
                                onClick={() => handleDeleteDocument(doc.id)}
                                className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                title="Delete from locker"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Upload document overlay Modal */}
      {showUploadModal && (
        <UploadModal
          onClose={() => setShowUploadModal(false)}
          onSave={handleAddNewDocument}
          preSelectedCategory={activeTab !== "all" && activeTab !== "assistant" ? activeTab : undefined}
          lang={lang}
        />
      )}

      {/* Document Viewer Modal Overlay */}
      {selectedViewingDoc && (
        <DocumentViewerModal
          document={selectedViewingDoc}
          onClose={() => setSelectedViewingDoc(null)}
          lang={lang}
        />
      )}

      {/* 🚨 DR. INTELLIGENT CLINICAL MEDICINE ALARM OVERLAY 🚨 */}
      {activeAlertReminder && (
        <div id="dr-intelligent-alarm-alert-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="max-w-md w-full bg-slate-900 border border-red-500 rounded-3xl p-6 shadow-2xl text-center relative overflow-hidden animate-pulse">
            {/* Pulsing indicator visualizer bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
            
            <div className="mx-auto h-16 w-16 bg-red-950 border border-red-500 rounded-full flex items-center justify-center mb-4">
              <span className="text-2xl">🔔</span>
            </div>
            
            <h3 className="text-lg font-black text-white tracking-widest font-mono uppercase mb-2">
              {t.drIntelligentAlarm}
            </h3>
            
            <p className="text-zinc-300 text-sm mb-4 leading-relaxed">
              {t.drIntelligentMessage}
            </p>
            
            <div className="p-4 rounded-2xl bg-black/40 border border-red-500/20 mb-6 text-left">
              <span className="text-[10px] text-red-400 font-mono tracking-wider uppercase block mb-1">
                Prescribed Remedy Required
              </span>
              <p className="text-lg font-semibold text-white font-sans">
                💊 {activeAlertReminder.medicationName} ({activeAlertReminder.dosage || "1 Dose"})
              </p>
              <div className="flex gap-4 mt-2 text-xs font-mono text-zinc-300">
                <span>⏰ Scheduled: {String(activeAlertReminder.hour).padStart(2, '0')}:{String(activeAlertReminder.minute ?? 0).padStart(2, '0')} Std</span>
                <span>📋 Frequency: {activeAlertReminder.timing}</span>
              </div>
              {activeAlertReminder.additionalNotes && (
                <p className="text-xs italic text-zinc-400 mt-2 border-t border-zinc-855 pt-1.5 leading-relaxed">
                  Note: "{activeAlertReminder.additionalNotes}"
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleDismissActiveAlarm}
                id="btn-dismiss-medicine-alarm"
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 font-bold py-3.5 px-4 rounded-xl shadow-lg transition transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer text-sm font-sans"
              >
                ✓ {t.dismissAlarm}
              </button>
              <button
                onClick={handleSnoozeActiveAlarm}
                id="btn-snooze-medicine-alarm"
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-zinc-100 border border-slate-700 hover:border-zinc-500 font-bold py-3.5 px-4 rounded-xl shadow-lg transition transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer text-sm font-sans"
              >
                ⏰ {t.snoozeAlarm || "Snooze (10 mins)"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Chatbot Companion Widget */}
      <ChatbotWidget
        lang={lang}
        documents={documents}
        theme={theme}
      />
    </div>
  );
}
