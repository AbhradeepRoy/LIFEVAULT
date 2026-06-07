import React from "react";
import { DocumentRecord } from "../types";
import { SupportedLanguage, getUITranslation, getCategoryLabel, getSubcategoryLabel } from "../data/translations";
import { 
  X, 
  ShieldCheck, 
  Download, 
  Calendar, 
  FileText, 
  User, 
  CreditCard,
  Building,
  HeartPulse,
  Award,
  Lock,
  QrCode,
  MapPin,
  CheckCircle,
  FileSpreadsheet
} from "lucide-react";

interface DocumentViewerModalProps {
  document: DocumentRecord;
  onClose: () => void;
  lang: SupportedLanguage;
}

export default function DocumentViewerModal({ document, onClose, lang }: DocumentViewerModalProps) {
  // Check if document is an image
  const isImage = document.base64Data && (
    document.fileType.startsWith("image/") || 
    document.base64Data.startsWith("data:image/")
  );

  // Categorize for visual styling
  const isFinancial = document.mainCategory === "financial";
  const isMedical = document.mainCategory === "medical";
  const isIDProof = document.mainCategory === "id_proofs";
  const isCivil = document.mainCategory === "civil";
  const isEducation = document.mainCategory === "education";
  const isCareer = document.mainCategory === "career";
  const isAchievement = document.mainCategory === "achievements";

  return (
    <div id="document-viewer-overlay" className="fixed inset-0 bg-zinc-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-zinc-900 rounded-2xl border border-zinc-800 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col my-8 relative animate-fade-in">
        
        {/* Upper Top Accent Border */}
        <div className="h-1.5 w-full bg-linear-to-r from-emerald-500 via-teal-500 to-indigo-500" />

        {/* Modal Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/40">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="h-5.5 w-5.5" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-zinc-100 text-sm font-sans tracking-tight truncate max-w-xs sm:max-w-md">
                {document.title}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider mt-0.5">
                {getCategoryLabel(document.mainCategory, lang).toUpperCase()} &bull; {getSubcategoryLabel(document.subcategory, lang).toUpperCase()}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-all cursor-pointer"
            title="Close document viewer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Modal Main Content Container */}
        <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6 bg-zinc-900 flex flex-col items-center">
          
          {/* Main Visual Frame - Represents the "Uploaded Asset" or "Virtual Card" */}
          <div className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-4 sm:p-6 flex flex-col items-center justify-center min-h-[300px] relative shadow-inner overflow-hidden">
            
            {/* Ambient Background Matrix */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/40 via-transparent to-transparent pointer-events-none" />

            {isImage ? (
              /* REAL IMAGE RENDER */
              <div className="relative w-full flex justify-center">
                <img 
                  src={document.base64Data} 
                  alt={document.title}
                  className="max-h-[380px] object-contain rounded-lg border border-zinc-800 shadow-md referrerPolicy='no-referrer'"
                />
                <div className="absolute bottom-2.5 right-2.5 bg-zinc-950/75 text-[9px] font-mono border border-zinc-850 px-2 py-1 rounded text-emerald-400">
                  REALIMAGE_STASHED
                </div>
              </div>
            ) : (
              /* DYNAMIC RECONSTRUCTED DIGITAL CREDENTIAL BLUEPRINT */
              <div className="w-full max-w-lg relative z-10">
                {isIDProof ? (
                  /* GORGEOUS NATIONAL ID PROOF CARD PREVIEW */
                  <div className="bg-gradient-to-br from-slate-900 via-zinc-900 to-slate-950 text-zinc-100 rounded-2xl border-2 border-zinc-800 p-5 shadow-2xl relative overflow-hidden font-mono text-left space-y-4">
                    <div className="absolute top-0 right-0 h-32 w-32 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent" />
                    
                    {/* Glowing holographic state stamp */}
                    <div className="absolute top-5 right-5 h-12 w-12 rounded-full border border-zinc-800 bg-zinc-900/50 flex items-center justify-center rotate-12">
                      <Lock className="h-6 w-6 text-emerald-500 opacity-60" />
                    </div>

                    <div className="flex items-center gap-3 border-b border-zinc-800 pb-3">
                      <div className="h-10 w-10 bg-zinc-800 rounded-lg flex items-center justify-center text-indigo-400 border border-zinc-750">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-xs uppercase font-bold text-zinc-200">{getUITranslation("fedRepId", lang)}</h4>
                        <p className="text-[9px] text-zinc-500 uppercase tracking-widest">{getSubcategoryLabel(document.subcategory, lang)} {getUITranslation("lockerCore", lang)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-1">
                      <div className="col-span-2 space-y-2.5">
                        <div>
                          <span className="text-[8px] text-zinc-500 uppercase block font-sans block-title">{getUITranslation("labelRegistered", lang)}</span>
                          <span className="text-xs font-bold text-zinc-200 font-sans tracking-tight">{document.title}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div>
                            <span className="text-[8px] text-zinc-500 uppercase block font-sans">{getUITranslation("indexCode", lang)}</span>
                            <span className="text-zinc-300 font-mono">{document.id.toUpperCase()}</span>
                          </div>
                          <div>
                            <span className="text-[8px] text-zinc-500 uppercase block font-sans">{getUITranslation("fileNameLabel", lang)}</span>
                            <span className="text-zinc-300 font-mono truncate block max-w-[120px]" title={document.fileName}>{document.fileName}</span>
                          </div>
                        </div>
                      </div>

                      {/* Photo placeholder or QR Code */}
                      <div className="flex flex-col items-center justify-center bg-zinc-950/80 p-2.5 rounded-lg border border-zinc-850 h-24">
                        <QrCode className="h-12 w-12 text-zinc-400" />
                        <span className="text-[7px] text-zinc-500 font-sans tracking-widest uppercase mt-1">{getUITranslation("lifeVaultQr", lang)}</span>
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/60 pt-2.5 flex items-center justify-between text-[8px] text-zinc-500 font-sans uppercase">
                      <span>{getUITranslation("secureRecordAes", lang)}</span>
                      <span className="text-emerald-500 font-mono font-bold">{getUITranslation("digitallyVerified", lang)}</span>
                    </div>
                  </div>

                ) : isMedical ? (
                  /* MEDICAL REPORT & PRESCRIPTION PAD VIEW */
                  <div className="bg-zinc-900 border-2 border-emerald-500/15 p-5 rounded-2xl shadow-xl text-left font-sans space-y-4 relative">
                    <div className="absolute top-0 right-0 h-28 w-28 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
                    
                    {/* Header stamp */}
                    <div className="flex justify-between items-start border-b border-zinc-800 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 font-bold font-mono">
                          <HeartPulse className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold uppercase font-mono tracking-wider text-emerald-400">{getUITranslation("stJudeMedicalCenter", lang)}</h4>
                          <p className="text-[9px] text-zinc-400">{getUITranslation("integratedMedDiagnostics", lang)}</p>
                        </div>
                      </div>
                      <span className="text-[8px] font-mono bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800 text-zinc-400">
                        {getUITranslation("classPrivate", lang)}
                      </span>
                    </div>

                    {/* Patient / Report details */}
                    <div className="bg-zinc-950/65 p-3 rounded-xl border border-zinc-850/60 text-[10px] space-y-2">
                      <p className="font-mono text-zinc-500 uppercase text-[8px]">{getUITranslation("labelRegistered", lang)}</p>
                      <p className="font-sans font-bold text-zinc-200 text-xs">{document.title}</p>
                      
                      <div className="grid grid-cols-2 gap-2 text-zinc-400 pt-1">
                        <div>
                          <span>{getUITranslation("vaultId", lang)}:</span> <strong className="text-zinc-200 font-mono">{document.id}</strong>
                        </div>
                        <div>
                          <span>{getUITranslation("fileFormat", lang)}:</span> <strong className="text-zinc-200 font-mono">{document.fileType || "PDF Doc"}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Notes / Scanned Doctor comments */}
                    {document.notes && (
                      <div className="space-y-1 bg-zinc-950 p-3 rounded-xl border border-zinc-850 text-[11px]">
                        <span className="text-[8px] font-bold font-mono uppercase tracking-wider text-emerald-500/80 block">{getUITranslation("prescriptionDirectives", lang)}</span>
                        <p className="text-zinc-300 italic leading-relaxed">"{document.notes}"</p>
                      </div>
                    )}

                    {/* Secure stamp footer */}
                    <div className="flex items-center justify-between text-[9px] text-zinc-500 border-t border-zinc-800/80 pt-2.5">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3 text-emerald-400" /> {getUITranslation("alarmsSynced", lang)}
                      </span>
                      <span>{getUITranslation("verified", lang)}: {document.uploadedAt}</span>
                    </div>
                  </div>

                ) : isFinancial && document.metadata?.isCardStored ? (
                  /* SECURE DEBIT/CREDIT CARD BLUEPRINT */
                  <div className="bg-gradient-to-br from-indigo-950 via-zinc-900 to-purple-950 text-white rounded-2xl border-2 border-zinc-800 p-6 shadow-2xl relative overflow-hidden font-mono text-left space-y-5 h-44 w-full max-w-[380px] mx-auto">
                    <div className="absolute top-0 right-0 h-32 w-32 bg-[radial-gradient(circle_at_right,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-500">
                        {getUITranslation("lockerSecuredCred", lang)}
                      </span>
                      <span className="text-xs italic font-bold text-indigo-400">{getUITranslation("secureVaultUpper", lang)}</span>
                    </div>

                    <div className="text-md tracking-widest text-zinc-200 font-bold text-center py-2 bg-zinc-950/40 rounded-xl px-2">
                      {document.metadata.cardNumber.replace(/(.{4})/g, "$1 ")}
                    </div>

                    <div className="flex justify-between items-end text-[10px] pt-1">
                      <div>
                        <span className="text-[8px] text-zinc-500 uppercase font-sans">{getUITranslation("cardHolderNameLabel", lang)}</span>
                        <p className="truncate max-w-[150px] font-sans font-bold text-zinc-200">
                          {document.metadata.cardHolder || "HOLDER NAME"}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[8px] text-zinc-500 uppercase font-sans">{getUITranslation("expiryLabel", lang)}</span>
                        <p className="text-zinc-200">{document.metadata.expiryDate || "MM/YY"}</p>
                      </div>
                    </div>
                  </div>

                ) : (
                  /* ALL OTHER DOCUMENTS - BEAUTIFUL CLASSIC INTEGRATED DEPOSIT CERTIFICATE PREVIEW */
                  <div className="bg-zinc-900 border border-zinc-805/80 p-6 text-zinc-100 rounded-2xl shadow-xl relative overflow-hidden text-left space-y-4">
                    {/* Decorative gold ornaments */}
                    <div className="absolute top-0 left-0 w-2.5 h-full bg-linear-to-b from-indigo-500 via-emerald-500 to-indigo-500" />
                    <div className="absolute top-4 right-4 h-16 w-16 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />

                    <div className="flex justify-between gap-2 border-b border-zinc-800 pb-3.5 pl-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5.5 w-5.5 text-zinc-400" />
                        <div>
                          <h4 className="text-xs font-bold uppercase text-zinc-300">{getUITranslation("digitizedAttestation", lang)}</h4>
                          <p className="text-[8px] text-zinc-500 tracking-wider font-mono">{getUITranslation("encryptedIdx", lang)}: {document.id.toUpperCase()}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pl-2 space-y-3">
                      <div className="grid grid-cols-2 gap-3.5 text-[11px]">
                        <div>
                          <span className="text-[8px] text-zinc-500 uppercase block">{getUITranslation("labelRegistered", lang)}</span>
                          <span className="font-bold text-zinc-200">{document.title}</span>
                        </div>
                        <div>
                          <span className="text-[8px] text-zinc-500 uppercase block">{getUITranslation("fileNameLabel", lang)}</span>
                          <span className="font-mono text-zinc-300 break-all">{document.fileName}</span>
                        </div>
                        <div>
                          <span className="text-[8px] text-zinc-500 uppercase block">{getUITranslation("indexedTimestamp", lang)}</span>
                          <span className="text-zinc-300">{document.uploadedAt}</span>
                        </div>
                        <div>
                          <span className="text-[8px] text-zinc-500 uppercase block">{getUITranslation("secureSign", lang)}</span>
                          <span className="font-mono text-emerald-400 font-bold block truncate max-w-[150px]">SHA-256 / AES</span>
                        </div>
                      </div>

                      {document.notes && (
                        <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 text-xs italic text-zinc-400">
                          "{document.notes}"
                        </div>
                      )}
                    </div>

                    {/* QR Code and seal stamp */}
                    <div className="pt-4 border-t border-zinc-800 p-1 flex items-center justify-between">
                      <div className="text-[8px] text-zinc-500 uppercase">
                        {getUITranslation("aesDataLockFooter", lang)}
                      </div>
                      <div className="h-8 w-8 text-zinc-500">
                        <QrCode className="h-8 w-8 text-zinc-650" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Metadata information block */}
          <div className="w-full text-left bg-zinc-950/40 p-4 rounded-xl border border-zinc-850 text-xs space-y-2.5">
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono">
              {getUITranslation("encryptionDiagnostics", lang)}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px] text-zinc-400">
              <div>
                <p className="text-[9px] text-zinc-500 uppercase">{getUITranslation("fileIdentifier", lang)}</p>
                <p className="font-mono text-zinc-300 mt-0.5">{document.id}</p>
              </div>
              <div>
                <p className="text-[9px] text-zinc-500 uppercase">{getUITranslation("fileTypeMime", lang)}</p>
                <p className="font-mono text-zinc-300 mt-0.5">{document.fileType || "application/octet-stream"}</p>
              </div>
              <div>
                <p className="text-[9px] text-zinc-500 uppercase">{getUITranslation("indexedSize", lang)}</p>
                <p className="font-mono text-emerald-400 mt-0.5 font-bold">{document.fileSize}</p>
              </div>
            </div>
            <p className="text-[10px] text-zinc-500 font-sans border-t border-zinc-850/60 pt-2 leading-relaxed">
              {getUITranslation("encryptionDiagnosticsDesc", lang)}
            </p>
          </div>

        </div>

        {/* Modal Footer Operations */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/40 flex items-center justify-end gap-3.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
          >
            {getUITranslation("closeView", lang)}
          </button>
          {document.base64Data && (
            <a
              href={document.base64Data}
              download={document.fileName}
              className="px-5 py-2 rounded-xl text-xs font-bold font-mono bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 transition"
            >
              <Download className="h-3.5 w-3.5" /> {getUITranslation("downloadOriginal", lang)}
            </a>
          )}
        </div>

      </div>
    </div>
  );
}
