export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
import AppointmentManagementPage from "@/components/scheduling/AppointmentManagementPage";
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <AppointmentManagementPage token={token} />;
}
