import type { Metadata } from "next";
import { story, teacher } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <div className="page">
      <h1>About</h1>
      {story ? story.split(/\n{2,}/).map((p) => <p key={p}>{p}</p>) : null}
      {teacher ? <p>{teacher}</p> : null}
    </div>
  );
}
