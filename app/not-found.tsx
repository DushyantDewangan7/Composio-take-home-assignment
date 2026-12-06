import Link from "next/link";
import { FileQuestionMark } from "lucide-react";

export default function NotFound() {
  return (
    <div className="live">
      <div className="live-head">
        <FileQuestionMark size={28} strokeWidth={1.5} aria-hidden="true" />
        <h1>No guide here</h1>
      </div>
      <p className="live-sub">
        This guide does not exist, or the agent wrote it more than 30 days ago and it has expired.{" "}
        <Link href="/#check">Check the app again</Link> to get a fresh one.
      </p>
    </div>
  );
}
