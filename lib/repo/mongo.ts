import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import {
  DocumentModel,
  FinancialRecordModel,
  RecommendationModel,
  ReportModel,
  RiskAssessmentModel,
  SmeProfileModel,
  UserModel,
} from "@/lib/models";
import {
  DEFAULT_PREFERENCES,
  type Assessment,
  type AssessmentFactor,
  type DocumentRecord,
  type FinancialRecord,
  type Recommendation,
  type ReportRecord,
  type SmeProfile,
  type User,
} from "@/lib/types";
import type { Repo } from "./types";

/** MongoDB implementation. Every SME-owned query filters on smeId. */

type Doc = Record<string, unknown> & { _id: unknown };

/** Lean document -> plain object with string ids and ISO dates. */
function plain<T>(doc: Doc | null): T | null {
  if (!doc) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc)) {
    if (k === "_id") out.id = String(v);
    else if (k === "__v" || k === "updatedAt" && !("businessName" in doc)) continue;
    else if (v instanceof Date) out[k] = v.toISOString();
    else if (v && typeof v === "object" && "_bsontype" in (v as object)) out[k] = String(v);
    else out[k] = v;
  }
  return out as T;
}

const many = <T>(docs: Doc[]) => docs.map((d) => plain<T>(d)!);
const ok = (id: string) => isValidObjectId(id);

function assessmentOut(doc: Doc | null): Assessment | null {
  type StoredFactor = Omit<AssessmentFactor, "key"> & { factor?: AssessmentFactor["key"]; key?: AssessmentFactor["key"] };
  const raw = plain<Omit<Assessment, "factors"> & { factors: StoredFactor[]; subScores?: unknown }>(doc);
  if (!raw) return null;
  const { subScores: _s, factors, ...rest } = raw;
  // Stored as `factor` (collection field name in the spec); exposed as `key`.
  return { ...rest, factors: factors.map(({ factor, key, ...f }) => ({ ...f, key: (factor ?? key)! })) };
}

