import { schedulingResponse } from "@/services/scheduling-access";
import { schedulingReport } from "@/services/scheduling-reporting";
export async function GET(request: Request) {
  return schedulingResponse(() => schedulingReport(request));
}
