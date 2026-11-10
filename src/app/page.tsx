import { redirect } from "next/navigation";

// Visitors land on the shop (owner decision, 2026-11-06). Sign-in is requested at checkout.
export default function Home() {
  redirect("/shop");
}
