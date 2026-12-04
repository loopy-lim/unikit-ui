export const editorNotebook = (sections: number) => Array.from({ length: sections }, (_, i) => [
  `## 현장 기록 ${i + 1} · Release review 🗒️`,
  `초안 ${i + 1}: **설정 검토**, _다시 시도_, ~~보류~~, [참고 자료](https://example.org/release/${i + 1} "Notes"). 배포 상태와 사용자 피드백을 함께 확인해요.`,
  `- 휴대폰에서 로그인과 검색 확인\n  - 느린 연결에서 알림 확인\n  - \\*별표\\*와 연속 입력도 확인\n- 저장 후 문서를 다시 열어 봐요.`,
  `3. 이슈를 분류해요.\n4. 다음 릴리스 후보를 정리해요.`,
  `> **담당자 ${i + 1}**: 앱 복귀 후 마지막 편집을 확인해요.\n>\n> 이 항목은 다음 주에도 이어서 살펴봐요.`,
  `\`\`\`ts\nconst entry = { id: ${i + 1}, status: "pending" };\nawait review(entry);\n\`\`\``,
  `검증 메모: [링크](https://example.org/report) 앞의 느낌표 ![문서는 여기에](https://example.org/docs), 인라인 \`code\`, 한글과 이모지 🧪.  \n두 번째 줄도 이어서 확인해요.`,
  ...(i % 7 === 0 ? ["<p></p>", "<p></p>", "---"] : []),
].join("\n\n")).join("\n\n");
