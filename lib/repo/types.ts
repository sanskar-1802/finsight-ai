import type {
  Assessment,
  DocumentRecord,
  FinancialRecord,
  Recommendation,
  ReportRecord,
  SmeProfile,
  User,
} from "@/lib/types";
import type { ProfileInput } from "@/lib/validations/schemas";

/**
 * Data access. Two implementations share this contract: MongoDB (when
 * MONGODB_URI is set) and an in-memory store (demo mode and no-database
 * development). Every method below the user section takes the caller's smeId
 * and only ever touches that SME's documents.
 */
export interface Repo {
  readonly kind: "mongo" | "memory";

  findUserByEmail(email: string): Promise<User | null>;
  getUser(id: string): Promise<User | null>;
  createUser(user: Omit<User, "id" | "createdAt">): Promise<User>;
  updateUser(id: string, patch: Partial<Pick<User, "name" | "image" | "preferences">>): Promise<User | null>;
  /** Removes the user and every document that belongs to their SME. */
  deleteUserAndData(userId: string): Promise<void>;
  /** Ids of demo accounts created before the given time, oldest first, at most `limit`. */
  listStaleDemoUsers(createdBefore: string, limit: number): Promise<string[]>;

  getProfileByUser(userId: string): Promise<SmeProfile | null>;
  upsertProfile(userId: string, data: ProfileInput): Promise<SmeProfile>;

  /** Oldest period first. */
  listRecords(smeId: string): Promise<FinancialRecord[]>;
  getRecord(smeId: string, id: string): Promise<FinancialRecord | null>;
  createRecord(smeId: string, data: Omit<FinancialRecord, "id" | "smeId" | "createdAt">): Promise<FinancialRecord>;

  /** Newest first. */
  listAssessments(smeId: string): Promise<Assessment[]>;
  getAssessment(smeId: string, id: string): Promise<Assessment | null>;
  latestAssessment(smeId: string): Promise<Assessment | null>;
  createAssessment(data: Omit<Assessment, "id">): Promise<Assessment>;

  listRecommendations(smeId: string, assessmentId: string): Promise<Recommendation[]>;
  replaceRecommendations(smeId: string, assessmentId: string, recs: Omit<Recommendation, "id">[]): Promise<Recommendation[]>;
  setRecommendationStatus(smeId: string, id: string, status: Recommendation["status"]): Promise<Recommendation | null>;

  /** Newest first. */
  listDocuments(smeId: string): Promise<DocumentRecord[]>;
  getDocument(smeId: string, id: string): Promise<DocumentRecord | null>;
  createDocument(data: Omit<DocumentRecord, "id">): Promise<DocumentRecord>;
  updateDocument(smeId: string, id: string, patch: Partial<Omit<DocumentRecord, "id" | "smeId">>): Promise<DocumentRecord | null>;

  /** Newest first. */
  listReports(smeId: string): Promise<ReportRecord[]>;
  getReport(smeId: string, id: string): Promise<ReportRecord | null>;
  createReport(data: Omit<ReportRecord, "id">): Promise<ReportRecord>;
}
