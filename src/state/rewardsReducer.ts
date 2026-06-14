import { initialState } from '../data/sampleData'
import type {
  Activity,
  AppState,
  EarnStampPayload,
  NotificationItem,
  Reward,
} from '../types'

type AppAction =
  | { type: 'COMPLETE_ONBOARDING' }
  | { type: 'EARN_STAMP'; payload: EarnStampPayload }
  | { type: 'REDEEM_REWARD'; rewardId: string; cafeName?: string; redeemedAt?: string }
  | { type: 'CLAIM_REFERRAL_REWARD' }
  | { type: 'MARK_NOTIFICATIONS_READ' }
  | { type: 'TOGGLE_PREFERENCE'; key: keyof AppState['preferences'] }
  | { type: 'DISMISS_EVENT' }
  | { type: 'RESET_DEMO' }

export type { AppAction }

const DEFAULT_NOW = '2026-06-14T09:41:00+08:00'

const formatCycle = (cycle: number) => String(cycle).padStart(2, '0')

const createId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

const addDays = (isoDate: string, days: number) => {
  const date = new Date(isoDate)
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

const nowIso = () => {
  const date = new Date()
  return Number.isNaN(date.getTime()) ? DEFAULT_NOW : date.toISOString()
}

const mostRecent = <T extends { happenedAt?: string; createdAt?: string }>(items: T[]) =>
  [...items].sort((a, b) => {
    const aDate = a.happenedAt ?? a.createdAt ?? ''
    const bDate = b.happenedAt ?? b.createdAt ?? ''
    return new Date(bDate).getTime() - new Date(aDate).getTime()
  })

export const selectCardProgress = (state: AppState) => {
  const stampCount = state.card.stamps.length
  const percent = Math.min(100, Math.round((stampCount / state.card.goal) * 100))

  return {
    stampCount,
    remaining: Math.max(0, state.card.goal - stampCount),
    percent,
    isFull: stampCount >= state.card.goal,
  }
}

export const selectAvailableRewards = (state: AppState) =>
  state.rewards.filter((reward) => reward.status === 'available')

export const selectUnreadNotifications = (state: AppState) =>
  state.notifications.filter((notification) => !notification.read).length

export const hydrateState = (value: unknown): AppState => {
  if (!value || typeof value !== 'object') {
    return initialState
  }

  const candidate = value as Partial<AppState>
  if (!candidate.user || !candidate.card || !Array.isArray(candidate.rewards)) {
    return initialState
  }

  return {
    ...initialState,
    ...candidate,
    user: { ...initialState.user, ...candidate.user },
    card: { ...initialState.card, ...candidate.card },
    preferences: { ...initialState.preferences, ...candidate.preferences },
    staffStats: { ...initialState.staffStats, ...candidate.staffStats },
  }
}

const makeUnlockReward = (state: AppState, earnedAt: string): Reward => ({
  id: createId(`reward_cycle_${state.card.cycle}`),
  type: 'stamp-card',
  title: 'Free coffee unlocked',
  description: 'Any handcrafted drink is on us. Redeem at the counter.',
  status: 'available',
  availableFrom: earnedAt,
  expiresAt: addDays(earnedAt, 30),
  code: `FUEL-${formatCycle(state.card.cycle)}-${state.user.memberCode.slice(-4)}`,
  cafeScope: 'All Spirit cafes',
})

const makeActivity = (
  type: Activity['type'],
  title: string,
  detail: string,
  happenedAt: string,
  cafeName?: string,
  amount?: string,
): Activity => ({
  id: createId('activity'),
  type,
  title,
  detail,
  cafeName,
  happenedAt,
  amount,
})

const makeNotification = (
  title: string,
  detail: string,
  createdAt: string,
  tone: NotificationItem['tone'] = 'gold',
): NotificationItem => ({
  id: createId('notification'),
  title,
  detail,
  createdAt,
  read: false,
  tone,
})

const earnStamp = (state: AppState, payload: EarnStampPayload): AppState => {
  const progress = selectCardProgress(state)
  const earnedAt = payload.earnedAt ?? nowIso()

  if (progress.isFull) {
    return {
      ...state,
      lastEvent: {
        kind: 'error',
        title: 'Reward waiting',
        detail: 'Redeem the active free coffee before starting the next card.',
      },
    }
  }

  const stamp = {
    id: createId('stamp'),
    cafeId: payload.cafeId,
    cafeName: payload.cafeName,
    drink: payload.drink,
    earnedAt,
    source: payload.source,
    bonus: payload.bonus,
  }

  const nextCard = {
    ...state.card,
    stamps: [...state.card.stamps, stamp],
  }
  const nextProgress = nextCard.stamps.length
  const unlocked = nextProgress >= state.card.goal
  const reward = unlocked ? makeUnlockReward(state, earnedAt) : undefined
  const activity = makeActivity(
    payload.bonus ? 'bonus-stamp' : 'stamp',
    payload.bonus ? 'Bonus fuel added' : 'Stamp earned',
    payload.drink,
    earnedAt,
    payload.cafeName,
  )
  const unlockActivity = reward
    ? makeActivity(
        'reward-unlocked',
        'Free coffee unlocked',
        '8 stamps completed',
        earnedAt,
        payload.cafeName,
      )
    : undefined

  const notification = reward
    ? makeNotification(
        'Free coffee ready',
        'Your digital card is full. Redeem your reward by the counter.',
        earnedAt,
      )
    : makeNotification(
        `${state.card.goal - nextProgress} stamps to go`,
        'Your next coffee keeps the fuel level climbing.',
        earnedAt,
        'cream',
      )

  return {
    ...state,
    card: nextCard,
    rewards: reward ? [reward, ...state.rewards] : state.rewards,
    history: mostRecent([activity, ...(unlockActivity ? [unlockActivity] : []), ...state.history]),
    notifications: [notification, ...state.notifications],
    staffStats:
      payload.source === 'staff-issued'
        ? {
            ...state.staffStats,
            stampsIssuedToday: state.staffStats.stampsIssuedToday + 1,
            bonusStampsIssued: state.staffStats.bonusStampsIssued + (payload.bonus ? 1 : 0),
          }
        : state.staffStats,
    lastEvent: reward
      ? {
          kind: 'reward-unlocked',
          title: 'Free coffee unlocked',
          detail: 'The card is full. Your reward is ready to pour.',
          rewardId: reward.id,
          stampId: stamp.id,
        }
      : {
          kind: 'stamp-earned',
          title: payload.bonus ? 'Bonus stamp added' : 'Stamp added',
          detail: `${nextProgress} of ${state.card.goal} stamps fueled.`,
          stampId: stamp.id,
        },
  }
}

const redeemReward = (
  state: AppState,
  rewardId: string,
  cafeName = 'Spirit Tanjong Pagar',
  redeemedAt = nowIso(),
): AppState => {
  const reward = state.rewards.find((item) => item.id === rewardId)

  if (!reward || reward.status !== 'available') {
    return {
      ...state,
      lastEvent: {
        kind: 'error',
        title: 'Reward unavailable',
        detail: 'This reward is locked, expired, or already redeemed.',
      },
    }
  }

  const redeemedReward: Reward = {
    ...reward,
    status: 'redeemed',
    redeemedAt,
  }
  const shouldResetCard = reward.type === 'stamp-card'
  const nextCycle = state.card.cycle + (shouldResetCard ? 1 : 0)

  return {
    ...state,
    card: shouldResetCard
      ? {
          id: `card_cycle_${formatCycle(nextCycle)}`,
          cycle: nextCycle,
          goal: state.card.goal,
          startedAt: redeemedAt,
          redeemBy: addDays(redeemedAt, 30),
          stamps: [],
        }
      : state.card,
    rewards: state.rewards.map((item) => (item.id === rewardId ? redeemedReward : item)),
    history: mostRecent([
      makeActivity('reward-redeemed', reward.title, reward.description, redeemedAt, cafeName),
      ...state.history,
    ]),
    notifications: [
      makeNotification('Reward redeemed', `${reward.title} was confirmed at ${cafeName}.`, redeemedAt),
      ...state.notifications,
    ],
    staffStats: {
      ...state.staffStats,
      redemptionsToday: state.staffStats.redemptionsToday + 1,
    },
    lastEvent: {
      kind: 'reward-redeemed',
      title: 'Reward redeemed',
      detail: 'The barista has cleared this reward from your passport.',
      rewardId,
    },
  }
}

export function rewardsReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'COMPLETE_ONBOARDING':
      return { ...state, hasOnboarded: true }
    case 'EARN_STAMP':
      return earnStamp(state, action.payload)
    case 'REDEEM_REWARD':
      return redeemReward(state, action.rewardId, action.cafeName, action.redeemedAt)
    case 'CLAIM_REFERRAL_REWARD': {
      const claimedAt = nowIso()
      return earnStamp(
        {
          ...state,
          user: { ...state.user, referrals: state.user.referrals + 1 },
          history: mostRecent([
            makeActivity('referral', 'Referral accepted', 'A friend joined with your invite.', claimedAt),
            ...state.history,
          ]),
        },
        {
          cafeId: 'cafe_tanjong',
          cafeName: 'Spirit Tanjong Pagar',
          drink: 'Referral bonus stamp',
          source: 'bonus',
          earnedAt: claimedAt,
          bonus: true,
        },
      )
    }
    case 'MARK_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((notification) => ({
          ...notification,
          read: true,
        })),
      }
    case 'TOGGLE_PREFERENCE':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          [action.key]: !state.preferences[action.key],
        },
      }
    case 'DISMISS_EVENT':
      return { ...state, lastEvent: undefined }
    case 'RESET_DEMO':
      return initialState
    default:
      return state
  }
}
