import { redirect } from "next/navigation";

/** Short address for the organiser dashboard. */
export default function Dashboard() {
  redirect("/organise/dashboard");
}
