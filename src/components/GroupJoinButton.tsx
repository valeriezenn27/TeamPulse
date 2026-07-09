"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function GroupJoinButton({ groupId, isMember }: { groupId: string; isMember: boolean }) {
  const router = useRouter();
  const [member, setMember] = useState(isMember);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/groups/${groupId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update membership.");
      setMember(data.member);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant={member ? "secondary" : "primary"} disabled={busy} onClick={toggle}>
        {member ? "Leave" : "Join"}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
