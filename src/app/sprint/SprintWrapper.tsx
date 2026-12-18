/** @jsxImportSource @emotion/react */
"use client";

import { TRACK_MAP } from "@/lib/tracks";
import { useEffect } from "react";
import { useTrack } from "@/contexts/TrackContext";
import { useAuth } from "@/hooks/useAuth";
import { css } from "@emotion/react";
import SprintClient from "./SprintClient";
import * as Shared from "@/styles/shared";
import { C } from "@/styles/tokens";
import { Question } from "@/types/question";

const bg = css`
  min-height: 100vh;
  background: ${C.bg};
`;

export interface SprintWrapperProps {
  subject: import("@/lib/tracks").Track;
  allQuestions?: {
    theory: Question[];
    output: Question[];
    debug: Question[];
  };
}

export default function SprintWrapper({
  allQuestions,
  subject,
}: SprintWrapperProps) {
  const { user, progress, loading } = useAuth();
  const { setTrack } = useTrack();
  useEffect(() => {
    if (new URLSearchParams(location.search).get("track") === subject)
      setTrack(subject);
  }, [setTrack, subject]);

  if (loading) {
    return (
      <div

        style={{
          display: "flex", flexDirection:"column", padding:"2rem",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <h1 className="doc-h1">{TRACK_MAP[subject].label} Interview Sprint</h1>
        <div css={Shared.spinner}>
          <div css={Shared.spinnerDot} />
        </div>
      </div>
    );
  }

  return (
    <div css={bg}>
      <SprintClient
        key={subject + ":" + (user?.uid ?? "guest")}
        subject={subject}
        uid={user?.uid}
        isPro={progress?.isPro}
        allQuestions={allQuestions}
      />
    </div>
  );
}
