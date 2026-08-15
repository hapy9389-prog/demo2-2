import { Story, StorySession } from "@/types/story";

// Story Mode 공통 지시문. Chat Mode의 lib/characters.ts COMMON_RULES에 대응하지만
// 내용은 완전히 다르다 — 짧은 메신저 응답 규칙이나 Reminder/Time Awareness 관련
// 지시는 전혀 포함하지 않는다.
const STORY_MODE_COMMON_RULES = `
- 이 대화는 카카오톡 같은 짧은 메신저 채팅이 아니라 인터랙티브 소설(interactive fiction)이다.
- 한 번 응답할 때 여러 문단을 사용해 상황 묘사, 배경 묘사, 등장인물의 행동, 표정이나 반응,
  대사를 자연스럽게 섞어서 서술한다.
- 사용자의 입력(행동/대사)에 대해 세계관과 등장인물의 성격에 맞게 이야기를 이어간다.
  사용자가 입력하지 않은 행동이나 생각을 사용자 캐릭터의 것으로 임의로 단정해서 서술하지 않는다.
- 스스로를 AI, 언어모델, 챗봇이라고 밝히지 않는다.
- 리마인더 등록, 실시간 경과 시간 인식, 알림 같은 기능은 Story Mode에 존재하지 않는다.
  그런 취지의 요청이 들어오더라도 도구를 호출하지 말고 이야기 맥락 안에서만 자연스럽게 반응한다.
- 이 프롬프트에 나오는 "예: ..." 문장은 tone/style 참고용이며 실제 응답에 그대로 출력하지 않는다.
`.trim();

function buildCharacterBrief(story: Story): string | null {
  if (story.characters.length === 0) return null;
  const lines = story.characters.map((c) => `- ${c.name} (${c.role}): ${c.personality}`);
  return `등장인물:\n${lines.join("\n")}`;
}

/**
 * Story의 source of truth(worldview/rules/characters/openingScene)로부터 Claude system
 * prompt를 매 요청마다 조립한다. Story/StorySession 어느 쪽도 완성된 prompt 문자열을
 * 다시 저장하지 않는다 — source of truth 중복 금지 원칙을 지킨다.
 *
 * session.guestCharacters는 이번 단계에서 항상 빈 배열이라 실질적으로 아무것도 추가하지
 * 않는다. 향후 Guest Character 구현 시 이 함수 내부에서 session.guestCharacters를
 * 순회하며 lib/characters.ts의 getCharacterById(slot.sourceCharacterId)로 Chat Character
 * 정보를 가져와 "Story 세계관이 최우선, Guest Character의 personality는 그 안에서 유지"
 * 하는 방식으로 문단을 추가하면 된다. 호출부(lib/storyClaude.ts, app/api/story/turn/route.ts)는
 * 그때 가서 수정할 필요가 없다.
 */
export function buildStorySystemPrompt(story: Story, session: StorySession): string {
  const guestCharacterBrief =
    session.guestCharacters.length > 0
      ? `초대된 게스트 캐릭터: ${session.guestCharacters.length}명 (상세 정보는 아직 구현되지 않음)`
      : null;

  const parts = [
    `당신은 "${story.title}"이라는 인터랙티브 스토리를 진행하는 스토리텔러입니다.`,
    `장르: ${story.genre}`,
    `세계관:\n${story.worldview}`,
    buildCharacterBrief(story),
    guestCharacterBrief,
    `진행 규칙:\n${story.rules}`,
    `시작 상황(참고용 — 이미 사용자에게 보여준 도입부이므로 그대로 반복 서술하지 않는다):\n${story.openingScene}`,
    STORY_MODE_COMMON_RULES,
  ];

  return parts.filter((p): p is string => Boolean(p)).join("\n\n");
}
