export interface SubcategoryMeta {
  code: string;
  label: string;
  iconName: string;
}

export interface CategoryMeta {
  code: string;
  label: string;
  description: string;
  subcategories: SubcategoryMeta[];
  colorTheme: string; // Tailwind bg styles
}

export const lockerCategories: CategoryMeta[] = [
  {
    code: "civil",
    label: "Existence & Civil Certificates",
    description: "Official presence certifications, family markers, and vital event records.",
    colorTheme: "from-blue-500 to-indigo-600",
    subcategories: [
      { code: "birth_cert", label: "Birth Certificate", iconName: "Baby" },
      { code: "marriage_cert", label: "Marriage Certificate", iconName: "Heart" },
      { code: "death_cert", label: "Death Certificate", iconName: "Skull" },
      { code: "other_civil", label: "Other Civil Certificates", iconName: "FileText" }
    ]
  },
  {
    code: "id_proofs",
    label: "Government ID Proofs",
    description: "National identifiers, citizenship numbers, driving credentials, and licenses.",
    colorTheme: "from-teal-500 to-emerald-600",
    subcategories: [
      { code: "aadhar", label: "Aadhar Card", iconName: "Fingerprint" },
      { code: "voter", label: "Voter ID Card", iconName: "Vote" },
      { code: "pan", label: "PAN Card", iconName: "CreditCard" },
      { code: "license", label: "Driving License", iconName: "Milestone" },
      { code: "passport", label: "Passport", iconName: "Compass" },
      { code: "other_id", label: "Other Identity Proof", iconName: "UserCheck" }
    ]
  },
  {
    code: "financial",
    label: "Financial Cards & Docs",
    description: "Stored bank details, credit card cards, ATM cards, tax returns, and statements.",
    colorTheme: "from-amber-500 to-orange-600",
    subcategories: [
      { code: "credit_card", label: "Credit Card Information", iconName: "CreditCard" },
      { code: "debit_card", label: "Debit Card Details", iconName: "CreditCard" },
      { code: "atm_card", label: "ATM Card", iconName: "DollarSign" },
      { code: "bank_statement", label: "Bank Statement", iconName: "FileSpreadsheet" },
      { code: "tax_returns", label: "Income Tax Returns", iconName: "Award" },
      { code: "other_financial", label: "Other Financial Documents", iconName: "Shield" }
    ]
  },
  {
    code: "education",
    label: "Educational Certificates",
    description: "Official marksheets, high school diplomas, university degrees, and training transcripts.",
    colorTheme: "from-violet-500 to-purple-600",
    subcategories: [
      { code: "degree", label: "Degree Certificate", iconName: "GraduationCap" },
      { code: "marksheet", label: "Marksheet / Transcript", iconName: "ListStart" },
      { code: "certification", label: "Professional Certification", iconName: "CheckSquare" }
    ]
  },
  {
    code: "career",
    label: "Career & Resumes",
    description: "Professional portfolio details and curriculum vitae to keep handy.",
    colorTheme: "from-cyan-500 to-sky-600",
    subcategories: [
      { code: "resume", label: "Resume / CV", iconName: "FileUser" }
    ]
  },
  {
    code: "achievements",
    label: "Achievements & Awards",
    description: "Verification letters, winning credentials, competition trophies, and participation documents.",
    colorTheme: "from-pink-500 to-rose-600",
    subcategories: [
      { code: "winning", label: "Winning Certificate", iconName: "Trophy" },
      { code: "participation", label: "Participation Certificate", iconName: "Award" },
      { code: "other_achievement", label: "Other Achievement Records", iconName: "Sparkles" }
    ]
  },
  {
    code: "medical",
    label: "Medical Reports & Prescriptions",
    description: "Clinical medications, cardiology charts, neural and ophthalmic diagnoses, and active medicine receipts.",
    colorTheme: "from-red-500 to-rose-600",
    subcategories: [
      { code: "prescription", label: "Uploaded Prescriptions (AI Readers Available)", iconName: "Pill" },
      { code: "cardio", label: "Cardio (Heart Reports)", iconName: "HeartPulse" },
      { code: "eye", label: "Eye Reports (Ophthalmic)", iconName: "Eye" },
      { code: "nerve", label: "Nerve Reports (Neurological)", iconName: "Activity" },
      { code: "other_medical", label: "Other Medical/Lab Reports", iconName: "Thermometer" }
    ]
  },
  {
    code: "miscellaneous",
    label: "Miscellaneous Secure Vault",
    description: "Any other critical documents requiring immediate, encrypted digital storage.",
    colorTheme: "from-gray-600 to-slate-800",
    subcategories: [
      { code: "other", label: "Other Important Files", iconName: "Paperclip" }
    ]
  }
];
