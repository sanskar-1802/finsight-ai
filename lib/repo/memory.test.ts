import { beforeEach, describe, expect, it } from "vitest";
import { createDemoAccount, DEMO_TTL_MS } from "@/lib/repo";
import { recordTrends, demoTrends } from "@/lib/services/trend.service";
import { DEFAULT_PREFERENCES } from "@/lib/types";
import { memoryRepo, resetMemoryStore } from "./memory";

beforeEach(() => {
  resetMemoryStore();
});

const profileInput = {
  businessName: "Sharma Textiles",
  industry: "Manufacturing" as const,
  businessType: "Proprietorship" as const,
  yearsInOperation: 3,
  employees: 12,
  location: "Surat",
  primaryMarket: "National" as const,
  annualRevenue: 2_000_000,
};

describe("demo accounts", () => {
  it("creates ABC Enterprises with four assessments, newest 42", async () => {
    const demo = await createDemoAccount(memoryRepo);
    expect(demo.provider).toBe("demo");
    const profile = (await memoryRepo.getProfileByUser(demo.id))!;
    const assessments = await memoryRepo.listAssessments(profile.id);
    expect(assessments.map((a) => a.riskScore)).toEqual([42, 45, 49, 53]);
    expect(assessments[0].summary).toContain("Profitability is strong");
    expect(assessments[0].textSource).toBe("template");
    const recs = await memoryRepo.listRecommendations(profile.id, assessments[0].id);
    expect(recs).toHaveLength(5);
    expect((await memoryRepo.listReports(profile.id)).map((r) => r.score)).toEqual([42, 45, 49, 53]);
  });

  it("gives each visitor a separate copy", async () => {
    const a = await createDemoAccount(memoryRepo);
    const b = await createDemoAccount(memoryRepo);
    expect(a.id).not.toBe(b.id);
    const pa = (await memoryRepo.getProfileByUser(a.id))!;
    const pb = (await memoryRepo.getProfileByUser(b.id))!;
    const [recA] = await memoryRepo.listRecommendations(pa.id, (await memoryRepo.latestAssessment(pa.id))!.id);
    await memoryRepo.setRecommendationStatus(pa.id, recA.id, "completed");
    const recsB = await memoryRepo.listRecommendations(pb.id, (await memoryRepo.latestAssessment(pb.id))!.id);
    expect(recsB.every((r) => r.status === "open")).toBe(true);
  });

  it("removes demo copies older than 24 hours when a new one is created", async () => {
    const old = await createDemoAccount(memoryRepo);
    const past = new Date(Date.now() - DEMO_TTL_MS - 60_000).toISOString();
    (globalThis as unknown as { __finsightStore: { users: { id: string; createdAt: string }[] } }).__finsightStore.users.find((u) => u.id === old.id)!.createdAt = past;
    await createDemoAccount(memoryRepo);
    expect(await memoryRepo.getUser(old.id)).toBeNull();
    expect(await memoryRepo.getProfileByUser(old.id)).toBeNull();
  });
});

describe("scoping", () => {
  it("never returns another SME's data", async () => {
    const a = await memoryRepo.createUser({ name: "A", email: "a@x.in", provider: "credentials", preferences: DEFAULT_PREFERENCES });
    const b = await memoryRepo.createUser({ name: "B", email: "b@x.in", provider: "credentials", preferences: DEFAULT_PREFERENCES });
    const pa = await memoryRepo.upsertProfile(a.id, profileInput);
    const pb = await memoryRepo.upsertProfile(b.id, { ...profileInput, businessName: "Other" });
    const rec = await memoryRepo.createRecord(pa.id, { periodStart: "2025-01-01", periodEnd: "2025-12-31", source: "manual", revenue: 1, monthlyRevenue: null, operatingExpenses: 1, netProfit: 0, totalAssets: 1, currentAssets: 1, totalLiabilities: 1, currentLiabilities: 1, accountsReceivable: null, accountsPayable: null, cashBalance: 1, totalDebt: null, monthlyEmi: null, interestRate: null, topCustomerShare: null, activeCustomers: null });
    expect(await memoryRepo.getRecord(pb.id, rec.id)).toBeNull();
    expect(await memoryRepo.listRecords(pb.id)).toEqual([]);
    expect(await memoryRepo.getRecord(pa.id, rec.id)).not.toBeNull();
  });

  it("deletes a user and all of their SME's data", async () => {
    const a = await memoryRepo.createUser({ name: "A", email: "a@x.in", provider: "credentials", preferences: DEFAULT_PREFERENCES });
    const pa = await memoryRepo.upsertProfile(a.id, profileInput);
    await memoryRepo.createReport({ smeId: pa.id, assessmentId: "x", score: 1, category: "Low", format: "pdf", sections: ["summary"], fileUrl: null, generatedAt: "" });
    await memoryRepo.deleteUserAndData(a.id);
    expect(await memoryRepo.getUser(a.id)).toBeNull();
    expect(await memoryRepo.getProfileByUser(a.id)).toBeNull();
    expect(await memoryRepo.listReports(pa.id)).toEqual([]);
  });

  it("returns copies, so callers cannot change stored data by accident", async () => {
    const a = await memoryRepo.createUser({ name: "A", email: "a@x.in", provider: "credentials", preferences: DEFAULT_PREFERENCES });
    const copy = (await memoryRepo.getUser(a.id))!;
    copy.name = "Changed";
    expect((await memoryRepo.getUser(a.id))!.name).toBe("A");
  });
});

describe("trends", () => {
  it("demo ranges change the data", () => {
    expect(demoTrends("3m").series.map((p) => p.label)).toEqual(["Sep", "Oct", "Nov"]);
    expect(demoTrends("12m").series).toHaveLength(12);
    expect(demoTrends("12m").stats[0].value).toBe(48.5);
    expect(demoTrends("12m").stats[2].value).toBe(6.2);
    expect(demoTrends("3y").series.map((p) => p.label)).toEqual(["FY24", "FY25", "FY26"]);
  });

  it("real accounts get one point per record within the range", () => {
    const base = { id: "", smeId: "", createdAt: "", source: "manual" as const, monthlyRevenue: null, operatingExpenses: 3_000_000, netProfit: 500_000, totalAssets: 2_000_000, currentAssets: null, totalLiabilities: 1_000_000, currentLiabilities: null, accountsReceivable: null, accountsPayable: null, cashBalance: null, totalDebt: 900_000, monthlyEmi: null, interestRate: null, topCustomerShare: null, activeCustomers: null };
    const t = recordTrends(
      [
        { ...base, periodStart: "2023-01-01", periodEnd: "2023-12-31", revenue: 3_000_000 },
        { ...base, periodStart: "2025-01-01", periodEnd: "2025-12-31", revenue: 3_600_000 },
      ],
      "12m",
      new Date("2026-06-01"),
    );
    expect(t.series).toHaveLength(1);
    expect(t.series[0].revenue).toBe(36);
  });
});
