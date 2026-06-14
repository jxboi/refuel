import { useEffect, useReducer } from 'react'
import type { AppState } from '../types'
import type { AppAction } from '../state/rewardsReducer'
import { hydrateState } from '../state/rewardsReducer'

export function useLocalStorageReducer(
  reducer: (state: AppState, action: AppAction) => AppState,
  initialState: AppState,
  storageKey: string,
) {
  const [state, dispatch] = useReducer(reducer, initialState, () => {
    if (typeof window === 'undefined') {
      return initialState
    }

    const stored = window.localStorage.getItem(storageKey)
    if (!stored) {
      return initialState
    }

    try {
      return hydrateState(JSON.parse(stored))
    } catch {
      return initialState
    }
  })

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(state))
  }, [state, storageKey])

  return [state, dispatch] as const
}
