import { NextRequest, NextResponse } from "next/server";
import { getStoryById } from "@/lib/stories";
import { chatInStory } from "@/lib/storyClaude";
import {
  addStoryMessage,
  getOrCreateLatestActiveSession,
  getSessionMessages,
  getStorySession,
} from "@/lib/storyStore";
import { Story, StoryChatResponse, StorySession } from "@/types/story";

// Story Mode의 유일한 진행 API. Reminder/Time Awareness/scheduler/Chat store/Chat API
// (lib/store.ts, lib/scheduler.ts, lib/reminderGuard.ts, lib/time.ts,
// lib/interactionTime.ts, app/api/chat/route.ts)를 전혀 import하지 않는다 — Story Mode는
// 이 파이프라인들과 완전히 독립적으로 동작한다.
export async function POST(req: NextRequest) {
  let body: { sessionId?: string; storyId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청 본문입니다." }, { status: 400 });
  }

  const { sessionId, storyId, message } = body;
  if ((!sessionId && !storyId) || !message || !message.trim()) {
    return NextResponse.json(
      { error: "sessionId(또는 storyId)와 message는 필수입니다." },
      { status: 400 }
    );
  }

  const trimmedMessage = message.trim();

  let story: Story | undefined;
  let session: StorySession;

  if (sessionId) {
    // 정상 경로: 클라이언트가 URL에서 얻은 구체적인 sessionId를 명시적으로 전달한다.
    const found = getStorySession(sessionId);
    if (!found) {
      return NextResponse.json({ error: "존재하지 않는 세션입니다." }, { status: 404 });
    }
    session = found;
    story = getStoryById(session.storyId);
    if (!story) {
      return NextResponse.json({ error: "존재하지 않는 스토리입니다." }, { status: 404 });
    }
  } else {
    // 레거시 fallback: storyId만 받은 구버전 호출. 이 경로는 "실제 진행 요청"이므로
    // 활성 세션이 없으면 여기서 새로 만든다(POST이기 때문에 허용됨 — GET 조회 경로와는 다르다).
    story = getStoryById(storyId!);
    if (!story) {
      return NextResponse.json({ error: "존재하지 않는 스토리입니다." }, { status: 404 });
    }
    session = getOrCreateLatestActiveSession(storyId!);
  }

  const history = getSessionMessages(session.id);
  const userMsg = addStoryMessage(session.id, "user", trimmedMessage);

  let replyText: string;
  try {
    replyText = await chatInStory(story, session, history, trimmedMessage);
  } catch (err) {
    console.error("[api/story/turn] Claude 호출 실패:", err);
    return NextResponse.json(
      { error: "스토리 응답 생성에 실패했습니다. API 키/네트워크를 확인해주세요." },
      { status: 502 }
    );
  }

  const assistantMsg = addStoryMessage(session.id, "assistant", replyText);

  const responseBody: StoryChatResponse = {
    userMessage: userMsg,
    reply: assistantMsg,
    sessionId: session.id,
  };

  return NextResponse.json(responseBody);
}
