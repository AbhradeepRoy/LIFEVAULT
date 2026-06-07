import React, { useState, useEffect } from "react";
import { DocumentRecord, MedicationReminder, AdherenceLog } from "../types";
import { translations, SupportedLanguage } from "../data/translations";
import { 
  Sparkles, 
  Clock, 
  Check, 
  Trash2, 
  AlertCircle, 
  Pill, 
  Activity, 
  Flame, 
  BellRing, 
  FileText, 
  CheckCircle,
  Stethoscope,
  HeartPulse
} from "lucide-react";

interface RemindersDashboardProps {
  uploadedDocuments: DocumentRecord[];
  reminders: MedicationReminder[];
  onAddReminders: (newReminders: MedicationReminder[]) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onClearAllReminders: () => void;
  lang?: SupportedLanguage;
  theme?: "dark" | "light";
}

export default function RemindersDashboard({
  uploadedDocuments,
  reminders,
  onAddReminders,
  onToggleReminder,
  onDeleteReminder,
  onClearAllReminders,
  lang = "en",
  theme = "dark"
}: RemindersDashboardProps) {
  // Prescription selection state
  const [selectedDocId, setSelectedDocId] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisResultSummary, setAnalysisResultSummary] = useState<any | null>(null);

  // Adherence tracking
  const [adherenceLogs, setAdherenceLogs] = useState<AdherenceLog[]>([]);
  const [currentDateStr, setCurrentDateStr] = useState("");

  const t = translations[lang];
  const isDark = theme === "dark";

  // Dynamic Theme Colors
  const cardClass = isDark ? "bg-zinc-900 border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-slate-900 shadow-xs";
  const subCardClass = isDark ? "bg-zinc-950/45 border-zinc-850" : "bg-slate-50 border-zinc-200/60";
  const selectClass = isDark ? "bg-zinc-950 text-zinc-200 border-zinc-800" : "bg-white text-slate-800 border-zinc-300 shadow-xs";
  const textTitleClass = isDark ? "text-zinc-105" : "text-slate-900";
  const textDescClass = isDark ? "text-zinc-400" : "text-slate-650";
  const borderClass = isDark ? "border-zinc-850" : "border-zinc-200";

  const refreshAdherenceLogs = () => {
    // Read existing logs from localStorage
    const savedLogs = localStorage.getItem("cabinet_adherence_logs");
    if (savedLogs) {
      try {
        setAdherenceLogs(JSON.parse(savedLogs));
      } catch (err) {
        console.error(err);
      }
    } else {
      setAdherenceLogs([]);
    }
  };

  useEffect(() => {
    // Generate date string YYYY-MM-DD
    const today = new Date();
    const YYYY = today.getFullYear();
    const MM = String(today.getMonth() + 1).padStart(2, "0");
    const DD = String(today.getDate()).padStart(2, "0");
    const dateStr = `${YYYY}-${MM}-${DD}`;
    setCurrentDateStr(dateStr);

    refreshAdherenceLogs();

    // Listen to local triggers
    const handleLocalUpdate = () => {
      refreshAdherenceLogs();
    };
    window.addEventListener("local-adherence-update", handleLocalUpdate);
    window.addEventListener("storage", handleLocalUpdate);
    return () => {
      window.removeEventListener("local-adherence-update", handleLocalUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
    };
  }, []);

  // Filter prescription documents
  const prescriptionDocs = uploadedDocuments.filter(
    (doc) => doc.mainCategory === "medical" && doc.subcategory === "prescription"
  );

  // Parse prescription trigger
  const handleAnalyzePrescription = async () => {
    if (!selectedDocId) {
      setAnalysisError(lang === "hi" ? "कृपया पहले अपलोड किया गया पर्चा चुनें।" : "Please select an uploaded prescription report first.");
      return;
    }

    setAnalysisError("");
    setIsAnalyzing(true);
    setAnalysisResultSummary(null);

    const docToParse = uploadedDocuments.find(d => d.id === selectedDocId);
    if (!docToParse) {
      setAnalysisError("Selected document could not be loaded.");
      setIsAnalyzing(false);
      return;
    }

    try {
      const response = await fetch("/api/analyze-prescription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          docName: docToParse.title,
          fileType: docToParse.fileType,
          base64Data: docToParse.base64Data ? docToParse.base64Data.split(",")[1] : null,
          textData: docToParse.notes || "",
          deviceTime: new Date().toString()
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to process document with Gemini AI");
      }

      const parsedJSON = await response.json();
      setAnalysisResultSummary(parsedJSON);

      if (parsedJSON.reminders && parsedJSON.reminders.length > 0) {
        // Convert parsed alarms to MedicationReminder array
        const convertedReminders: MedicationReminder[] = parsedJSON.reminders.map((r: any, idx: number) => ({
          id: `reminder-${Date.now()}-${idx}`,
          medicationName: r.medicationName,
          dosage: r.dosage,
          timing: r.timing,
          hour: typeof r.hour === "number" ? r.hour : 12,
          minute: typeof r.minute === "number" ? r.minute : 0,
          frequency: r.frequency || "Once daily",
          additionalNotes: r.additionalNotes,
          prescriptionDocId: selectedDocId,
          isEnabled: true
        }));

        onAddReminders(convertedReminders);
      } else {
        setAnalysisError("AI read the document successfully, but couldn't detect active medication/syrups schedule prescriptions.");
      }
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "Could not complete prescription scanning. Verify server connection.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Log medication adherence
  const handleMarkDoseTaken = (reminderId: string, medicationName: string) => {
    const today = new Date();
    const timeTaken = `${String(today.getHours()).padStart(2, "0")}:${String(today.getMinutes()).padStart(2, "0")}`;

    const newLog: AdherenceLog = {
      dateStr: currentDateStr,
      reminderId,
      medicationName,
      timeTaken,
      isTaken: true
    };

    const updated = [
      ...adherenceLogs.filter(log => !(log.dateStr === currentDateStr && log.reminderId === reminderId)),
      newLog
    ];

    setAdherenceLogs(updated);
    localStorage.setItem("cabinet_adherence_logs", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("local-adherence-update"));
  };

  const handleMarkDoseUntaken = (reminderId: string) => {
    const updated = adherenceLogs.filter(
      log => !(log.dateStr === currentDateStr && log.reminderId === reminderId)
    );
    setAdherenceLogs(updated);
    localStorage.setItem("cabinet_adherence_logs", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("local-adherence-update"));
  };

  // Calculate adherence performance
  const todaysLogs = adherenceLogs.filter(log => log.dateStr === currentDateStr && log.isTaken);
  const enabledReminders = reminders.filter(r => r.isEnabled);
  const adherenceRate = enabledReminders.length > 0 
    ? Math.round((todaysLogs.length / enabledReminders.length) * 100) 
    : 0;

  // Streak calculator
  const calculateStreak = () => {
    let streak = 0;
    const tempDate = new Date();
    
    while (true) {
      const Y = tempDate.getFullYear();
      const M = String(tempDate.getMonth() + 1).padStart(2, "0");
      const D = String(tempDate.getDate()).padStart(2, "0");
      const checkStr = `${Y}-${M}-${D}`;
      
      const dayLogs = adherenceLogs.filter(log => log.dateStr === checkStr && log.isTaken);
      const dayGoalsCount = reminders.length; // baseline
      
      if (dayGoalsCount > 0 && dayLogs.length > 0) {
        streak++;
        tempDate.setDate(tempDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const streakValue = calculateStreak();

  return (
    <div className="space-y-6">
      {/* Upper Grid: AI Analysis Loader & Adherence Stats Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Span: AI Scanning Trigger */}
        <div className={`rounded-2xl border p-6 space-y-4 md:col-span-2 transition ${cardClass}`}>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h3 className={`font-bold text-sm font-sans tracking-tight ${textTitleClass}`}>
                AI Smart Prescription Reader
              </h3>
              <p className={`text-xs font-sans mt-0.5 ${textDescClass}`}>
                Select your clinical prescriptions or medical files, and let AI read medications to design smart reminders.
              </p>
            </div>
          </div>

          {prescriptionDocs.length === 0 ? (
            <div className={`border border-dashed rounded-xl p-6 text-center space-y-2 ${isDark ? 'border-zinc-800 bg-zinc-950/40' : 'border-zinc-200 bg-slate-50'}`}>
              <FileText className="h-8 w-8 text-zinc-400 mx-auto" />
              <p className={`text-xs font-semibold ${isDark ? 'text-zinc-300' : 'text-slate-800'}`}>No Prescriptions Uploaded Yet</p>
              <p className={`text-[11px] max-w-xs mx-auto leading-relaxed ${textDescClass}`}>
                First head to the <strong className="text-emerald-500">Medical Section</strong> in your locker and deposit a <strong className="text-emerald-500 font-sans">clinical prescription</strong> PDF or Image.
              </p>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  aria-label="Select Uploaded Prescription"
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className={`flex-1 text-xs rounded-xl py-2.5 px-3 border font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-semibold ${selectClass}`}
                >
                  <option value="">-- {t.scannedPrescription} --</option>
                  {prescriptionDocs.map((doc) => (
                    <option key={doc.id} value={doc.id} className={isDark ? "bg-zinc-950 text-white" : "bg-white text-slate-850"}>
                      📁 {doc.title} ({doc.fileName})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={isAnalyzing || !selectedDocId}
                  onClick={handleAnalyzePrescription}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                    isAnalyzing || !selectedDocId
                      ? "bg-zinc-800 text-zinc-650 cursor-not-allowed border"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {isAnalyzing ? (
                    <>
                      <span className="animate-spin h-3.5 w-3.5 border-2 border-white/40 border-t-white rounded-full" />
                      Analyzing PDF/Image...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Read with Gemini AI
                    </>
                  )}
                </button>
              </div>

              {analysisError && (
                <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2 text-red-400 text-xs font-sans">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
                  <span>{analysisError}</span>
                </div>
              )}

              {/* Loader feedback messages */}
              {isAnalyzing && (
                <div className={`p-4 border rounded-xl space-y-2 ${isDark ? 'bg-zinc-950/60 border-zinc-850' : 'bg-slate-50 border-slate-200'}`}>
                  <p className="text-xs font-medium text-emerald-555 font-sans flex items-center gap-1.5 animate-pulse">
                    <Stethoscope className="h-4 w-4 text-emerald-500 animate-pulse" /> Process Steps:
                  </p>
                  <ul className={`text-[11px] font-sans space-y-1.5 list-disc list-inside leading-relaxed ${textDescClass}`}>
                    <li>Parsing prescription ink margins using multimodal <strong className="text-emerald-500">Gemini Clinical Agent</strong></li>
                    <li>Structuring tablet labels, syrup frequencies, and dosage logs</li>
                    <li>Deducing secure 24-hr timing intervals for reminder scheduling...</li>
                  </ul>
                </div>
              )}

              {/* Gemini clinical diagnostic summary card */}
              {analysisResultSummary && (
                <div className={`border p-4 rounded-xl space-y-3 ${isDark ? 'bg-emerald-500/5 border-emerald-500/15' : 'bg-emerald-50/50 border-emerald-200'}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1.5">
                      <CheckCircle className="h-4 w-4 text-emerald-505" /> AI Document Read Complete
                    </span>
                    <span className="text-[10px] text-zinc-550 font-mono">
                      Date: {analysisResultSummary.date || "Not Specified"}
                    </span>
                  </div>

                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs border-t pt-3 ${isDark ? 'text-zinc-350 border-zinc-850' : 'text-slate-700 border-slate-200'}`}>
                    {analysisResultSummary.doctorName && (
                      <p className="font-sans">
                        <b className="font-semibold text-zinc-400 dark:text-zinc-500">Doctor:</b> {analysisResultSummary.doctorName}
                      </p>
                    )}
                    {analysisResultSummary.clinicName && (
                      <p className="font-sans">
                        <b className="font-semibold text-zinc-400 dark:text-zinc-500">Clinic:</b> {analysisResultSummary.clinicName}
                      </p>
                    )}
                    {analysisResultSummary.diagnosis && (
                      <p className={`col-span-1 sm:col-span-2 font-sans text-xs leading-relaxed italic p-2.5 rounded-lg border ${isDark ? 'bg-zinc-950/45 border-zinc-850 text-zinc-300' : 'bg-white border-zinc-200 text-slate-800'}`}>
                        <b className="text-zinc-400 dark:text-zinc-500 not-italic uppercase font-mono text-[9px] tracking-wider block mb-1">Indications / Notes</b> {analysisResultSummary.diagnosis}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Span: Daily Health Statistics */}
        <div className={`rounded-2xl border p-6 flex flex-col justify-between space-y-4 transition ${cardClass}`}>
          <h4 className={`font-bold text-xs uppercase tracking-widest font-mono flex items-center gap-1.5 ${isDark ? 'text-zinc-300' : 'text-slate-850'}`}>
            <Activity className="h-4 w-4 text-emerald-500 animate-pulse" /> Vault Health Indexes
          </h4>

          <div className="space-y-4 py-2">
            {/* Adherence Rate */}
            <div className={`p-4 rounded-2xl border ${isDark ? 'bg-zinc-950/45 border-zinc-850/60' : 'bg-slate-50 border-slate-200 shadow-2xs'}`}>
              <span className={`text-[10px] font-bold uppercase font-mono tracking-wider ${isDark ? 'text-zinc-500' : 'text-slate-700'}`}>
                {t.adherenceRate}
              </span>
              <p className={`text-3xl font-extrabold mt-1 font-mono ${adherenceRate > 70 ? "text-emerald-555" : adherenceRate > 30 ? "text-amber-500" : "text-zinc-400"}`}>
                {adherenceRate}%
              </p>
              <div className="w-full bg-zinc-800 dark:bg-zinc-800/40 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${adherenceRate > 70 ? "bg-emerald-500" : adherenceRate > 30 ? "bg-amber-500" : "bg-zinc-400"}`} 
                  style={{ width: `${adherenceRate}%` }} 
                />
              </div>
            </div>

            {/* Streak Counter */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-orange-500/5 rounded-xl border border-orange-500/20">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-500 fill-current" />
                <span className="text-xs font-semibold text-orange-655 font-sans">
                  {t.medStreak}
                </span>
              </div>
              <span className="text-sm font-bold text-orange-500 font-mono">
                {streakValue} {streakValue === 1 ? t.streakDay : t.streakDays}
              </span>
            </div>
          </div>

          <p className={`text-[10px] text-center font-sans tracking-wide leading-normal ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}>
            {t.takeOnTimeDesc}
          </p>
        </div>
      </div>

      {/* Medication Timeline List */}
      <div className={`rounded-2xl border shadow-xs overflow-hidden transition ${cardClass}`}>
        <div className={`p-5 border-b flex items-center justify-between ${isDark ? 'border-zinc-850 bg-zinc-950/30' : 'border-zinc-200 bg-slate-50'}`}>
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-zinc-400" />
            <h3 className={`font-bold text-sm font-sans tracking-tight ${textTitleClass}`}>
              {t.timelineTitle}
            </h3>
            <span className={`border text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono ${isDark ? 'bg-zinc-800 border-zinc-700 text-zinc-300' : 'bg-slate-200 border-slate-355 text-slate-800'}`}>
              {currentDateStr}
            </span>
          </div>

          {reminders.length > 0 && (
            <button
              onClick={onClearAllReminders}
              className="text-red-500 hover:text-red-400 text-xs font-semibold font-mono flex items-center gap-1 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          )}
        </div>

        {reminders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="h-12 w-12 rounded-full border flex items-center justify-center text-zinc-400 mx-auto bg-slate-50 dark:bg-zinc-950/80 border-slate-200 dark:border-zinc-850">
              <Pill className="h-6 w-6" />
            </div>
            <p className={`text-xs font-bold ${textTitleClass}`}>{t.noMedSet}</p>
            <p className={`text-xs max-w-sm mx-auto font-sans leading-relaxed ${textDescClass}`}>
              {t.noMedDesc}
            </p>
          </div>
        ) : (
          <div className={`divide-y ${isDark ? 'divide-zinc-800/80 bg-zinc-950/10' : 'divide-zinc-150 bg-white'}`}>
            {/* Sort reminders by hour of take */}
            {[...reminders]
              .sort((a, b) => {
                if (a.hour !== b.hour) return a.hour - b.hour;
                return (a.minute ?? 0) - (b.minute ?? 0);
              })
              .map((reminder) => {
                const minuteFormatted = String(reminder.minute ?? 0).padStart(2, "0");
                const hourFormatted = reminder.hour === 0 
                  ? `12:${minuteFormatted} AM` 
                  : reminder.hour === 12 
                  ? `12:${minuteFormatted} PM` 
                  : reminder.hour > 12 
                  ? `${reminder.hour - 12}:${minuteFormatted} PM` 
                  : `${reminder.hour}:${minuteFormatted} AM`;

                const isLogTaken = adherenceLogs.some(
                  log => log.dateStr === currentDateStr && log.reminderId === reminder.id && log.isTaken
                );

                return (
                  <div 
                    key={reminder.id} 
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                      isLogTaken 
                        ? isDark ? "bg-zinc-950/45 opacity-70" : "bg-emerald-50/20 opacity-70"
                        : reminder.isEnabled 
                        ? "hover:bg-slate-50 dark:hover:bg-zinc-90 w/40" 
                        : "opacity-45 bg-zinc-950/20"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 leading-tight">
                      <div className={`h-9 w-9 rounded-xl flex items-center justify-center border shrink-0 ${
                        isLogTaken 
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : isDark ? "bg-zinc-950 text-zinc-400 border-zinc-800" : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}>
                        <Pill className="h-4.5 w-4.5" />
                      </div>

                      <div className="space-y-1 text-left">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`font-bold text-xs font-sans ${isLogTaken ? "line-through text-zinc-500 font-medium" : textTitleClass}`}>
                            {reminder.medicationName}
                          </h4>
                          <span className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded border ${isDark ? 'text-zinc-400 bg-zinc-950 border-zinc-800' : 'text-slate-600 bg-slate-100 border-slate-250 font-semibold'}`}>
                            {reminder.dosage}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-zinc-550 font-sans flex-wrap">
                          <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <Clock className="h-3 w-3 text-zinc-400" />
                            {hourFormatted} ({reminder.timing})
                          </span>
                          <span>•</span>
                          <span>{reminder.frequency}</span>
                        </div>

                        {reminder.additionalNotes && (
                          <p className={`text-[11px] border px-2 py-0.5 rounded font-sans italic max-w-md ${isDark ? 'text-zinc-350 bg-zinc-950/30 border-zinc-850' : 'text-slate-700 bg-slate-50 border-slate-250 shadow-2xs'}`}>
                            💡 {reminder.additionalNotes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 self-end sm:self-center">
                      {/* Check off trigger */}
                      {reminder.isEnabled && (
                        isLogTaken ? (
                          <button
                            onClick={() => handleMarkDoseUntaken(reminder.id)}
                            className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/20 font-sans text-[11px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition cursor-pointer"
                          >
                            <Check className="h-3. w-3. stroke-[3]" /> took dose
                          </button>
                        ) : (
                          <button
                            onClick={() => handleMarkDoseTaken(reminder.id, reminder.medicationName)}
                            className={`border font-sans text-[11px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition cursor-pointer ${isDark ? 'bg-zinc-800 hover:bg-zinc-750 border-zinc-700 text-zinc-100' : 'bg-white hover:bg-slate-50 border-zinc-300 text-slate-800 shadow-2xs'}`}
                          >
                            {t.markAsTaken}
                          </button>
                        )
                      )}

                      {/* Power switch Toggle */}
                      <button
                        onClick={() => onToggleReminder(reminder.id)}
                        className={`text-[9px] font-semibold uppercase tracking-wider py-1.5 px-2.5 rounded font-mono border cursor-pointer ${
                          reminder.isEnabled 
                            ? "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200" 
                            : "bg-emerald-500/5 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/10"
                        }`}
                      >
                        {reminder.isEnabled ? "Pause" : "Resume"}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => onDeleteReminder(reminder.id)}
                        className="p-1 px-1.5 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                        title="Delete Schedule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Live Alarm Banner (if any taken pending alarms) */}
      {reminders.some(r => r.isEnabled && !adherenceLogs.some(log => log.dateStr === currentDateStr && log.reminderId === r.id)) && (
        <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 flex items-start gap-3">
          <div className="h-8 w-8 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
            <BellRing className="h-4.5 w-4.5 animate-bounce text-amber-400" />
          </div>
          <div className="text-left">
            <h4 className="text-xs font-bold text-amber-500 font-mono uppercase tracking-wider">
              {t.alarmActive}
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-sans mt-0.5 leading-relaxed">
              {t.alarmDesc}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
