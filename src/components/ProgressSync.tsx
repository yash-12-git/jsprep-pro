"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { retryProgress, unsavedCount } from "@/lib/questions";

export default function ProgressSync() {
  const uid = useAuth().user?.uid;
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    setWaiting(false);
    if (!uid) return;
    const retry = () => {
      void retryProgress(uid);
    };
    const check = () => setWaiting(unsavedCount(uid) > 0);
    window.addEventListener("online", retry);
    window.addEventListener("jsprep-progress", check);
    retry();
    return () => {
      window.removeEventListener("online", retry);
      window.removeEventListener("jsprep-progress", check);
    };
  }, [uid]);
  return uid && waiting ? (
    <div role="alert" style={{ padding: 12, textAlign: "center" }}>
      Progress hasn’t synced yet.{" "}
      <button className="link" onClick={() => retryProgress(uid)}>
        Retry
      </button>
    </div>
  ) : null;
}
