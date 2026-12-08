import TeamSchedulingDashboard from '@/components/scheduling/TeamSchedulingDashboard';
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const {tab}=await searchParams;return <TeamSchedulingDashboard initialSection={tab==='appointments'||tab==='hours'?tab:'pages'}/>;}
