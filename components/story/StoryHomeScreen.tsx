import Link from "next/link";
import { Story, StorySessionSummary } from "@/types/story";
import { ContinueSessionCard } from "./ContinueSessionCard";
import { StoryCard } from "./StoryCard";
import { StoryHistoryList } from "./StoryHistoryList";

/**
 * Story Mode 홈 화면 — 이어서 하기 / 내 스토리 기록 / 새로운 Story 시작. lib/stories.ts의
 * STORIES와 lib/storyStore.ts의 세션 요약을 그대로 렌더링한다(app/story/page.tsx가 서버
 * 컴포넌트로 직접 조회해서 넘겨준다). Chat Mode의 HomeScreen.tsx(폴링/리마인더 벨/
 * 스포트라이트)와 달리 폴링이나 proactive 알림이 없어 훨씬 단순하다.
 */
export function StoryHomeScreen({
  stories,
  sessions,
}: {
  stories: Story[];
  sessions: StorySessionSummary[];
}) {
  // sessions는 이미 updatedAt 내림차순(lib/storyStore.ts). 맨 앞이 "이어서 하기" 대상이고,
  // "내 스토리 기록"에서는 중복 표시를 피하기 위해 그 뒤부터 보여준다.
  const [latestSession, ...restSessions] = sessions;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <header className="flex items-center gap-3 border-b border-neutral-200 px-4 py-4">
        <Link
          href="/"
          aria-label="채팅 모드로 돌아가기"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl text-neutral-600 hover:bg-neutral-100"
        >
          ‹
        </Link>
        <h1 className="text-lg font-bold text-neutral-900">스토리</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-4">
        {latestSession && (
          <div className="mb-5">
            <ContinueSessionCard session={latestSession} />
          </div>
        )}

        {restSessions.length > 0 && (
          <div className="mb-5">
            <p className="pb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
              내 스토리 기록
            </p>
            <StoryHistoryList sessions={restSessions} />
          </div>
        )}

        <p className="pb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
          새로운 Story 시작
        </p>
        <div className="grid grid-cols-2 gap-3">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      </div>
    </div>
  );
}
