import type { Order } from '../types'

/** A scheduled order shows up on the kitchen board this many minutes before its time. */
export const SCHEDULE_LEAD_MIN = 40

const pad = (n: number) => String(n).padStart(2, '0')

/** "HH:MM" (local time) for an <input type="time">. */
export function toTimeInput(iso: string): string {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Suggested time when "Agendar" is chosen: one hour from now, rounded up to 15 min. */
export function defaultScheduleTime(now: Date): string {
  const d = new Date(now.getTime() + 60 * 60_000)
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0)
  return toTimeInput(d.toISOString())
}

/**
 * Turns an "HH:MM" into the next moment that time happens: today, or tomorrow if it
 * already passed by more than 10 minutes. When editing, an unchanged time keeps the
 * original date so a past schedule doesn't silently jump to tomorrow.
 */
export function resolveSchedule(time: string, now: Date, previousIso?: string): string | undefined {
  if (!/^\d{2}:\d{2}$/.test(time)) return undefined
  if (previousIso && toTimeInput(previousIso) === time) return previousIso
  const [h, m] = time.split(':').map(Number)
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0)
  if (candidate.getTime() < now.getTime() - 10 * 60_000) candidate.setDate(candidate.getDate() + 1)
  return candidate.toISOString()
}

/** "20:30", "amanhã 20:30" or "25/11 20:30" depending on the day. */
export function formatSchedule(iso: string, now: Date = new Date()): string {
  const d = new Date(iso)
  const time = toTimeInput(iso)
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const dayDiff = Math.round((startOfDay(d) - startOfDay(now)) / 86_400_000)
  if (dayDiff === 0) return time
  if (dayDiff === 1) return `amanhã ${time}`
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${time}`
}

/** Moment the kitchen should start caring about the order. */
export function kitchenStartTime(order: Order): number {
  return order.scheduledFor
    ? new Date(order.scheduledFor).getTime() - SCHEDULE_LEAD_MIN * 60_000
    : new Date(order.createdAt).getTime()
}

/** Scheduled order that isn't due yet and hasn't been started: it waits in "Agendados". */
export function isWaitingForSchedule(order: Order, now: number): boolean {
  const notStarted = order.status === 'novo' || order.status === 'impresso' || order.status === 'erro_impressao'
  return !!order.scheduledFor && notStarted && now < kitchenStartTime(order)
}
