import React, { useState } from "react";
import { UserProfile } from "../types";
import { SupportedLanguage, getUITranslation } from "../data/translations";
import { 
  User, 
  Phone, 
  Mail, 
  Calendar, 
  Heart, 
  FileText, 
  ShieldCheck, 
  Users, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react";

interface ProfileSetupProps {
  initialProfile: UserProfile | null;
  onSave: (profile: UserProfile) => void;
  lang: SupportedLanguage;
}

export default function ProfileSetup({ initialProfile, onSave, lang }: ProfileSetupProps) {
  const [name, setName] = useState(initialProfile?.name || "");
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpSentPhone, setOtpSentPhone] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(initialProfile?.isPhoneVerified || false);

  const [email, setEmail] = useState(initialProfile?.email || "");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSentEmail, setOtpSentEmail] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(initialProfile?.isEmailVerified || false);

  const [dob, setDob] = useState(initialProfile?.dateOfBirth || "");
  const [isAlive, setIsAlive] = useState(initialProfile?.isAlive !== false); // default to true

  // Representative state (if deceased)
  const [repName, setRepName] = useState(initialProfile?.representative?.name || "");
  const [repRelationship, setRepRelationship] = useState<UserProfile["representative"]["relationship"]>(
    initialProfile?.representative?.relationship || "Spouse"
  );
  const [repProofName, setRepProofName] = useState(initialProfile?.representative?.relationProofName || "");
  const [repProofBase64, setRepProofBase64] = useState(initialProfile?.representative?.relationProofBase64 || "");

  const [errorMsg, setErrorMsg] = useState("");

  const handlePhoneVerifyTrigger = () => {
    if (!phone || phone.length < 8) {
      setErrorMsg("Please enter a valid phone number.");
      return;
    }
    setErrorMsg("");
    setOtpSentPhone(true);
  };

  const handlePhoneVerifyConfirm = () => {
    if (otpPhone === "1234" || otpPhone === "7777") {
      setIsPhoneVerified(true);
      setOtpSentPhone(false);
      setErrorMsg("");
    } else {
      setErrorMsg("Invalid PIN. Try entering '1234' for quick demonstration.");
    }
  };

  const handleEmailVerifyTrigger = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    setErrorMsg("");
    setOtpSentEmail(true);
  };

  const handleEmailVerifyConfirm = () => {
    if (otpEmail === "5678" || otpEmail === "9999") {
      setIsEmailVerified(true);
      setOtpSentEmail(false);
      setErrorMsg("");
    } else {
      setErrorMsg("Invalid PIN. Try entering '5678' for quick demonstration.");
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setRepProofName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setRepProofBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMsg("Profile Full Name is required.");
      return;
    }
    if (!dob) {
      setErrorMsg("Date of Birth is required.");
      return;
    }
    if (!isPhoneVerified) {
      setErrorMsg("Please complete your phone number verification first.");
      return;
    }
    if (!isEmailVerified) {
      setErrorMsg("Please complete your email address verification first.");
      return;
    }

    if (!isAlive) {
      if (!repName.trim()) {
        setErrorMsg("Representative full name is required for deceased profiles.");
        return;
      }
      if (!repProofBase64 && !repProofName) {
        setErrorMsg("Please upload relationship proof document/ID.");
        return;
      }
    }

    setErrorMsg("");
    const updatedProfile: UserProfile = {
      name,
      phone,
      isPhoneVerified,
      email,
      isEmailVerified,
      dateOfBirth: dob,
      isAlive,
      representative: !isAlive ? {
        name: repName,
        relationship: repRelationship,
        relationProofName: repProofName,
        relationProofBase64: repProofBase64
      } : undefined
    };

    onSave(updatedProfile);
  };

  return (
    <div className="max-w-xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden p-6 sm:p-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold font-serif text-white tracking-tight">
          {initialProfile ? getUITranslation("updateTitle", lang) : getUITranslation("registerTitle", lang)}
        </h2>
        <p className="text-xs text-zinc-400 mt-2 font-sans leading-relaxed">
          {getUITranslation("profileDesc", lang)}
        </p>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div>
          <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 font-mono">
            {getUITranslation("fullName", lang)}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-5 w-5 text-zinc-500" />
            </div>
            <input
              type="text"
              required
              placeholder={getUITranslation("fullNamePlaceholder", lang)}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="pl-10 block w-full rounded-xl border border-zinc-800 bg-zinc-955/65 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 transition-all sm:text-sm font-sans"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 font-mono">
              {getUITranslation("dobLabel", lang)}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Calendar className="h-5 w-5 text-zinc-500" />
              </div>
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="pl-10 block w-full rounded-xl border border-zinc-800 bg-zinc-955/65 py-3 text-sm text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 transition-all sm:text-sm font-sans"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 font-mono">
              {getUITranslation("statusLabel", lang)}
            </label>
            <div className="flex bg-zinc-955/65 p-1.5 rounded-xl border border-zinc-800 gap-1.5">
              <button
                type="button"
                onClick={() => setIsAlive(true)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold font-sans flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isAlive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Heart className="h-3.5 w-3.5 fill-current text-white" />
                {getUITranslation("activeAlive", lang)}
              </button>
              <button
                type="button"
                onClick={() => setIsAlive(false)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold font-sans flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  !isAlive
                    ? "bg-zinc-700 text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {getUITranslation("deceased", lang)}
              </button>
            </div>
          </div>
        </div>

        {/* Verification Sections */}
        <div className="space-y-4 border-t border-zinc-800 pt-5">
          <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> {getUITranslation("secChecks", lang)}
          </h3>

          {/* Phone verification */}
          <div className="bg-zinc-955/40 rounded-xl p-4 border border-zinc-800">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-zinc-400 font-sans">
                {getUITranslation("phoneNum", lang)}
              </label>
              {isPhoneVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono">
                  <CheckCircle2 className="h-3 w-3" /> {getUITranslation("verifiedSec", lang)}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-xs text-zinc-500 font-sans">
                  <Phone className="h-4 w-4 mr-1 text-zinc-500" />
                </span>
                <input
                  type="tel"
                  disabled={isPhoneVerified}
                  placeholder="+1 (555) 019-2834"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9 block w-full rounded-lg border border-zinc-800 py-2.5 text-xs text-zinc-200 bg-zinc-950 placeholder-zinc-600 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 sm:text-xs font-sans"
                />
              </div>
              {!isPhoneVerified && (
                <button
                  type="button"
                  onClick={handlePhoneVerifyTrigger}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-lg text-xs font-semibold font-sans transition cursor-pointer"
                >
                  {otpSentPhone ? getUITranslation("resendPin", lang) : getUITranslation("verifySms", lang)}
                </button>
              )}
            </div>

            {otpSentPhone && !isPhoneVerified && (
              <div className="mt-3.5 border-t border-dashed border-zinc-850 pt-3 flex flex-col gap-2">
                <p className="text-[11px] text-zinc-400 font-mono">
                  {getUITranslation("otpSmsText", lang)}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="PIN code"
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    className="block w-28 rounded-lg border border-zinc-800 bg-zinc-950 text-white py-1.5 text-center text-xs tracking-widest focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handlePhoneVerifyConfirm}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg font-sans transition-all cursor-pointer"
                  >
                    {getUITranslation("confirmPin", lang)}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Email verification */}
          <div className="bg-zinc-955/40 rounded-xl p-4 border border-zinc-800">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-zinc-400 font-sans">
                {getUITranslation("emailAddr", lang)}
              </label>
              {isEmailVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono">
                  <CheckCircle2 className="h-3 w-3" /> {getUITranslation("verifiedSec", lang)}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-xs text-zinc-500 font-sans">
                  <Mail className="h-4 w-4 mr-1 text-zinc-500" />
                </span>
                <input
                  type="email"
                  disabled={isEmailVerified}
                  placeholder="alexander@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 block w-full rounded-lg border border-zinc-800 py-2.5 text-xs text-zinc-200 bg-zinc-950 placeholder-zinc-600 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 sm:text-xs font-sans"
                />
              </div>
              {!isEmailVerified && (
                <button
                  type="button"
                  onClick={handleEmailVerifyTrigger}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-lg text-xs font-semibold font-sans transition cursor-pointer"
                >
                  {otpSentEmail ? getUITranslation("resendPin", lang) : getUITranslation("verifyEmail", lang)}
                </button>
              )}
            </div>

            {otpSentEmail && !isEmailVerified && (
              <div className="mt-3.5 border-t border-dashed border-zinc-850 pt-3 flex flex-col gap-2">
                <p className="text-[11px] text-zinc-400 font-mono">
                  {getUITranslation("otpEmailText", lang)}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="PIN code"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    className="block w-28 rounded-lg border border-zinc-800 bg-zinc-955 text-white py-1.5 text-center text-xs tracking-widest focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleEmailVerifyConfirm}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg font-sans transition-all cursor-pointer"
                  >
                    {getUITranslation("confirmPin", lang)}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Deceased Representative Details Section */}
        {!isAlive && (
          <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-5 space-y-4">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4" /> {getUITranslation("decRepresentation", lang)}
            </h4>
            <p className="text-xs text-zinc-400 font-sans leading-relaxed">
              {getUITranslation("decDesc", lang)}
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5 font-mono">
                  {getUITranslation("repNameLabel", lang)}
                </label>
                <input
                  type="text"
                  required={!isAlive}
                  placeholder="e.g. Jean Sterling"
                  value={repName}
                  onChange={(e) => setRepName(e.target.value)}
                  className="block w-full rounded-lg border border-zinc-805 bg-zinc-950 py-2.5 px-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-sans animate-pulse-once"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5 font-mono">
                    {getUITranslation("relationLabel", lang)}
                  </label>
                  <select
                    value={repRelationship}
                    onChange={(e) => setRepRelationship(e.target.value as any)}
                    className="block w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 px-2 text-xs text-zinc-200 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-sans"
                  >
                    <option value="Spouse">{getUITranslation("spouse", lang)}</option>
                    <option value="Child">{getUITranslation("child", lang)}</option>
                    <option value="Sibling">{getUITranslation("sibling", lang)}</option>
                    <option value="Legal Representative">{getUITranslation("legalRepresentative", lang)}</option>
                    <option value="Parent">{getUITranslation("parent", lang)}</option>
                    <option value="Other">{getUITranslation("otherRelation", lang)}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1.5 font-mono">
                    {getUITranslation("uploadProof", lang)}
                  </label>
                  <div className="relative">
                    <span className="flex items-center gap-1.5 w-full text-left rounded-lg border border-dashed border-amber-500/30 py-2.5 px-3 text-xs bg-zinc-950 text-zinc-400 hover:border-emerald-500 hover:text-white cursor-pointer transition-all">
                      <FileText className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span className="truncate max-w-[120px]">
                        {repProofName || getUITranslation("proofPlaceholder", lang)}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleProofUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 flex items-start gap-2 text-red-400 text-xs font-sans">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs font-bold py-3.5 rounded-xl uppercase tracking-widest transition-all shadow-md cursor-pointer"
        >
          {initialProfile ? getUITranslation("saveProfile", lang) : getUITranslation("initVault", lang)}
        </button>
      </form>
    </div>
  );
}
