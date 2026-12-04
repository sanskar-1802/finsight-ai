import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatFactorValue } from "@/lib/factorDisplay";
import { FIELDS } from "@/lib/validations/fields";
import { DISCLAIMER, rs, type ReportData } from "@/lib/services/report.service";
import type { FactorResult } from "@/lib/services/riskEngine";

/** PDF risk report. Plain layout, brand cobalt for headings, band colours for the score. */

const COBALT = "#2f5bd3";
const MUTED = "#6b6b6b";
const BAND: Record<string, string> = {
  Low: "#0f8a7e",
  Moderate: "#b7791f",
  High: "#d9622b",
  Critical: "#d32f2f",
};

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#1a1a1a", lineHeight: 1.45 },
  brand: { fontSize: 11, color: COBALT, fontFamily: "Helvetica-Bold", marginBottom: 18 },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", color: COBALT, marginTop: 18, marginBottom: 8 },
  muted: { color: MUTED },
  scoreRow: { flexDirection: "row", alignItems: "flex-end", marginTop: 14, marginBottom: 6 },
  score: { fontSize: 40, fontFamily: "Helvetica-Bold" },
  tag: { marginLeft: 12, marginBottom: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2, color: "#fff", fontFamily: "Helvetica-Bold" },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e2e2", paddingVertical: 5 },
  th: { fontFamily: "Helvetica-Bold" },
  card: { marginBottom: 10, padding: 10, backgroundColor: "#f4f6fc", borderRadius: 4 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, fontSize: 8, color: MUTED },
});

function asFactor(f: ReportData["assessment"]["factors"][number]): FactorResult {
  return {
    key: f.key,
    name: f.name,
    formula: f.formula,
    unit: f.unit,
    value: f.metricValue,
    goodThreshold: f.goodThreshold,
    badThreshold: f.badThreshold,
    subScore: f.subScore,
    baseWeight: f.weight,
    weight: f.weight,
    points: f.points,
    direction: f.points > 0 ? "raises" : f.points < 0 ? "lowers" : "neutral",
  };
}

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function ReportDocument({ data }: { data: ReportData }) {
  const { profile, assessment: a, record, recommendations, history, sections } = data;
  const has = (x: string) => sections.includes(x as never);
  const factors = [...a.factors].sort((x, y) => Math.abs(y.points) - Math.abs(x.points));

  return (
    <Document title={`FinSight AI risk report, ${profile.businessName}`} author="FinSight AI">
      <Page size="A4" style={s.page}>
        <Text style={s.brand}>FinSight AI</Text>
        <Text style={s.h1}>Financial risk report</Text>
        <Text style={s.muted}>
          {profile.businessName}, {profile.industry}, {profile.location}. Assessed {date(a.createdAt)}, data period {date(a.periodStart)} to {date(a.periodEnd)}.
        </Text>

        {has("summary") && (
          <View>
            <View style={s.scoreRow}>
              <Text style={s.score}>{a.riskScore}</Text>
              <Text style={[s.muted, { marginBottom: 8, marginLeft: 4 }]}>/ 100</Text>
              <Text style={[s.tag, { backgroundColor: BAND[a.category] }]}>{a.category} risk</Text>
            </View>
            <Text>Score = 50 {signed(a.raisesTotal)} {signed(a.lowersTotal)} = {a.riskScore}. Confidence {a.confidenceLevel} ({a.availableFactors} of {a.totalFactors} inputs).</Text>
            <Text style={{ marginTop: 6 }}>{a.summary}</Text>
            <Text style={{ marginTop: 4 }}>{a.insight}</Text>
            {history.length > 1 && (
              <Text style={[s.muted, { marginTop: 6 }]}>
                Score history: {[...history].reverse().map((h) => `${date(h.createdAt)} ${h.riskScore}`).join(", ")}.
              </Text>
            )}
          </View>
        )}

        {has("factors") && (
          <View>
            <Text style={s.h2}>Why the score is {a.riskScore}</Text>
            {factors.map((f) => (
              <View key={f.key} style={s.card} wrap={false}>
                <Text style={s.th}>
                  {f.name}: {signed(f.points)} points, {f.points > 0 ? "raises risk" : f.points < 0 ? "lowers risk" : "no effect"}
                </Text>
                <Text style={s.muted}>{formatFactorValue(asFactor(f))}. Formula: {f.formula}. Weight {Math.round(f.weight * 100)}%.</Text>
                <Text style={{ marginTop: 3 }}>{f.explanation}</Text>
              </View>
            ))}
          </View>
        )}

        {has("recommendations") && recommendations.length > 0 && (
          <View>
            <Text style={s.h2}>What to focus on</Text>
            {recommendations.map((r) => (
              <View key={r.id} style={s.card} wrap={false}>
                <Text style={s.th}>
                  {r.priority}. {r.title} ({r.impact} impact, {signed(r.expectedPoints)} points){r.status === "completed" ? ", completed" : ""}
                </Text>
                <Text style={s.muted}>{r.problem}</Text>
                <Text style={{ marginTop: 3 }}>{r.why}</Text>
                <Text style={{ marginTop: 3 }}>Action: {r.action}</Text>
                <Text style={{ marginTop: 3 }}>Expected impact: {r.expectedImpact}</Text>
              </View>
            ))}
          </View>
        )}

        {has("metrics") && record && (
          <View wrap={false}>
            <Text style={s.h2}>Figures used</Text>
            {FIELDS.map((f) => {
              const v = record[f.key];
              const shown = v === null ? "Not given" : f.unit === "rupees" ? rs(v) : f.unit === "percent" ? `${v}%` : String(v);
              return (
                <View key={f.key} style={s.row}>
                  <Text style={{ flex: 2 }}>{f.label}</Text>
                  <Text style={{ flex: 1, textAlign: "right" }}>{shown}</Text>
                </View>
              );
            })}
            <View style={s.row}>
              <Text style={{ flex: 2 }}>Years in operation</Text>
              <Text style={{ flex: 1, textAlign: "right" }}>{profile.yearsInOperation ?? "Not given"}</Text>
            </View>
          </View>
        )}

        {has("trends") && history.length > 1 && (
          <View wrap={false}>
            <Text style={s.h2}>Score over time</Text>
            {[...history].reverse().map((h) => (
              <View key={h.createdAt} style={s.row}>
                <Text style={{ flex: 2 }}>{date(h.createdAt)}</Text>
                <Text style={{ flex: 1, textAlign: "right" }}>{h.riskScore}, {h.category}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={s.footer} fixed>
          {DISCLAIMER} Generated {date(data.generatedAt)}.
        </Text>
      </Page>
    </Document>
  );
}

export function renderReportPdf(data: ReportData): Promise<Buffer> {
  return renderToBuffer(<ReportDocument data={data} />);
}
