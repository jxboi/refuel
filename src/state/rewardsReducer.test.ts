import { describe, expect, it } from 'vitest'
import { initialState } from '../data/sampleData'
import {
  rewardsReducer,
  selectAvailableRewards,
  selectCardProgress,
} from './rewardsReducer'

const scanPayload = {
  cafeId: 'cafe_tanjong',
  cafeName: 'Spirit Tanjong Pagar',
  drink: 'Velvet Flat White',
  source: 'qr-scan' as const,
  earnedAt: '2026-06-14T10:00:00+08:00',
}

describe('rewardsReducer', () => {
  it('adds a digital stamp and records history', () => {
    const nextState = rewardsReducer(initialState, {
      type: 'EARN_STAMP',
      payload: scanPayload,
    })

    expect(selectCardProgress(nextState).stampCount).toBe(7)
    expect(nextState.history[0].title).toBe('Stamp earned')
    expect(nextState.lastEvent?.kind).toBe('stamp-earned')
  })

  it('unlocks a free coffee when the card reaches eight stamps', () => {
    const sevenStampState = rewardsReducer(initialState, {
      type: 'EARN_STAMP',
      payload: scanPayload,
    })
    const fullState = rewardsReducer(sevenStampState, {
      type: 'EARN_STAMP',
      payload: {
        ...scanPayload,
        earnedAt: '2026-06-14T11:00:00+08:00',
      },
    })

    expect(selectCardProgress(fullState).isFull).toBe(true)
    expect(fullState.lastEvent?.kind).toBe('reward-unlocked')
    expect(selectAvailableRewards(fullState).some((reward) => reward.type === 'stamp-card')).toBe(true)
  })

  it('redeems an unlocked stamp reward and starts the next card cycle', () => {
    const sevenStampState = rewardsReducer(initialState, {
      type: 'EARN_STAMP',
      payload: scanPayload,
    })
    const fullState = rewardsReducer(sevenStampState, {
      type: 'EARN_STAMP',
      payload: {
        ...scanPayload,
        earnedAt: '2026-06-14T11:00:00+08:00',
      },
    })
    const reward = selectAvailableRewards(fullState).find((item) => item.type === 'stamp-card')
    expect(reward).toBeDefined()

    const redeemedState = rewardsReducer(fullState, {
      type: 'REDEEM_REWARD',
      rewardId: reward!.id,
      cafeName: 'Ann Siang Roastery',
      redeemedAt: '2026-06-14T12:00:00+08:00',
    })

    expect(selectCardProgress(redeemedState).stampCount).toBe(0)
    expect(redeemedState.card.cycle).toBe(initialState.card.cycle + 1)
    expect(redeemedState.rewards.find((item) => item.id === reward!.id)?.status).toBe('redeemed')
    expect(redeemedState.lastEvent?.kind).toBe('reward-redeemed')
  })

  it('lets staff issue a stamp and increments campaign stats', () => {
    const nextState = rewardsReducer(initialState, {
      type: 'EARN_STAMP',
      payload: {
        ...scanPayload,
        source: 'staff-issued',
      },
    })

    expect(selectCardProgress(nextState).stampCount).toBe(7)
    expect(nextState.staffStats.stampsIssuedToday).toBe(initialState.staffStats.stampsIssuedToday + 1)
  })
})
