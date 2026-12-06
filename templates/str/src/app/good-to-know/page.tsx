import type { Metadata } from "next";
import { HouseRules } from "@/components/house-rules";

export const metadata: Metadata = { title: "Good to know" };

export default function GoodToKnow() {
  return (
    <div className="page">
      <h1>Good to know</h1>
      <HouseRules />
    </div>
  );
}
