// 채용 담당자가 먼저 볼 대표작. 목록과 본문 맨 앞에 두고 나머지는 접는다. 첫 랜덤 뽑기도 여기서 나온다
export const stars = ['luluat', 'migrate', 'nova', 'evpay'];
// 자판기 한 칸에 하나씩 들어가는 프로젝트. 상자 색은 회사를 뜻한다
const C = { A: { bg: '#ff5a1f', fg: '#ffffff' }, B: { bg: '#1d2126', fg: '#ffffff' }, C: { bg: '#ffffff', fg: '#1d2126', band: '#ff5a1f' }, D: { bg: '#d3d8dd', fg: '#1d2126' } };
export const rows = [
  { row: 'A', name: '룰루랩', term: '2026.08 ~ 현재', sum: '피부과 시술 비교 웹 출시, 서버 이관 약 9일' },
  { row: 'B', name: '에바', term: '2024.07 ~ 2026.08', sum: '전기차 충전 앱과 운영 백오피스의 프론트엔드' },
  { row: 'C', name: '디벨로퍼그룹', term: '2021.08 ~ 2023.11', sum: '무인 매장 키오스크와 앱 개발' },
  { row: 'D', name: '개인 프로젝트', term: '', sum: '토스 미니앱 4개 출시, 오픈소스 도구' },
];
export const items = [
  { row: 'A', id: 'luluat', label: 'luluat', line: '서울 피부과 시술 비교 웹' },
  { row: 'A', id: 'migrate', label: '서버 이관', line: 'Supabase, Vercel에서 Go, AWS로' },
  { row: 'A', id: 'spec', label: 'spec MCP', line: '기획서를 근거로 답하는 사내 AI 도구' },
  { row: 'B', id: 'nova', label: 'NOVA', line: '전기차 충전 플랫폼 운영 관리자 웹' },
  { row: 'B', id: 'evpay', label: 'EV PAY', line: '전기차 충전 앱' },
  { row: 'B', id: 'sticker', label: '스티커 에디터', line: '충전기 스티커 커스텀 에디터' },
  { row: 'C', id: 'gate', label: '전담GATE', line: '전자담배 무인 매장 키오스크' },
  { row: 'C', id: 'ifa', label: 'IFA 2023', line: '독일 현지 삼성 경품 추첨 이벤트' },
  { row: 'C', id: 'resort', label: '영광리조트', line: '수영장 평상, 사물함 키오스크' },
  { row: 'C', id: 'therapy', label: '테라피', line: '강사 예약 키오스크' },
  { row: 'C', id: 'momu', label: '모무 골프', line: '실내골프 예약 앱' },
  { row: 'C', id: 'style', label: '스타일자판기', line: '결제부터 상품 배출까지 잇는 키오스크' },
  { row: 'D', id: 'cltree', label: 'Cltree', line: 'Claude Code와 나란히 쓰는 파일 트리' },
  { row: 'D', id: 'pangpang', label: '팡팡상자', line: '픽셀 캐릭터를 모으는 미니앱' },
  { row: 'D', id: 'drink', label: '꿀꺽', line: '물 마신 기록과 친구 챌린지' },
  { row: 'D', id: 'myeongdang', label: '마이명당', line: '사주 풀이와 유료 리포트' },
  { row: 'D', id: 'halrae', label: '할래말래', line: '동전을 던져 결정하는 미니앱' },
  { row: 'D', id: 'wiki', label: '프로필 위키', line: '이력을 채팅으로 알려 주는 앱' },
].map(i => ({ ...i, ...C[i.row], star: stars.includes(i.id) }));
