import { ResubmitPhotosFlow } from "@/components/student-registration/ResubmitPhotosFlow";

export default async function RegisterResubmitQueryPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResubmitPhotosFlow token={token ?? null} />;
}
