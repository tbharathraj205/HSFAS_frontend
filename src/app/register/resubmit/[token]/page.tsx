import { ResubmitPhotosFlow } from "@/components/student-registration/ResubmitPhotosFlow";

export default async function RegisterResubmitTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ResubmitPhotosFlow token={decodeURIComponent(token)} />;
}
