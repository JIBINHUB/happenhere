import { redirect } from "next/navigation";

/** Short address for the login page used by organisers (and later staff). */
export default function Login() {
  redirect("/organise/dashboard");
}
