import { useEffect, useRef, useState } from 'react'

const secondsLeft = (deadlineMs) => Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))

/**
 * Counts down to a browser-clock deadline (ms). Re-reads Date.now() on every tick, so throttled
 * background tabs and page refreshes stay accurate. Calls onExpire once when it reaches zero.
 */
export default function useCountdown(deadlineMs, onExpire) {
  const [remaining, setRemaining] = useState(() => (deadlineMs == null ? null : secondsLeft(deadlineMs)))
  const onExpireRef = useRef(onExpire)
  const firedRef = useRef(false)

  useEffect(() => {
    onExpireRef.current = onExpire
  })

  useEffect(() => {
    if (deadlineMs == null) return
    firedRef.current = false

    const tick = () => {
      const r = secondsLeft(deadlineMs)
      setRemaining(r)
      if (r === 0 && !firedRef.current) {
        firedRef.current = true
        onExpireRef.current?.()
      }
    }

    tick()
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [deadlineMs])

  return remaining
}
