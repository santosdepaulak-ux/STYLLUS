import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatures } from "@/lib/features";

export default async function HomePage() {
  const session = await auth();
  if (!session?.user) redirect("/entrar");
  if (session.user.role === "ADMIN") redirect("/admin/agenda");
  const features = await getFeatures();
  redirect(features.home ? "/inicio" : features.profile ? "/perfil" : "/agendar");
}
