import { saveSchedulingEventType } from "@/services/scheduling-event-types";
import { schedulingResponse } from "@/services/scheduling-access";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return schedulingResponse(async () =>
    saveSchedulingEventType(await request.json(), (await params).id),
  );
}
