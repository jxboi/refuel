import { motion } from 'framer-motion'
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Coffee,
  Compass,
  Fuel,
  Gift,
  History,
  Home,
  IdCard,
  Loader2,
  MapPin,
  Menu,
  QrCode,
  ReceiptText,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stamp,
  User,
  Users,
  WalletCards,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, Dispatch, ReactNode } from 'react'
import './App.css'
import { STORAGE_KEY, initialState } from './data/sampleData'
import { useLocalStorageReducer } from './hooks/useLocalStorageReducer'
import type { AppAction } from './state/rewardsReducer'
import {
  rewardsReducer,
  selectAvailableRewards,
  selectCardProgress,
  selectUnreadNotifications,
} from './state/rewardsReducer'
import type { Activity, AppState, AppView, Cafe, Reward } from './types'

type AppDispatch = Dispatch<AppAction>
type Mode = 'customer' | 'staff'

const navItems: Array<{ view: AppView; label: string; icon: typeof Home }> = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'card', label: 'Card', icon: WalletCards },
  { view: 'scan', label: 'Scan', icon: ScanLine },
  { view: 'rewards', label: 'Rewards', icon: Gift },
  { view: 'account', label: 'Account', icon: User },
]

const formatDate = (date: string) =>
  new Intl.DateTimeFormat('en-SG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))

const formatTime = (date: string) =>
  new Intl.DateTimeFormat('en-SG', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(date))

function useManagedTimeout() {
  const timeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (callback: () => void, delay: number) => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = window.setTimeout(callback, delay)
  }
}

function App() {
  const [state, dispatch] = useLocalStorageReducer(rewardsReducer, initialState, STORAGE_KEY)
  const [view, setView] = useState<AppView>('home')
  const [mode, setMode] = useState<Mode>('customer')

  if (!state.hasOnboarded) {
    return <Onboarding onComplete={() => dispatch({ type: 'COMPLETE_ONBOARDING' })} />
  }

  const activeRewards = selectAvailableRewards(state)
  const unreadCount = selectUnreadNotifications(state)

  return (
    <div className="app-canvas">
      <AmbientPanel />
      <section className="phone-shell" aria-label="Spirit Fuel Rewards mobile app">
        <TopBar
          state={state}
          mode={mode}
          unreadCount={unreadCount}
          onModeChange={setMode}
          onNotifications={() => {
            setMode('customer')
            setView('notifications')
          }}
        />

        <main className="phone-content">
          <motion.div
            key={`${mode}-${view}`}
            initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {mode === 'staff' ? (
              <StaffView state={state} dispatch={dispatch} />
            ) : (
              <CustomerView
                view={view}
                state={state}
                dispatch={dispatch}
                activeRewards={activeRewards}
                onNavigate={setView}
                onStaffMode={() => setMode('staff')}
              />
            )}
          </motion.div>
        </main>

        {mode === 'customer' ? (
          <BottomNav activeView={view} onNavigate={setView} />
        ) : (
          <StaffDock onExit={() => setMode('customer')} />
        )}
      </section>
      <EventLayer
        state={state}
        dispatch={dispatch}
        onNavigate={(nextView) => {
          setMode('customer')
          setView(nextView)
        }}
      />
    </div>
  )
}

function CustomerView({
  view,
  state,
  dispatch,
  activeRewards,
  onNavigate,
  onStaffMode,
}: {
  view: AppView
  state: AppState
  dispatch: AppDispatch
  activeRewards: Reward[]
  onNavigate: (view: AppView) => void
  onStaffMode: () => void
}) {
  if (view === 'card') {
    return <CardView state={state} onNavigate={onNavigate} />
  }

  if (view === 'scan') {
    return <ScanView state={state} dispatch={dispatch} onNavigate={onNavigate} />
  }

  if (view === 'rewards') {
    return <RewardsView state={state} dispatch={dispatch} activeRewards={activeRewards} />
  }

  if (view === 'history') {
    return <HistoryView history={state.history} />
  }

  if (view === 'cafes') {
    return <CafesView cafes={state.cafes} />
  }

  if (view === 'notifications') {
    return <NotificationsView state={state} dispatch={dispatch} />
  }

  if (view === 'account') {
    return <AccountView state={state} dispatch={dispatch} onNavigate={onNavigate} onStaffMode={onStaffMode} />
  }

  return (
    <HomeView
      state={state}
      dispatch={dispatch}
      activeRewards={activeRewards}
      onNavigate={onNavigate}
    />
  )
}

