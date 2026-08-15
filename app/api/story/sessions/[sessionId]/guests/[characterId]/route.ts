import { NextResponse } from "next/server";
import { getStorySession, removeGuestCharacter, toStorySessionSummary } from "@/lib/storyStore";
import { StorySessionSummary } from "@/types/story";

// DELETE /api/story/sessions/:sessionId/guests/:characterId -> 세션에서 Guest Character를
// 제거한다. app/api/reminders/[id]/route.ts와 동일한 Promise<{ ... }> params 관례를 쓴다.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ sessionId: string; characterId: string }> }
) {
  const { sessionId, characterId } = await params;

  const result = removeGuestCharacter(sessionId, characterId);
  if (!result.ok) {
    if (result.reason === "session_not_found") {
      return NextResponse.json({ error: "존재하지 않는 세션입니다." }, { status: 404 });
    }
    return NextResponse.json(
      { error: "초대된 게스트를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const session = getStorySession(sessionId)!;
  const summary: StorySessionSummary = toStorySessionSummary(session);
  return NextResponse.json({ session: summary });
}
