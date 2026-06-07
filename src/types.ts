export interface UserProfile {
  name: string;
  phone: string;
  isPhoneVerified: boolean;
  email: string;
  isEmailVerified: boolean;
  dateOfBirth: string;
  isAlive: boolean; // if false, the user is deceased and representative is filling the app
  representative?: {
    name: string;
    relationship: "Spouse" | "Child" | "Sibling" | "Legal Representative" | "Parent" | "Other";
    relationProofName?: string;
    relationProofBase64?: string;
  };
}

export type MainCategory =
  | "civil"
  | "id_proofs"
  | "financial"
  | "education"
  | "career"
  | "achievements"
  | "medical"
  | "miscellaneous";

export type MedicalSubcategory =
  | "prescription"
  | "cardio"
  | "eye"
  | "nerve"
  | "other_medical";

export type IDProofsSubcategory =
  | "aadhar"
  | "voter"
  | "pan"
  | "license"
  | "passport"
  | "other_id";

export type FinancialSubcategory =
  | "credit_card"
  | "debit_card"
  | "atm_card"
  | "bank_statement"
  | "tax_returns"
  | "other_financial";

export type CivilSubcategory =
  | "birth_cert"
  | "marriage_cert"
  | "death_cert"
  | "other_civil";

export type AchievementSubcategory =
  | "winning"
  | "participation"
  | "other_achievement";

export interface DocumentRecord {
  id: string;
  title: string;
  mainCategory: MainCategory;
  subcategory: string; // birth_cert, cardio, etc.
  fileName: string;
  fileSize: string;
  fileType: string;
  uploadedAt: string;
  base64Data?: string; // stored data (if brief)
  notes?: string;
  metadata?: any; // parsed meta of details
}

export interface MedicationReminder {
  id: string;
  medicationName: string;
  dosage: string;
  timing: string; // e.g. "After breakfast", "At Bedtime"
  hour: number; // 0-23
  minute?: number; // 0-59
  frequency: string; // e.g. "Daily", "Twice a day"
  additionalNotes?: string;
  prescriptionDocId?: string; // associated prescription file ID if applicable
  isEnabled: boolean;
}

export interface AdherenceLog {
  dateStr: string; // YYYY-MM-DD
  reminderId: string;
  medicationName: string;
  timeTaken?: string; // HH:MM
  isTaken: boolean;
}
