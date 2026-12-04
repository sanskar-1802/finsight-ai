import { parseJson, withContext } from "@/lib/api";
import { saveRecord } from "@/lib/services/financial.service";
import { financialRecordSchema } from "@/lib/validations/schemas";

export const POST = withContext(
  async (ctx, req) => {
    const { data, error } = await parseJson(req, financialRecordSchema);
    if (error) return error;
    const record = await saveRecord(ctx, data);
    return Response.json({ record }, { status: 201 });
  },
  { needsProfile: true },
);
