import { useState, useEffect } from 'react'

interface TimerResult {
    elapsedTime: string
    remainingTime: string
    isExceeded: boolean
    overtime: string
    progressPercent: number
}

export function useBreakTimer(startTime: string, durationMinutes: number): TimerResult {
    const [result, setResult] = useState<TimerResult>({
        elapsedTime: '00:00',
        remainingTime: '00:00',
        isExceeded: false,
        overtime: '00:00',
        progressPercent: 0
    })

    useEffect(() => {
        // Handle potentially invalid date strings robustly
        // API might send "10:30 AM" or ISO string. The implemented API seems to send LocaleTimeString which is hard to parse back to absolute
        // let's assume we update the API to send ISO or we parse what we have.
        // CHECK: api/breaks/active/route.ts sends `startTime: started.toLocaleTimeString()`. This is BAD for clients.
        // We should fix API to send `startedAtRaw` (ISO) so we can calc diff reliably.

        // Assuming we fix the API to send ISO `startedAt` as well or constructing Date object is tricky without date part.
        // For now, let's assume the component passes a valid Date object or ISO string.

        // Enforce ISO format for reliability
        let start = Date.parse(startTime)
        if (isNaN(start)) {
            // Try parsing as ISO, fallback to today with time only
            const isoMatch = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(startTime);
            if (!isoMatch && startTime.match(/^\d{2}:\d{2}/)) {
                // Assume today
                const today = new Date();
                const [h, m] = startTime.split(':');
                today.setHours(Number(h), Number(m), 0, 0);
                start = today.getTime();
            } else {
                return;
            }
        }

        const tick = () => {
            const now = Date.now()
            const elapsedMs = now - start
            const elapsedMinutes = Math.floor(elapsedMs / 60000)
            const elapsedSeconds = Math.floor((elapsedMs % 60000) / 1000)

            const durationMs = durationMinutes * 60000

            const isExceeded = elapsedMs > durationMs
            const progress = Math.min((elapsedMs / durationMs) * 100, 100)

            // Formatter
            const fmt = (m: number, s: number) =>
                `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`

            // Remaining
            const remainingMs = Math.max(0, durationMs - elapsedMs)
            const remMin = Math.floor(remainingMs / 60000)
            const remSec = Math.floor((remainingMs % 60000) / 1000)

            // Overtime
            const overMs = Math.max(0, elapsedMs - durationMs)
            const overMin = Math.floor(overMs / 60000)
            const overSec = Math.floor((overMs % 60000) / 1000)

            setResult({
                elapsedTime: fmt(elapsedMinutes, elapsedSeconds),
                remainingTime: fmt(remMin, remSec),
                isExceeded,
                overtime: fmt(overMin, overSec),
                progressPercent: progress
            })
        }

        tick()
        const interval = setInterval(tick, 1000)
        return () => clearInterval(interval)
    }, [startTime, durationMinutes])

    return result
}
