import {
  listSchedulingEventTypes,
  saveSchedulingEventType,
} from "@/services/scheduling-event-types";
import { schedulingResponse } from "@/services/scheduling-access";
export async function GET() {
  return schedulingResponse(listSchedulingEventTypes);
}
export async function POST(request: Request) {
  return schedulingResponse(
    async () => saveSchedulingEventType(await request.json()),
    201,
  );
}
