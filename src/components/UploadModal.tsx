import React, { useState, useEffect } from "react";
import { MainCategory, DocumentRecord } from "../types";
import { lockerCategories } from "../data/categories";
import { SupportedLanguage, getUITranslation, getCategoryLabel, getSubcategoryLabel } from "../data/translations";
import { 
  X, 
  UploadCloud, 
  FileText, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  CreditCard 
} from "lucide-react";

interface UploadModalProps {
  onClose: () => void;
  onSave: (doc: Omit<DocumentRecord, "id" | "uploadedAt">) => void;
  preSelectedCategory?: MainCategory;
  lang: SupportedLanguage;
}

export default function UploadModal({ onClose, onSave, preSelectedCategory, lang }: UploadModalProps) {
  const [title, setTitle] = useState("");
  const [mainCategory, setMainCategory] = useState<MainCategory>(preSelectedCategory || "civil");
  const [subcategory, setSubcategory] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [fileType, setFileType] = useState("");
  const [base64Data, setBase64Data] = useState("");
  const [notes, setNotes] = useState("");

  // Financial specific fields (if card is selected)
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [showSensitive, setShowSensitive] = useState(false);

  const [dragActive, setDragActive] = useState(false);
  const [isValid, setIsValid] = useState(false);

  // Auto-update subcategory when category changes
  useEffect(() => {
    const metaObj = lockerCategories.find(c => c.code === mainCategory);
    if (metaObj && metaObj.subcategories.length > 0) {
      setSubcategory(metaObj.subcategories[0].code);
    }
  }, [mainCategory]);

  useEffect(() => {
    const titleOk = title.trim().length > 0;
    const subcategoryOk = subcategory.length > 0;
    const fileUploadedOk = base64Data.length > 0;
    
    // Financial inputs don't strictly require a file (maybe user just wants to store card details!)
    const isFinancialCard = mainCategory === "financial" && 
      ["credit_card", "debit_card", "atm_card"].includes(subcategory);
    
    if (isFinancialCard) {
      setIsValid(titleOk && subcategoryOk && (fileUploadedOk || cardNumber.trim().length > 0));
    } else {
      setIsValid(titleOk && subcategoryOk && fileUploadedOk);
    }
  }, [title, mainCategory, subcategory, base64Data, cardNumber]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    
    // Format file size nicely
    const kb = file.size / 1024;
    const sizeStr = kb > 1024 
      ? `${(kb / 1024).toFixed(1)} MB` 
      : `${kb.toFixed(0)} KB`;
    setFileSize(sizeStr);
    setFileType(file.type || "application/octet-stream");

    // Auto seed title if empty
    if (!title) {
      const dotIdx = file.name.lastIndexOf(".");
      const cleanName = dotIdx > 0 ? file.name.substring(0, dotIdx) : file.name;
      setTitle(cleanName.replace(/[-_]/g, " "));
    }

    const reader = new FileReader();
    reader.onload = () => {
      setBase64Data(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    // Attach card metadata if financial
    const isFinancialCard = mainCategory === "financial" && 
      ["credit_card", "debit_card", "atm_card"].includes(subcategory);

    const cardMetadata = isFinancialCard ? {
      cardNumber: cardNumber.replace(/\s/g, ""),
      cardHolder: cardHolder.toUpperCase(),
      expiryDate,
      cvv,
      isCardStored: true
    } : undefined;

    onSave({
      title,
      mainCategory,
      subcategory,
      fileName: fileName || "Secure Details",
      fileSize: fileSize || "Direct Entry",
      fileType: fileType || "application/json",
      base64Data,
      notes,
      metadata: cardMetadata
    });
  };

  const activeCategoryMeta = lockerCategories.find(c => c.code === mainCategory);
  const isFinanceCardSelected = mainCategory === "financial" && 
    ["credit_card", "debit_card", "atm_card"].includes(subcategory);

  return (
    <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-zinc-900 rounded-2xl border border-zinc-800 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col my-8">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/30">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-zinc-100 text-sm font-sans tracking-tight">
                {getUITranslation("addDocTitle", lang)}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono tracking-wide mt-0.5">
                {getUITranslation("addDocSub", lang)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleFormSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
          {/* Main Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">
                {getUITranslation("mainLockerSec", lang)}
              </label>
              <select
                value={mainCategory}
                onChange={(e) => setMainCategory(e.target.value as MainCategory)}
                className="w-full text-xs rounded-xl border border-zinc-800 py-2.5 px-2 bg-zinc-950 text-zinc-200 font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium"
              >
                {lockerCategories.map(cat => (
                  <option key={cat.code} value={cat.code}>
                    {getCategoryLabel(cat.code, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Sub Category */}
            <div>
              <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">
                {getUITranslation("subDivision", lang)}
              </label>
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full text-xs rounded-xl border border-zinc-800 py-2.5 px-2 bg-zinc-950 text-zinc-200 font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium"
              >
                {activeCategoryMeta?.subcategories.map(sub => (
                  <option key={sub.code} value={sub.code}>
                    {getSubcategoryLabel(sub.code, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Document Title */}
          <div>
            <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">
              {getUITranslation("docLabelTitle", lang)}
            </label>
            <input
              type="text"
              required
              placeholder={getUITranslation("docLabelTitlePlaceholder", lang)}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs rounded-xl border border-zinc-800 py-2.5 px-3 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 text-zinc-100 font-sans font-medium bg-zinc-950 placeholder-zinc-650"
            />
          </div>

          {/* Money Related Custom Card Fields */}
          {isFinanceCardSelected && (
            <div className="bg-emerald-500/5 p-4 border border-emerald-500/15 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-emerald-400" /> {getUITranslation("secBankCard", lang)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSensitive(!showSensitive)}
                  className="text-emerald-500 hover:text-emerald-400 flex items-center gap-1 text-[10px] font-semibold font-sans cursor-pointer"
                >
                  {showSensitive ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {showSensitive ? getUITranslation("mask", lang) : getUITranslation("revealCreds", lang)}
                </button>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="block text-[8px] font-bold text-zinc-500 uppercase font-mono">
                    {getUITranslation("cardNumLabel", lang)}
                  </label>
                  <input
                    type="text"
                    placeholder="4111 2222 3333 4444"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "").replace(/(.{4})/g, "$1 ").trim();
                      setCardNumber(v);
                    }}
                    className="w-full text-xs rounded-lg border border-zinc-800 py-2 px-2.5 bg-zinc-950 font-mono text-zinc-100 placeholder-zinc-700"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[8px] font-bold text-zinc-500 uppercase font-mono">
                      {getUITranslation("cardHolderNameLabel", lang)}
                    </label>
                    <input
                      type="text"
                      placeholder="ALEXANDER STERLING"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full text-xs rounded-lg border border-zinc-800 py-2 px-2.5 bg-zinc-950 uppercase font-sans text-zinc-100 placeholder-zinc-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[8px] font-bold text-zinc-500 uppercase font-mono">
                      {getUITranslation("expiryLabel", lang)}
                    </label>
                    <input
                      type="text"
                      placeholder="12/28"
                      maxLength={5}
                      value={expiryDate}
                      onChange={(e) => {
                        let val = e.target.value.replace(/\D/g, "");
                        if (val.length > 2) {
                          val = val.substring(0, 2) + "/" + val.substring(2, 4);
                        }
                        setExpiryDate(val);
                      }}
                      className="w-full text-xs rounded-lg border border-zinc-800 py-2 px-2 text-center bg-zinc-950 font-mono text-zinc-100 placeholder-zinc-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[8px] font-bold text-zinc-500 uppercase font-mono">
                    {getUITranslation("cvvLabel", lang)}
                  </label>
                  <input
                    type={showSensitive ? "text" : "password"}
                    placeholder="e.g. 302"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    className="w-24 text-xs rounded-lg border border-zinc-800 py-1.5 px-2 bg-zinc-950 text-center font-mono text-zinc-100 placeholder-zinc-700"
                  />
                </div>
              </div>
            </div>
          )}

          {/* File drag-and-drop / selector */}
          <div>
            <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">
              {isFinanceCardSelected ? getUITranslation("uploadCardImgOpt", lang) : getUITranslation("attachCertFile", lang)}
            </label>
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer ${
                dragActive
                  ? "border-emerald-500 bg-emerald-500/10"
                  : base64Data
                  ? "border-emerald-500/50 bg-emerald-500/5"
                  : "border-zinc-800 hover:border-zinc-700 bg-zinc-955/40"
              }`}
            >
              <input
                type="file"
                id="file-upload-input"
                className="hidden"
                onChange={handleFileInput}
              />
              <label htmlFor="file-upload-input" className="cursor-pointer space-y-2 block">
                <div className="flex justify-center text-zinc-500">
                  <UploadCloud className={`h-8 w-8 ${base64Data ? "text-emerald-400" : "text-zinc-500"}`} />
                </div>
                {base64Data ? (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-emerald-400 font-sans truncate">
                      ✓ {getUITranslation("selected", lang)}: {fileName}
                    </p>
                    <p className="text-[10px] text-emerald-500/80 font-mono">
                      {fileSize} • {fileType}
                    </p>
                    <p className="text-[10px] text-zinc-500 font-sans">
                      {getUITranslation("clickToReplace", lang)}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-medium text-zinc-300 font-sans">
                      {getUITranslation("dragDropBrowse", lang).split("browse")[0]}<span className="text-emerald-400 underline">{getUITranslation("browse", lang) || "browse"}</span>{getUITranslation("dragDropBrowse", lang).split("browse")[1] || ""}
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-1 font-sans">
                      {getUITranslation("supportsFormats", lang)}
                    </p>
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* Clinical remarks / comments */}
          <div>
            <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5 font-mono">
              {getUITranslation("personalRemarks", lang)}
            </label>
            <textarea
              rows={2}
              placeholder={getUITranslation("personalRemarksPlaceholder", lang)}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs rounded-xl border border-zinc-800 py-2 px-3 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 text-zinc-100 font-sans bg-zinc-950 placeholder-zinc-750"
            />
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-zinc-400 font-sans hover:bg-zinc-800 rounded-lg transition cursor-pointer"
            >
              {getUITranslation("cancel", lang)}
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className={`px-5 py-2 rounded-lg text-xs font-bold font-mono transition shadow-sm cursor-pointer ${
                isValid
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-zinc-800 text-zinc-600 border border-zinc-850 cursor-not-allowed"
              }`}
            >
              {getUITranslation("stashDoc", lang)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
