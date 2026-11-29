import { notFound } from "next/navigation";
import { REQUESTS, getRequest } from "@/lib/data";
import { RequestDetail } from "./request-detail";

export function generateStaticParams() {
  return REQUESTS.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const r = getRequest((await params).id);
  return r ? { title: r.title, description: r.summary } : {};
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const r = getRequest((await params).id);
  if (!r) notFound();
  return <RequestDetail r={r} />;
}
