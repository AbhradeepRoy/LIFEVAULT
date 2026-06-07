import React, { useState } from "react";
import { MedicationReminder } from "../types";
import { translations, SupportedLanguage } from "../data/translations";
import { 
  Sparkles, 
  Trash2, 
  Plus, 
  Clock, 
  Pill, 
  AlertCircle, 
  CheckCircle,
  Activity,
  Calendar,
  HeartPulse,
  Hourglass,
  BellRing
} from "lucide-react";
import { playAlertChime } from "../utils/audioAlert";

interface DraftMedicine {
  medicationName: string;
  timeToHave: string; // e.g., "08:15", "morning empty-stomach", "after lunch"
  durationMode: "days" | "rest_of_life";
  durationDays: number;
}

interface MedicalSchedulerProps {
  onAddReminders: (newReminders: MedicationReminder[]) => void;
  lang?: SupportedLanguage;
  theme?: "dark" | "light";
}

export default function MedicalScheduler({ onAddReminders, lang = "en", theme = "dark" }: MedicalSchedulerProps) {
  const [drafts, setDrafts] = useState<DraftMedicine[]>([
    { medicationName: "", timeToHave: "08:00", durationMode: "days", durationDays: 7 }
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const t = translations[lang];
  const isDark = theme === "dark";

  // Dynamic CSS Theme Mappers
  const isDarkClass = isDark;
  const cardClass = isDark ? "bg-zinc-900 border-zinc-800 text-zinc-100 shadow-md" : "bg-white border-zinc-200 text-slate-900 shadow-sm";
  const rowClass = isDark ? "bg-zinc-950/45 border-zinc-850" : "bg-slate-50/50 border-zinc-200/60";
  const inputClass = isDark 
    ? "bg-zinc-950 border-zinc-805 text-zinc-100 placeholder-zinc-700" 
    : "bg-white border-zinc-300 text-slate-900 placeholder-slate-400";
  const textTitleClass = isDark ? "text-zinc-100" : "text-slate-900";
  const textDescClass = isDark ? "text-zinc-400" : "text-slate-600";
  const selectClass = isDark ? "bg-zinc-950 text-zinc-200 border-zinc-800" : "bg-white text-slate-800 border-zinc-300 shadow-xs";

  const handleAddRow = () => {
    setDrafts([
      ...drafts,
      { medicationName: "", timeToHave: "08:00", durationMode: "days", durationDays: 7 }
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (drafts.length === 1) return;
    setDrafts(drafts.filter((_, idx) => idx !== index));
  };

  const handleUpdateField = <K extends keyof DraftMedicine>(
    index: number,
    field: K,
    value: DraftMedicine[K]
  ) => {
    const updated = [...drafts];
    updated[index][field] = value;
    setDrafts(updated);
  };

  const isFormValid = drafts.every(d => d.medicationName.trim().length > 0 && d.timeToHave.trim().length > 0);

  const handleBuildAIAlarms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) {
      setErrorMessage(lang === "hi" ? "कृपया सभी दवाओं के नाम भरें।" : "Please enter the name for all drafted medicine rows.");
      return;
    }

    setIsGenerating(true);
    setErrorMessage("");
    setSuccessCount(null);

    // Format the inputs to fit the server's expected payload
    const payload = drafts.map(d => ({
      medicationName: d.medicationName,
      timeToHave: d.timeToHave,
      duration: d.durationMode === "rest_of_life" ? "Continuous (for the rest of life)" : `${d.durationDays} days`
    }));

    try {
      const response = await fetch("/api/generate-manual-alarms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ 
          medicines: payload,
          deviceTime: new Date().toString()
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to make call with AI scheduler service.");
      }

      const parsedJSON = await response.json();

      if (parsedJSON.reminders && parsedJSON.reminders.length > 0) {
        const converted: MedicationReminder[] = parsedJSON.reminders.map((r: any, idx: number) => ({
          id: `reminder-manual-${Date.now()}-${idx}`,
          medicationName: r.medicationName,
          dosage: r.dosage || "1 Tablet",
          timing: r.timing || "General",
          hour: typeof r.hour === "number" ? r.hour : 12,
          minute: typeof r.minute === "number" ? r.minute : 0,
          frequency: r.frequency || "Once daily",
          additionalNotes: r.additionalNotes,
          isEnabled: true
        }));

        onAddReminders(converted);
        setSuccessCount(converted.length);
        // Reset form
        setDrafts([{ medicationName: "", timeToHave: "08:00", durationMode: "days", durationDays: 7 }]);
      } else {
        setErrorMessage("AI completed the process, but returned an empty set of reminder schedules.");
      }
    } catch (err: any) {
      console.error("AI Medication Generator error:", err);
      setErrorMessage(err.message || "Failed to communicate with AI Assistant. Verify server connection.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div id="manual-medical-scheduler" className={`rounded-2xl border p-6 space-y-6 transition ${cardClass}`}>
      
      {/* Header section with styling matching the selected aesthetic */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
            <HeartPulse className="h-5.5 w-5.5 text-emerald-400" />
          </div>
          <div>
            <h3 className={`font-bold text-sm font-sans tracking-tight ${textTitleClass}`}>
              {t.prescScheduler}
            </h3>
            <p className={`text-xs font-sans mt-0.5 ${textDescClass}`}>
              {t.prescSchedulerSub}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Audio Chime Demonstration Trigger */}
          <button
            type="button"
            onClick={playAlertChime}
            className="text-[10px] text-zinc-100 hover:text-white bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 px-3 py-1.5 rounded-lg font-mono flex items-center gap-1.5 uppercase tracking-wider cursor-pointer shadow-xs"
            title="Vibrate and ring a test reminder alarm chime"
          >
            <BellRing className="h-3 w-3 inline" /> Vibe & Alarm Test
          </button>
          
          <span className={`text-[10px] font-mono px-2.5 py-1.5 rounded-lg uppercase tracking-wider border ${isDark ? 'text-zinc-400 bg-zinc-950 border-zinc-800' : 'text-slate-600 bg-slate-100 border-slate-200'}`}>
            💡 Dr. Intelligent AI
          </span>
        </div>
      </div>

      <form onSubmit={handleBuildAIAlarms} className="space-y-4">
        
        {/* Dynamic Medicines Rows Stack */}
        <div className="space-y-3">
          {drafts.map((row, index) => (
            <div 
              key={index} 
              className={`grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl border relative group transition-all ${rowClass}`}
            >
              {/* Row Count Index badge */}
              <div className={`absolute -top-2.5 -left-2.5 h-6 w-6 rounded-full text-[10px] font-bold font-mono flex items-center justify-center border ${isDark ? 'bg-zinc-800 border-zinc-700 text-zinc-400' : 'bg-white border-zinc-300 text-slate-500 shadow-xs'}`}>
                {index + 1}
              </div>

              {/* Medicine Name */}
              <div className="md:col-span-4 space-y-1.5">
                <label className="block text-[9px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest font-mono">
                  {t.medName}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-400 pointer-events-none">
                    <Pill className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder={t.medNamePlaceholder}
                    value={row.medicationName}
                    onChange={(e) => handleUpdateField(index, "medicationName", e.target.value)}
                    className={`pl-9 block w-full text-xs rounded-lg py-2.5 border focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-sans font-medium ${inputClass}`}
                  />
                </div>
              </div>

              {/* Time to Have */}
              <div className="md:col-span-3 space-y-1.5">
                <label className="block text-[9px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest font-mono">
                  {t.timeOfHaving}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-400 pointer-events-none">
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder={t.timeOfHavingPlaceholder}
                    value={row.timeToHave}
                    onChange={(e) => handleUpdateField(index, "timeToHave", e.target.value)}
                    className={`pl-9 block w-full text-xs rounded-lg py-2.5 border focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-sans font-medium ${inputClass}`}
                  />
                </div>
              </div>

              {/* Duration Segment */}
              <div className="md:col-span-4 space-y-1.5">
                <label className="block text-[9px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest font-mono">
                  {t.treatmentDuration}
                </label>
                <div className="flex gap-2">
                  {/* Select Mode */}
                  <select
                    value={row.durationMode}
                    onChange={(e) => handleUpdateField(index, "durationMode", e.target.value as "days" | "rest_of_life")}
                    className={`text-xs rounded-lg py-2.5 font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium px-2 shrink-0 border ${selectClass}`}
                  >
                    <option value="days">{t.daysUpto}</option>
                    <option value="rest_of_life">{t.restOfLife}</option>
                  </select>

                  {/* Quantity of Days Input */}
                  {row.durationMode === "days" ? (
                    <div className="relative flex-1">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-zinc-400 pointer-events-none">
                        <Hourglass className="h-3 w-3" />
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        required
                        placeholder="days"
                        value={row.durationDays}
                        onChange={(e) => handleUpdateField(index, "durationDays", parseInt(e.target.value) || 1)}
                        className={`pl-8 block w-full text-xs rounded-lg py-2 border focus:outline-hidden focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 font-mono text-center font-bold ${inputClass}`}
                      />
                    </div>
                  ) : (
                    <div className={`flex-1 rounded-lg border px-2 flex items-center justify-center border-dashed text-[10px] font-bold font-mono tracking-wider ${isDark ? 'border-zinc-800 bg-emerald-500/5 text-emerald-400' : 'border-zinc-200 bg-emerald-500/5 text-emerald-600'}`}>
                      {t.lifetimeTherapy}
                    </div>
                  )}
                </div>
              </div>

              {/* Row deletion button */}
              <div className="md:col-span-1 flex items-end justify-end pb-1">
                <button
                  type="button"
                  disabled={drafts.length === 1}
                  onClick={() => handleRemoveRow(index)}
                  className={`p-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer ${isDark ? 'text-zinc-500 hover:text-red-400 hover:bg-neutral-800' : 'text-slate-400 hover:text-red-500 hover:bg-slate-100'}`}
                  title="Remove prescription item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Action toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={handleAddRow}
            className={`text-xs font-semibold font-mono flex items-center gap-1.5 transition cursor-pointer border px-3.5 py-2.5 rounded-xl shadow-xs ${isDark ? 'border-zinc-800 bg-zinc-950 text-emerald-400 hover:text-emerald-300' : 'border-zinc-200 bg-white text-emerald-600 hover:bg-slate-50'}`}
          >
            <Plus className="h-3.5 w-3.5" /> {t.addAnotherMed}
          </button>

          <button
            type="submit"
            disabled={isGenerating || !isFormValid}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold font-mono flex items-center justify-center gap-2 transition shadow-md cursor-pointer ${
              isGenerating || !isFormValid
                ? "bg-zinc-800 dark:bg-zinc-800 text-zinc-650 cursor-not-allowed border dark:border-zinc-850"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {isGenerating ? (
              <>
                <span className="animate-spin h-3.5 w-3.5 border-2 border-white/40 border-t-white rounded-full" />
                {lang === "hi" ? "एआई कैलक्यूलेट कर रहा है..." : "Calibrating alerts..."}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-white" />
                {t.generateAlarmsAI}
              </>
            )}
          </button>
        </div>
      </form>

      {/* Success / Error UI feedback toasts */}
      {errorMessage && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2.5 text-red-400 text-xs font-sans">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successCount !== null && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl flex items-start gap-2.5 text-emerald-600 dark:text-emerald-300 text-xs font-sans">
          <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-emerald-550" />
          <div>
            <p className="font-bold">Alarms Configured Successfully!</p>
            <p className={`${textDescClass} text-[11px] mt-0.5`}>
              The AI assistant successfully calibrated and enabled <strong className="text-emerald-600 dark:text-emerald-400">{successCount}</strong> alarm reminders on your interactive medical timeline.
            </p>
          </div>
        </div>
      )}

      {/* Embedded processing step guide */}
      {isGenerating && (
        <div className={`p-4 border rounded-xl space-y-2 ${isDark ? 'bg-zinc-950/60 border-zinc-850' : 'bg-slate-100/60 border-slate-250'}`}>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-450 font-sans flex items-center gap-1.5 animate-pulse">
            <Activity className="h-4 w-4 text-emerald-500" /> Live AI Engine Steps:
          </p>
          <ul className={`text-[11px] font-sans space-y-1.5 list-disc list-inside leading-relaxed ${textDescClass}`}>
            <li>Synthesizing manually registered chemical compounds and dosages</li>
            <li>Mapping intake times (e.g. Morning, After dinner) into standardized 24-hr timestamps</li>
            <li>Structuring instructions based on therapy durations (including lifetime preservation guides)</li>
            <li>Injecting automated chronobiology safety logs into active reminder database...</li>
          </ul>
        </div>
      )}

    </div>
  );
}
