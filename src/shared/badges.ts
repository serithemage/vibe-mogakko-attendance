import type { BadgeDefinition } from './types';

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    code: 'first_step',
    name: '첫 발걸음',
    emoji: '🌱',
    category: '누적',
    description: '첫 모각코 출석 완료 (1회)',
  },
  {
    code: 'streak_3',
    name: '작심삼일 돌파',
    emoji: '🔥',
    category: '스트릭',
    description: '3회 연속 출석 달성',
  },
  {
    code: 'streak_6',
    name: '꾸준함의 미학',
    emoji: '⚡',
    category: '스트릭',
    description: '6회 연속 출석 (2주 연속 개근)',
  },
  {
    code: 'streak_12',
    name: '바이브 마스터',
    emoji: '👑',
    category: '스트릭',
    description: '12회 연속 출석 (4주 연속 개근)',
  },
  {
    code: 'total_10',
    name: '단골 멤버',
    emoji: '🏅',
    category: '누적',
    description: '누적 10회 출석 달성',
  },
  {
    code: 'total_30',
    name: '모각코 베테랑',
    emoji: '🏆',
    category: '누적',
    description: '누적 30회 출석 달성',
  },
  {
    code: 'monthly_perfect',
    name: '이달의 개근왕',
    emoji: '💎',
    category: '월간',
    description: '특정 월의 열린 세션 100% 출석',
  },
  {
    code: 'retro_10',
    name: '회고 장인',
    emoji: '📝',
    category: '회고',
    description: '회고(체크아웃) 누적 10회 작성',
  },
  {
    code: 'cheer_30',
    name: '응원단장',
    emoji: '📣',
    category: '커뮤니티',
    description: '다른 멤버에게 이모지 리액션 누적 30회 전달',
  },
];