export const mongoRepo: Repo = {
  kind: "mongo",

  async findUserByEmail(email) {
    await connectDb();
    return plain<User>(await UserModel.findOne({ email: email.toLowerCase() }).lean<Doc>());
  },
  async getUser(id) {
    if (!ok(id)) return null;
    await connectDb();
    const u = plain<User>(await UserModel.findById(id).lean<Doc>());
    return u ? { ...u, preferences: { ...DEFAULT_PREFERENCES, ...u.preferences } } : null;
  },
  async createUser(data) {
    await connectDb();
    const created = await UserModel.create({ ...data, email: data.email.toLowerCase() });
    return plain<User>(created.toObject() as Doc)!;
  },
  async updateUser(id, patch) {
    if (!ok(id)) return null;
    await connectDb();
    return plain<User>(await UserModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean<Doc>());
  },
  async deleteUserAndData(userId) {
    if (!ok(userId)) return;
    await connectDb();
    const profile = await SmeProfileModel.findOne({ userId }).lean<Doc>();
    if (profile) {
      const smeId = profile._id;
      await Promise.all([
        FinancialRecordModel.deleteMany({ smeId }),
        RiskAssessmentModel.deleteMany({ smeId }),
        RecommendationModel.deleteMany({ smeId }),
        DocumentModel.deleteMany({ smeId }),
        ReportModel.deleteMany({ smeId }),
      ]);
      await SmeProfileModel.deleteOne({ _id: smeId });
    }
    await UserModel.deleteOne({ _id: userId });
  },

  async listStaleDemoUsers(createdBefore, limit) {
    await connectDb();
    const docs = await UserModel.find({ provider: "demo", createdAt: { $lt: new Date(createdBefore) } })
      .sort({ createdAt: 1 })
      .limit(limit)
      .select({ _id: 1 })
      .lean<Doc[]>();
    return docs.map((d) => String(d._id));
  },

  async getProfileByUser(userId) {
    if (!ok(userId)) return null;
    await connectDb();
    return plain<SmeProfile>(await SmeProfileModel.findOne({ userId }).lean<Doc>());
  },
  async upsertProfile(userId, data) {
    await connectDb();
    const doc = await SmeProfileModel.findOneAndUpdate(
      { userId },
      { $set: { ...data, userId } },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    ).lean<Doc>();
    return plain<SmeProfile>(doc)!;
  },

  async listRecords(smeId) {
    if (!ok(smeId)) return [];
    await connectDb();
    return many<FinancialRecord>(await FinancialRecordModel.find({ smeId }).sort({ periodEnd: 1 }).lean<Doc[]>());
  },
  async getRecord(smeId, id) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return plain<FinancialRecord>(await FinancialRecordModel.findOne({ _id: id, smeId }).lean<Doc>());
  },
  async createRecord(smeId, data) {
    await connectDb();
    const doc = await FinancialRecordModel.create({ ...data, smeId });
    return plain<FinancialRecord>(doc.toObject() as Doc)!;
  },

  async listAssessments(smeId) {
    if (!ok(smeId)) return [];
    await connectDb();
    const docs = await RiskAssessmentModel.find({ smeId }).sort({ createdAt: -1 }).lean<Doc[]>();
    return docs.map((d) => assessmentOut(d)!);
  },
  async getAssessment(smeId, id) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return assessmentOut(await RiskAssessmentModel.findOne({ _id: id, smeId }).lean<Doc>());
  },
  async latestAssessment(smeId) {
    if (!ok(smeId)) return null;
    await connectDb();
    return assessmentOut(await RiskAssessmentModel.findOne({ smeId }).sort({ createdAt: -1 }).lean<Doc>());
  },
  async createAssessment(data) {
    await connectDb();
    const doc = await RiskAssessmentModel.create({
      ...data,
      factors: data.factors.map(({ key, ...f }) => ({ ...f, factor: key })),
      subScores: Object.fromEntries(data.factors.map((f) => [f.key, f.subScore])),
    });
    return assessmentOut(doc.toObject() as Doc)!;
  },

  async listRecommendations(smeId, assessmentId) {
    if (!ok(smeId) || !ok(assessmentId)) return [];
    await connectDb();
    return many<Recommendation>(await RecommendationModel.find({ smeId, assessmentId }).sort({ priority: 1 }).lean<Doc[]>());
  },
  async replaceRecommendations(smeId, assessmentId, recs) {
    await connectDb();
    await RecommendationModel.deleteMany({ smeId, assessmentId });
    const docs = await RecommendationModel.insertMany(recs.map((r) => ({ ...r, smeId, assessmentId })));
    return docs.map((d) => plain<Recommendation>(d.toObject() as Doc)!);
  },
  async setRecommendationStatus(smeId, id, status) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return plain<Recommendation>(
      await RecommendationModel.findOneAndUpdate({ _id: id, smeId }, { $set: { status } }, { returnDocument: "after" }).lean<Doc>(),
    );
  },

  async listDocuments(smeId) {
    if (!ok(smeId)) return [];
    await connectDb();
    return many<DocumentRecord>(await DocumentModel.find({ smeId }).sort({ uploadedAt: -1 }).limit(50).lean<Doc[]>());
  },
  async getDocument(smeId, id) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return plain<DocumentRecord>(await DocumentModel.findOne({ _id: id, smeId }).lean<Doc>());
  },
  async createDocument(data) {
    await connectDb();
    const doc = await DocumentModel.create(data);
    return plain<DocumentRecord>(doc.toObject() as Doc)!;
  },
  async updateDocument(smeId, id, patch) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return plain<DocumentRecord>(
      await DocumentModel.findOneAndUpdate({ _id: id, smeId }, { $set: patch }, { returnDocument: "after" }).lean<Doc>(),
    );
  },

  async listReports(smeId) {
    if (!ok(smeId)) return [];
    await connectDb();
    return many<ReportRecord>(await ReportModel.find({ smeId }).sort({ generatedAt: -1 }).limit(50).lean<Doc[]>());
  },
  async getReport(smeId, id) {
    if (!ok(smeId) || !ok(id)) return null;
    await connectDb();
    return plain<ReportRecord>(await ReportModel.findOne({ _id: id, smeId }).lean<Doc>());
  },
  async createReport(data) {
    await connectDb();
    const doc = await ReportModel.create(data);
    return plain<ReportRecord>(doc.toObject() as Doc)!;
  },
};
