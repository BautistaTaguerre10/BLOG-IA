import ResourceDetailApp from "@/features/resources/resource-detail";

export default async function ResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResourceDetailApp resourceId={id} />;
}