function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0)
  const copy = [
    {
      kicker: 'Digital stamp passport',
      title: 'Every coffee fuels the next one.',
      body: 'Collect hand-stamped digital marks, track dates, and unlock your free pour without carrying paper.',
    },
    {
      kicker: 'Cafe counter ready',
      title: 'Scan once. Watch the card fill.',
      body: 'A QR scan or staff code adds fuel instantly, with bonus stamps for streaks, birthdays, and referrals.',
    },
    {
      kicker: 'Rewards with ceremony',
      title: 'Redeem like a regular.',
      body: 'Free coffee rewards show start dates, expiry, redemption codes, and participating cafes.',
    },
  ]
  const active = copy[step]

  return (
    <main className="onboarding">
      <div className="onboarding-art" aria-hidden="true">
        <div className="reference-card">
          <img src="/media/stamp-card-reference.jpg" alt="" />
        </div>
        <motion.div
          className="floating-pass"
          initial={{ rotate: -4, y: 16, opacity: 0 }}
          animate={{ rotate: 2, y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <div className="pass-head">
            <Fuel />
            <span>Spirit Fuel</span>
          </div>
          <div className="mini-stamps">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} className={index < 5 ? 'mini-stamp active' : 'mini-stamp'}>
                <Coffee size={18} />
              </span>
            ))}
          </div>
          <div className="ink-line" />
        </motion.div>
      </div>

      <section className="onboarding-copy">
        <span className="eyebrow">{active.kicker}</span>
        <h1>Spirit Fuel Rewards</h1>
        <h2>{active.title}</h2>
        <p>{active.body}</p>
        <div className="step-dots" aria-label="Onboarding progress">
          {copy.map((item, index) => (
            <button
              key={item.kicker}
              type="button"
              className={step === index ? 'dot active' : 'dot'}
              aria-label={`Go to step ${index + 1}`}
              onClick={() => setStep(index)}
            />
          ))}
        </div>
        <div className="onboarding-actions">
          <button
            type="button"
            className="primary-button"
            onClick={step === copy.length - 1 ? onComplete : () => setStep((value) => value + 1)}
          >
            {step === copy.length - 1 ? 'Open passport' : 'Continue'}
            <ChevronRight size={18} />
          </button>
          <button type="button" className="ghost-button" onClick={onComplete}>
            Skip
          </button>
        </div>
      </section>
    </main>
  )
}

