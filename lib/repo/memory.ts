import type {
  Assessment,
  DocumentRecord,
  FinancialRecord,
  Recommendation,
  ReportRecord,
  SmeProfile,
  User,
} from "@/lib/types";
import type { Repo } from "./types";

/**
 * In-memory store. Used for the demo account and whenever MONGODB_URI is not
 * set. Lives on globalThis so dev-server reloads keep the data; a full
 * restart (or a new serverless instance) starts empty again.
 */
interface Store {
  users: User[];
  profiles: SmeProfile[];
  records: FinancialRecord[];
  assessments: Assessment[];
  recommendations: Recommendation[];
  documents: DocumentRecord[];
  reports: ReportRecord[];
}

const g = globalThis as unknown as { __finsightStore?: Store };

function store(): Store {
  g.__finsightStore ??= {
    users: [],
    profiles: [],
    records: [],
    assessments: [],
    recommendations: [],
    documents: [],
    reports: [],
  };
  return g.__finsightStore;
}

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
/** Copies so callers can never mutate the store by accident. */
const clone = <T>(v: T): T => structuredClone(v);
const byNewest = (a: { createdAt?: string; uploadedAt?: string; generatedAt?: string }, b: typeof a) =>
  (b.createdAt ?? b.uploadedAt ?? b.generatedAt ?? "").localeCompare(a.createdAt ?? a.uploadedAt ?? a.generatedAt ?? "");

export const memoryRepo: Repo = {
  kind: "memory",

  async findUserByEmail(email) {
    const u = store().users.find((x) => x.email === email.toLowerCase());
    return u ? clone(u) : null;
  },
  async getUser(userId) {
    const u = store().users.find((x) => x.id === userId);
    return u ? clone(u) : null;
  },
  async createUser(data) {
    const user: User = { ...clone(data), email: data.email.toLowerCase(), id: id(), createdAt: now() };
    store().users.push(user);
    return clone(user);
  },
  async updateUser(userId, patch) {
    const u = store().users.find((x) => x.id === userId);
    if (!u) return null;
    Object.assign(u, clone(patch));
    return clone(u);
  },
  async deleteUserAndData(userId) {
    const s = store();
    const smeIds = new Set(s.profiles.filter((p) => p.userId === userId).map((p) => p.id));
    s.users = s.users.filter((u) => u.id !== userId);
    s.profiles = s.profiles.filter((p) => p.userId !== userId);
    s.records = s.records.filter((r) => !smeIds.has(r.smeId));
    s.assessments = s.assessments.filter((r) => !smeIds.has(r.smeId));
    s.recommendations = s.recommendations.filter((r) => !smeIds.has(r.smeId));
    s.documents = s.documents.filter((r) => !smeIds.has(r.smeId));
    s.reports = s.reports.filter((r) => !smeIds.has(r.smeId));
  },

  async listStaleDemoUsers(createdBefore, limit) {
    return store()
      .users.filter((u) => u.provider === "demo" && u.createdAt < createdBefore)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, limit)
      .map((u) => u.id);
  },

  async getProfileByUser(userId) {
    const p = store().profiles.find((x) => x.userId === userId);
    return p ? clone(p) : null;
  },
  async upsertProfile(userId, data) {
    const s = store();
    const existing = s.profiles.find((x) => x.userId === userId);
    if (existing) {
      Object.assign(existing, clone(data), { updatedAt: now() });
      return clone(existing);
    }
    const profile: SmeProfile = { ...clone(data), id: id(), userId, createdAt: now(), updatedAt: now() };
    s.profiles.push(profile);
    return clone(profile);
  },

  async listRecords(smeId) {
    return clone(store().records.filter((r) => r.smeId === smeId).sort((a, b) => a.periodEnd.localeCompare(b.periodEnd)));
  },
  async getRecord(smeId, recordId) {
    const r = store().records.find((x) => x.smeId === smeId && x.id === recordId);
    return r ? clone(r) : null;
  },
  async createRecord(smeId, data) {
    const record: FinancialRecord = { ...clone(data), id: id(), smeId, createdAt: now() };
    store().records.push(record);
    return clone(record);
  },

  async listAssessments(smeId) {
    return clone(store().assessments.filter((a) => a.smeId === smeId).sort(byNewest));
  },
  async getAssessment(smeId, assessmentId) {
    const a = store().assessments.find((x) => x.smeId === smeId && x.id === assessmentId);
    return a ? clone(a) : null;
  },
  async latestAssessment(smeId) {
    return (await memoryRepo.listAssessments(smeId))[0] ?? null;
  },
  async createAssessment(data) {
    const a: Assessment = { ...clone(data), id: id() };
    store().assessments.push(a);
    return clone(a);
  },

  async listRecommendations(smeId, assessmentId) {
    return clone(
      store()
        .recommendations.filter((r) => r.smeId === smeId && r.assessmentId === assessmentId)
        .sort((a, b) => a.priority - b.priority),
    );
  },
  async replaceRecommendations(smeId, assessmentId, recs) {
    const s = store();
    s.recommendations = s.recommendations.filter((r) => !(r.smeId === smeId && r.assessmentId === assessmentId));
    const created = recs.map((r) => ({ ...clone(r), smeId, assessmentId, id: id() }));
    s.recommendations.push(...created);
    return clone(created);
  },
  async setRecommendationStatus(smeId, recId, status) {
    const r = store().recommendations.find((x) => x.smeId === smeId && x.id === recId);
    if (!r) return null;
    r.status = status;
    return clone(r);
  },

  async listDocuments(smeId) {
    return clone(store().documents.filter((d) => d.smeId === smeId).sort(byNewest));
  },
  async getDocument(smeId, docId) {
    const d = store().documents.find((x) => x.smeId === smeId && x.id === docId);
    return d ? clone(d) : null;
  },
  async createDocument(data) {
    const d: DocumentRecord = { ...clone(data), id: id() };
    store().documents.push(d);
    return clone(d);
  },
  async updateDocument(smeId, docId, patch) {
    const d = store().documents.find((x) => x.smeId === smeId && x.id === docId);
    if (!d) return null;
    Object.assign(d, clone(patch));
    return clone(d);
  },

  async listReports(smeId) {
    return clone(store().reports.filter((r) => r.smeId === smeId).sort(byNewest));
  },
  async getReport(smeId, reportId) {
    const r = store().reports.find((x) => x.smeId === smeId && x.id === reportId);
    return r ? clone(r) : null;
  },
  async createReport(data) {
    const r: ReportRecord = { ...clone(data), id: id() };
    store().reports.push(r);
    return clone(r);
  },
};

/** Test helper: wipe everything. */
export function resetMemoryStore() {
  g.__finsightStore = undefined;
}
