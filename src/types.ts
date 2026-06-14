export type AppView =
  | 'home'
  | 'card'
  | 'scan'
  | 'rewards'
  | 'history'
  | 'cafes'
  | 'notifications'
  | 'account'

export type RewardType = 'stamp-card' | 'birthday' | 'referral'

export type RewardStatus = 'available' | 'redeemed' | 'locked'

export type ActivityType =
  | 'stamp'
  | 'bonus-stamp'
  | 'reward-unlocked'
  | 'reward-redeemed'
  | 'referral'

export interface UserProfile {
  id: string
  name: string
  email: string
  tier: string
  memberSince: string
  memberCode: string
  birthday: string
  avatarUrl: string
  referrals: number
  streakDays: number
}

export interface Stamp {
  id: string
  cafeId: string
  cafeName: string
  drink: string
  earnedAt: string
  source: 'qr-scan' | 'staff-issued' | 'bonus'
  bonus?: boolean
}

export interface StampCard {
  id: string
  cycle: number
  goal: number
  startedAt: string
  redeemBy: string
  stamps: Stamp[]
}

export interface Reward {
  id: string
  type: RewardType
  title: string
  description: string
  status: RewardStatus
  availableFrom: string
  expiresAt: string
  redeemedAt?: string
  code: string
  cafeScope: string
}

export interface Cafe {
  id: string
  name: string
  neighborhood: string
  distanceKm: number
  openUntil: string
  waitMinutes: number
  bonus: string
  signatureDrink: string
  accent: string
}

export interface Activity {
  id: string
  type: ActivityType
  title: string
  detail: string
  cafeName?: string
  happenedAt: string
  amount?: string
}

export interface NotificationItem {
  id: string
  title: string
  detail: string
  createdAt: string
  read: boolean
  tone: 'gold' | 'cream' | 'danger'
}

export interface CampaignStats {
  stampsIssuedToday: number
  redemptionsToday: number
  activeMembers: number
  conversionRate: number
  bonusStampsIssued: number
}

export interface Preferences {
  reminders: boolean
  bonusDrops: boolean
  birthdayRewards: boolean
  cafeAlerts: boolean
}

export interface AppEvent {
  kind: 'stamp-earned' | 'reward-unlocked' | 'reward-redeemed' | 'error'
  title: string
  detail: string
  rewardId?: string
  stampId?: string
}

export interface AppState {
  hasOnboarded: boolean
  user: UserProfile
  card: StampCard
  rewards: Reward[]
  cafes: Cafe[]
  history: Activity[]
  notifications: NotificationItem[]
  preferences: Preferences
  staffStats: CampaignStats
  lastEvent?: AppEvent
}

export interface EarnStampPayload {
  cafeId: string
  cafeName: string
  drink: string
  source: Stamp['source']
  earnedAt?: string
  bonus?: boolean
}