function AmbientPanel() {
  return (
    <aside className="ambient-panel" aria-hidden="true">
      <div className="brand-lockup">
        <div className="brand-mark">
          <Fuel />
        </div>
        <p>Spirit</p>
        <span>Fuel Rewards</span>
      </div>
      <div className="ambient-copy">
        <p>Buy 8, get 1 free</p>
        <h2>Paper-card nostalgia with digital precision.</h2>
      </div>
      <div className="feature-stack">
        {[
          ['Digital stamps', Stamp],
          ['Free coffee reveal', Gift],
          ['Counter QR scan', QrCode],
          ['Campaign stats', ShieldCheck],
        ].map(([label, Icon]) => (
          <div className="ambient-feature" key={String(label)}>
            <Icon size={18} />
            <span>{String(label)}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}

function TopBar({
  state,
  mode,
  unreadCount,
  onModeChange,
  onNotifications,
}: {
  state: AppState
  mode: Mode
  unreadCount: number
  onModeChange: (mode: Mode) => void
  onNotifications: () => void
}) {
  return (
    <header className="top-bar">
      <button type="button" className="icon-button" aria-label="Open menu">
        <Menu size={20} />
      </button>
      <div className="top-greeting">
        <span>{mode === 'staff' ? 'Staff console' : `Good morning, ${state.user.name.split(' ')[0]}`}</span>
        <strong>{mode === 'staff' ? 'Spirit Fuel Ops' : 'Gold Pour member'}</strong>
      </div>
      <button
        type="button"
        className={mode === 'staff' ? 'mode-chip staff' : 'mode-chip'}
        onClick={() => onModeChange(mode === 'staff' ? 'customer' : 'staff')}
      >
        {mode === 'staff' ? 'Staff' : 'Guest'}
      </button>
      <button type="button" className="icon-button notification-button" onClick={onNotifications} aria-label="Notifications">
        <Bell size={20} />
        {unreadCount > 0 ? <span>{unreadCount}</span> : null}
      </button>
    </header>
  )
}

function BottomNav({ activeView, onNavigate }: { activeView: AppView; onNavigate: (view: AppView) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {navItems.map((item) => {
        const Icon = item.icon
        const active = activeView === item.view
        return (
          <button
            key={item.view}
            type="button"
            className={active ? 'nav-item active' : 'nav-item'}
            onClick={() => onNavigate(item.view)}
          >
            <Icon size={20} />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

function StaffDock({ onExit }: { onExit: () => void }) {
  return (
    <footer className="staff-dock">
      <span>Staff issuing mode</span>
      <button type="button" className="ghost-button compact" onClick={onExit}>
        Return to app
      </button>
    </footer>
  )
}

function HomeView({
  state,
  dispatch,
  activeRewards,
  onNavigate,
}: {
  state: AppState
  dispatch: AppDispatch
  activeRewards: Reward[]
  onNavigate: (view: AppView) => void
}) {
  const progress = selectCardProgress(state)
  const nextCafe = state.cafes[0]

  return (
    <div className="screen home-screen">
      <section className="hero-panel">
        <div>
          <span className="eyebrow">Fuel level</span>
          <h2>{progress.remaining === 0 ? 'Reward ready at the counter.' : `${progress.remaining} stamps until free coffee.`}</h2>
        </div>
        <FuelMeter progress={progress.percent} />
        <div className="hero-stats">
          <Metric label="Streak" value={`${state.user.streakDays} days`} />
          <Metric label="Active rewards" value={String(activeRewards.length)} />
          <Metric label="Card" value={`${progress.stampCount}/${state.card.goal}`} />
        </div>
      </section>

      <StampCard state={state} compact />

      <section className="action-row">
        <button type="button" className="primary-button" onClick={() => onNavigate('scan')}>
          <QrCode size={18} />
          Scan to earn
        </button>
        <button type="button" className="secondary-button" onClick={() => onNavigate('rewards')}>
          <Gift size={18} />
          Rewards
        </button>
      </section>

      <section className="bonus-strip">
        <div className="bonus-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <strong>Limited-time bonus</strong>
          <p>Earn 2x stamps before 10 AM at {nextCafe.name}.</p>
        </div>
        <button type="button" onClick={() => onNavigate('cafes')} aria-label="View cafe">
          <ChevronRight size={18} />
        </button>
      </section>

      <section className="quick-grid">
        <QuickTile icon={<MapPin />} title="Nearby cafes" detail={`${nextCafe.distanceKm} km away`} onClick={() => onNavigate('cafes')} />
        <QuickTile icon={<History />} title="History" detail="Purchases and rewards" onClick={() => onNavigate('history')} />
        <QuickTile
          icon={<Users />}
          title="Referral reward"
          detail="Invite one more friend"
          onClick={() => dispatch({ type: 'CLAIM_REFERRAL_REWARD' })}
        />
        <QuickTile icon={<Bell />} title="Notifications" detail="2 unread alerts" onClick={() => onNavigate('notifications')} />
      </section>
    </div>
  )
}

function CardView({ state, onNavigate }: { state: AppState; onNavigate: (view: AppView) => void }) {
  const progress = selectCardProgress(state)

  return (
    <div className="screen">
      <ScreenTitle
        eyebrow="Digital stamp card"
        title="Your coffee passport"
        detail="Start and redeem dates are stamped into every cycle."
      />
      <StampCard state={state} />
      <section className="date-ledger">
        <DateCell label="Start date" value={formatDate(state.card.startedAt)} />
        <DateCell label="Redeem by" value={formatDate(state.card.redeemBy)} />
        <DateCell label="Cycle" value={`#${String(state.card.cycle).padStart(2, '0')}`} />
      </section>
      <section className="card-note">
        <Fuel size={20} />
        <div>
          <strong>{progress.isFull ? 'Full tank' : 'Keep fueling'}</strong>
          <p>
            {progress.isFull
              ? 'A free coffee reward is waiting in Rewards.'
              : `Add ${progress.remaining} more stamps to unlock your next pour.`}
          </p>
        </div>
      </section>
      <button type="button" className="primary-button full-width" onClick={() => onNavigate('scan')}>
        <QrCode size={18} />
        Scan to earn stamp
      </button>
    </div>
  )
}

function ScanView({
  state,
  dispatch,
  onNavigate,
}: {
  state: AppState
  dispatch: AppDispatch
  onNavigate: (view: AppView) => void
}) {
  const [code, setCode] = useState('SPIRIT-2026')
  const [scanState, setScanState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const schedule = useManagedTimeout()
  const cafe = state.cafes[0]
  const validCodes = ['SPIRIT-2026', 'FUEL-8842', 'ALEX-QR']

  const runScan = (nextCode = code) => {
    setScanState('loading')
    schedule(() => {
      if (!validCodes.includes(nextCode.trim().toUpperCase())) {
        setScanState('error')
        return
      }

      dispatch({
        type: 'EARN_STAMP',
        payload: {
          cafeId: cafe.id,
          cafeName: cafe.name,
          drink: cafe.signatureDrink,
          source: 'qr-scan',
          bonus: nextCode.trim().toUpperCase() === 'FUEL-8842',
        },
      })
      setScanState('success')
    }, 720)
  }

  return (
    <div className="screen">
      <ScreenTitle eyebrow="Counter QR" title="Scan to earn fuel" detail="Use the cafe QR or enter the printed counter code." />
      <section className={`scanner ${scanState}`}>
        <div className="scan-frame">
          <QrCode size={96} />
          <span className="scan-line" />
          {scanState === 'loading' ? <Loader2 className="loader" size={28} /> : null}
          {scanState === 'success' ? <Check className="scan-check" size={34} /> : null}
        </div>
        <div className="scanner-copy">
          <strong>{scanState === 'success' ? 'Stamp added' : 'Spirit counter code'}</strong>
          <p>{scanState === 'error' ? 'That code is not active. Try SPIRIT-2026 or FUEL-8842.' : cafe.name}</p>
        </div>
      </section>

      <label className="input-label" htmlFor="scan-code">
        Enter code
      </label>
      <div className="code-entry">
        <input
          id="scan-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setScanState('idle')
          }}
          autoCapitalize="characters"
        />
        <button type="button" className="icon-button filled" aria-label="Submit counter code" onClick={() => runScan()}>
          <ScanLine size={20} />
        </button>
      </div>

      <section className="scan-actions">
        <button type="button" className="primary-button full-width" disabled={scanState === 'loading'} onClick={() => runScan('SPIRIT-2026')}>
          {scanState === 'loading' ? <Loader2 className="button-spinner" size={18} /> : <QrCode size={18} />}
          Simulate QR scan
        </button>
        <button type="button" className="secondary-button full-width" onClick={() => onNavigate('card')}>
          View stamp card
        </button>
      </section>

      {scanState === 'error' ? (
        <InlineState tone="danger" icon={<CircleAlert />} title="Code not recognized" detail="Ask the barista to refresh the counter QR." />
      ) : null}
      {scanState === 'success' ? (
        <InlineState tone="success" icon={<Check />} title="Success state" detail="Your digital stamp card has been updated." />
      ) : null}
    </div>
  )
}

function RewardsView({
  state,
  dispatch,
  activeRewards,
}: {
  state: AppState
  dispatch: AppDispatch
  activeRewards: Reward[]
}) {
  const progress = selectCardProgress(state)

  return (
    <div className="screen">
      <ScreenTitle eyebrow="Rewards" title="Ready when the tank is full" detail="Track availability, expiry, and redemption codes." />
      {activeRewards.length === 0 ? (
        <EmptyState
          icon={<Gift />}
          title="No reward ready yet"
          detail={`${progress.remaining} more stamps unlocks a free handcrafted drink.`}
        />
      ) : (
        <div className="reward-stack">
          {activeRewards.map((reward) => (
            <RewardCard key={reward.id} reward={reward} onRedeem={() => dispatch({ type: 'REDEEM_REWARD', rewardId: reward.id })} />
          ))}
        </div>
      )}

      <section className="locked-rewards">
        {state.rewards
          .filter((reward) => reward.status !== 'available')
          .map((reward) => (
            <div className="locked-row" key={reward.id}>
              <div>
                <strong>{reward.title}</strong>
                <p>{reward.status === 'redeemed' ? `Redeemed ${formatDate(reward.redeemedAt ?? reward.availableFrom)}` : reward.description}</p>
              </div>
              <span>{reward.status}</span>
            </div>
          ))}
      </section>
    </div>
  )
}

function HistoryView({ history }: { history: Activity[] }) {
  const [filter, setFilter] = useState<'all' | 'stamps' | 'rewards'>('all')
  const filtered = history.filter((item) => {
    if (filter === 'stamps') {
      return item.type === 'stamp' || item.type === 'bonus-stamp'
    }
    if (filter === 'rewards') {
      return item.type.includes('reward')
    }
    return true
  })

  return (
    <div className="screen">
      <ScreenTitle eyebrow="History" title="Fuel log" detail="Every scan, reward, referral, and counter action." />
      <div className="segmented" role="tablist" aria-label="History filter">
        {(['all', 'stamps', 'rewards'] as const).map((item) => (
          <button key={item} type="button" className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>
            {item}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<ReceiptText />} title="Nothing here yet" detail="Activity appears after a scan or redemption." />
      ) : (
        <div className="timeline">
          {filtered.map((item) => (
            <ActivityRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function CafesView({ cafes }: { cafes: Cafe[] }) {
  const [loading, setLoading] = useState(false)
  const schedule = useManagedTimeout()

  const locate = () => {
    setLoading(true)
    schedule(() => setLoading(false), 900)
  }

  return (
    <div className="screen">
      <ScreenTitle eyebrow="Participating cafes" title="Fuel stops nearby" detail="Find bonus campaigns, wait times, and reward pickup spots." />
      <button type="button" className="secondary-button full-width" onClick={locate}>
        {loading ? <Loader2 className="button-spinner" size={18} /> : <Compass size={18} />}
        {loading ? 'Locating cafes' : 'Refresh nearby cafes'}
      </button>
      {loading ? (
        <div className="skeleton-list" aria-label="Loading cafes">
          <span />
          <span />
          <span />
        </div>
      ) : (
        <div className="cafe-list">
          {cafes.map((cafe) => (
            <CafeCard key={cafe.id} cafe={cafe} />
          ))}
        </div>
      )}
    </div>
  )
}

function NotificationsView({ state, dispatch }: { state: AppState; dispatch: AppDispatch }) {
  return (
    <div className="screen">
      <ScreenTitle eyebrow="Notifications" title="Fuel reminders" detail="Bonus windows, reward status, and cafe alerts." />
      {state.notifications.length === 0 ? (
        <EmptyState icon={<Bell />} title="No alerts" detail="Reward reminders will appear here." />
      ) : (
        <>
          <button type="button" className="secondary-button full-width" onClick={() => dispatch({ type: 'MARK_NOTIFICATIONS_READ' })}>
            <Check size={18} />
            Mark all read
          </button>
          <div className="notification-list">
            {state.notifications.map((notification) => (
              <article className={notification.read ? 'notification read' : `notification ${notification.tone}`} key={notification.id}>
                <span />
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.detail}</p>
                  <small>{formatDate(notification.createdAt)} at {formatTime(notification.createdAt)}</small>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function AccountView({
  state,
  dispatch,
  onNavigate,
  onStaffMode,
}: {
  state: AppState
  dispatch: AppDispatch
  onNavigate: (view: AppView) => void
  onStaffMode: () => void
}) {
  return (
    <div className="screen">
      <ScreenTitle eyebrow="Account" title="My fuel profile" detail="Membership, preferences, rewards, and staff tools." />
      <section className="profile-card">
        <div className="avatar" aria-hidden="true">
          AM
        </div>
        <div>
          <h3>{state.user.name}</h3>
          <p>{state.user.email}</p>
          <span>{state.user.tier} since {formatDate(state.user.memberSince)}</span>
        </div>
      </section>

      <section className="account-list">
        <AccountRow icon={<IdCard />} label="Member code" detail={state.user.memberCode} />
        <AccountRow icon={<CalendarDays />} label="Birthday reward" detail={`Unlocks ${formatDate(state.user.birthday)}`} />
        <AccountRow icon={<WalletCards />} label="My stamp card" detail={`${state.card.stamps.length}/${state.card.goal} stamps`} onClick={() => onNavigate('card')} />
        <AccountRow icon={<ReceiptText />} label="History" detail="View activity" onClick={() => onNavigate('history')} />
      </section>

      <section className="preference-list">
        {(Object.keys(state.preferences) as Array<keyof AppState['preferences']>).map((key) => (
          <label className="toggle-row" key={key}>
            <span>{preferenceLabel(key)}</span>
            <input
              type="checkbox"
              checked={state.preferences[key]}
              onChange={() => dispatch({ type: 'TOGGLE_PREFERENCE', key })}
            />
          </label>
        ))}
      </section>

      <section className="account-actions">
        <button type="button" className="secondary-button full-width" onClick={onStaffMode}>
          <ShieldCheck size={18} />
          Open staff mode
        </button>
        <button type="button" className="danger-button full-width" onClick={() => dispatch({ type: 'RESET_DEMO' })}>
          <RotateCcw size={18} />
          Reset demo state
        </button>
      </section>
    </div>
  )
}

function StaffView({ state, dispatch }: { state: AppState; dispatch: AppDispatch }) {
  const [memberCode, setMemberCode] = useState(state.user.memberCode)
  const [rewardCode, setRewardCode] = useState(selectAvailableRewards(state)[0]?.code ?? 'FUEL-04-0426')
  const [staffState, setStaffState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const schedule = useManagedTimeout()
  const staffCafe = state.cafes[0]
  const availableReward = state.rewards.find((reward) => reward.code === rewardCode && reward.status === 'available')

  const issueStamp = () => {
    setStaffState('loading')
    schedule(() => {
      if (memberCode.trim().toUpperCase() !== state.user.memberCode) {
        setStaffState('error')
        return
      }

      dispatch({
        type: 'EARN_STAMP',
        payload: {
          cafeId: staffCafe.id,
          cafeName: staffCafe.name,
          drink: staffCafe.signatureDrink,
          source: 'staff-issued',
        },
      })
      setStaffState('success')
    }, 560)
  }

  const confirmRedemption = () => {
    if (!availableReward) {
      setStaffState('error')
      return
    }

    dispatch({ type: 'REDEEM_REWARD', rewardId: availableReward.id, cafeName: staffCafe.name })
    setStaffState('success')
  }

  return (
    <div className="screen staff-screen">
      <ScreenTitle eyebrow="Cafe staff" title="Issue fuel at the counter" detail="Scan a member code, add stamps, or confirm reward redemption." />
      <section className="staff-stats">
        <Metric label="Stamps today" value={String(state.staffStats.stampsIssuedToday)} />
        <Metric label="Redemptions" value={String(state.staffStats.redemptionsToday)} />
        <Metric label="Conversion" value={`${state.staffStats.conversionRate}%`} />
      </section>

      <section className="staff-panel">
        <h3>Issue stamp</h3>
        <label className="input-label" htmlFor="member-code">
          Member code
        </label>
        <input id="member-code" value={memberCode} onChange={(event) => setMemberCode(event.target.value.toUpperCase())} />
        <button type="button" className="primary-button full-width" disabled={staffState === 'loading'} onClick={issueStamp}>
          {staffState === 'loading' ? <Loader2 className="button-spinner" size={18} /> : <Stamp size={18} />}
          Add stamp
        </button>
      </section>

      <section className="staff-panel">
        <h3>Confirm redemption</h3>
        <label className="input-label" htmlFor="reward-code">
          Reward code
        </label>
        <input id="reward-code" value={rewardCode} onChange={(event) => setRewardCode(event.target.value.toUpperCase())} />
        <button type="button" className="secondary-button full-width" onClick={confirmRedemption}>
          <Gift size={18} />
          Confirm reward
        </button>
      </section>

      <section className="campaign-panel">
        <div>
          <span>Campaign health</span>
          <strong>{state.staffStats.activeMembers.toLocaleString()} active members</strong>
        </div>
        <FuelMeter progress={state.staffStats.conversionRate} compact />
        <p>{state.staffStats.bonusStampsIssued} bonus stamps issued during the current morning multiplier.</p>
      </section>

      {staffState === 'error' ? (
        <InlineState tone="danger" icon={<CircleAlert />} title="Action needs review" detail="Check the member or reward code and try again." />
      ) : null}
      {staffState === 'success' ? (
        <InlineState tone="success" icon={<ShieldCheck />} title="Counter action recorded" detail="The customer passport and staff stats are updated." />
      ) : null}
    </div>
  )
}

function StampCard({ state, compact = false }: { state: AppState; compact?: boolean }) {
  const progress = selectCardProgress(state)
  const lastStampId = state.lastEvent?.stampId

  return (
    <section className={compact ? 'stamp-card compact' : 'stamp-card'}>
      <div className="stamp-card-top">
        <div>
          <span>Coffee stamp card</span>
          <strong>Buy {state.card.goal}, get 1 free</strong>
        </div>
        <div className="cycle-badge">Cycle {String(state.card.cycle).padStart(2, '0')}</div>
      </div>
      <div className="stamp-grid" aria-label={`${progress.stampCount} of ${state.card.goal} stamps collected`}>
        {Array.from({ length: state.card.goal }, (_, index) => {
          const stamp = state.card.stamps[index]
          const active = Boolean(stamp)
          return (
            <motion.div
              className={active ? 'stamp-tile active' : 'stamp-tile'}
              key={stamp?.id ?? index}
              initial={active && stamp?.id === lastStampId ? { scale: 1.45, rotate: -12, opacity: 0 } : false}
              animate={{ scale: 1, rotate: active ? -3 + (index % 3) * 3 : 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            >
              {active ? (
                <>
                  <span className="stamp-ring" />
                  <Coffee size={26} />
                  <small>Fuel</small>
                </>
              ) : (
                <>
                  <Coffee size={24} />
                  <small>{index + 1}</small>
                </>
              )}
            </motion.div>
          )
        })}
      </div>
      <div className="stamp-card-bottom">
        <DateCell label="Start" value={formatDate(state.card.startedAt)} />
        <div className="reward-stub">
          <Gift size={18} />
          <span>Coffee on us</span>
        </div>
        <DateCell label="Redeem" value={formatDate(state.card.redeemBy)} />
      </div>
      {progress.isFull ? <div className="full-ribbon">Reward unlocked</div> : null}
    </section>
  )
}

function FuelMeter({ progress, compact = false }: { progress: number; compact?: boolean }) {
  return (
    <div className={compact ? 'fuel-meter compact' : 'fuel-meter'}>
      <div className="fuel-track">
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
      <strong>{progress}%</strong>
    </div>
  )
}

function RewardCard({ reward, onRedeem }: { reward: Reward; onRedeem: () => void }) {
  return (
    <motion.article
      className="reward-card"
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 18 }}
    >
      <div className="reward-card-art">
        <Coffee size={54} />
        <span>{reward.code}</span>
      </div>
      <div>
        <span className="eyebrow">{reward.type.replace('-', ' ')}</span>
        <h3>{reward.title}</h3>
        <p>{reward.description}</p>
      </div>
      <div className="reward-meta">
        <DateCell label="Starts" value={formatDate(reward.availableFrom)} />
        <DateCell label="Redeem by" value={formatDate(reward.expiresAt)} />
      </div>
      <button type="button" className="primary-button full-width" onClick={onRedeem}>
        <Gift size={18} />
        Redeem now
      </button>
    </motion.article>
  )
}

function EventLayer({
  state,
  dispatch,
  onNavigate,
}: {
  state: AppState
  dispatch: AppDispatch
  onNavigate: (view: AppView) => void
}) {
  const reward = state.lastEvent?.rewardId
    ? state.rewards.find((item) => item.id === state.lastEvent?.rewardId)
    : undefined

  if (state.lastEvent?.kind === 'reward-unlocked' && reward) {
    return (
      <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <motion.section
            className="reward-reveal"
            initial={{ y: 40, scale: 0.92, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 190, damping: 18 }}
          >
            <div className="reveal-burst" aria-hidden="true">
              {Array.from({ length: 12 }, (_, index) => (
                <span key={index} style={{ rotate: `${index * 30}deg` }} />
              ))}
            </div>
            <Coffee size={58} />
            <span className="eyebrow">Full tank</span>
            <h2>Free coffee unlocked</h2>
            <p>{reward.description}</p>
            <button
              type="button"
              className="primary-button full-width"
              onClick={() => {
                dispatch({ type: 'DISMISS_EVENT' })
                onNavigate('rewards')
              }}
            >
              View in rewards
            </button>
          </motion.section>
      </motion.div>
    )
  }

  if (state.lastEvent) {
    return (
        <motion.aside
          className={`toast ${state.lastEvent.kind}`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <strong>{state.lastEvent.title}</strong>
          <p>{state.lastEvent.detail}</p>
          <button type="button" onClick={() => dispatch({ type: 'DISMISS_EVENT' })}>
            Dismiss
          </button>
        </motion.aside>
    )
  }

  return null
}

function ScreenTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return (
    <header className="screen-title">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{detail}</p>
    </header>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function DateCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="date-cell">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function QuickTile({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: ReactNode
  title: string
  detail: string
  onClick: () => void
}) {
  return (
    <button type="button" className="quick-tile" onClick={onClick}>
      <span>{icon}</span>
      <strong>{title}</strong>
      <small>{detail}</small>
    </button>
  )
}

function InlineState({
  icon,
  title,
  detail,
  tone,
}: {
  icon: ReactNode
  title: string
  detail: string
  tone: 'danger' | 'success'
}) {
  return (
    <section className={`inline-state ${tone}`}>
      <span>{icon}</span>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
    </section>
  )
}

function EmptyState({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <section className="empty-state">
      <span>{icon}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
    </section>
  )
}

function ActivityRow({ item }: { item: Activity }) {
  return (
    <article className="activity-row">
      <span className={`activity-icon ${item.type}`}>
        {item.type.includes('reward') ? <Gift size={18} /> : item.type === 'referral' ? <Users size={18} /> : <Coffee size={18} />}
      </span>
      <div>
        <strong>{item.title}</strong>
        <p>
          {item.detail}
          {item.cafeName ? ` at ${item.cafeName}` : ''}
        </p>
        <small>{formatDate(item.happenedAt)} at {formatTime(item.happenedAt)}</small>
      </div>
      {item.amount ? <em>{item.amount}</em> : null}
    </article>
  )
}

function CafeCard({ cafe }: { cafe: Cafe }) {
  return (
    <article className="cafe-card" style={{ '--cafe-accent': cafe.accent } as CSSProperties}>
      <div className="cafe-pin">
        <MapPin size={20} />
      </div>
      <div>
        <strong>{cafe.name}</strong>
        <p>{cafe.neighborhood} · {cafe.distanceKm.toFixed(1)} km · {cafe.waitMinutes} min wait</p>
        <small>{cafe.signatureDrink}</small>
      </div>
      <span>{cafe.bonus}</span>
    </article>
  )
}

function AccountRow({
  icon,
  label,
  detail,
  onClick,
}: {
  icon: ReactNode
  label: string
  detail: string
  onClick?: () => void
}) {
  const content = (
    <>
      <span>{icon}</span>
      <div>
        <strong>{label}</strong>
        <p>{detail}</p>
      </div>
      {onClick ? <ChevronRight size={18} /> : null}
    </>
  )

  if (onClick) {
    return (
      <button type="button" className="account-row" onClick={onClick}>
        {content}
      </button>
    )
  }

  return <div className="account-row">{content}</div>
}

function preferenceLabel(key: keyof AppState['preferences']) {
  const labels: Record<keyof AppState['preferences'], string> = {
    reminders: 'Reward reminders',
    bonusDrops: 'Limited-time bonus stamps',
    birthdayRewards: 'Birthday reward',
    cafeAlerts: 'Nearby cafe alerts',
  }

  return labels[key]
}

export default App
