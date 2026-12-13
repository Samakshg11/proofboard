import LandingClient from "@/components/LandingClient";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return <LandingClient authError={params.error} />;
}
