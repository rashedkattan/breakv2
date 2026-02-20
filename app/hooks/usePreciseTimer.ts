import { useState, useEffect } from 'react'

interface PreciseTimerResult {
    display: string
    isOverdue: boolean
    secondsRemaining: number
}

export function usePreciseTimer(targetDate: string | Date | null): PreciseTimerResult {
    const [result, setResult] = useState<PreciseTimerResult>({
        display: '--:--',
        isOverdue: false,
        secondsRemaining: 0
    })

    useEffect(() => {
        if (!targetDate) {
            setResult({
                display: '--:--',
                isOverdue: false,
                secondsRemaining: 0
            })
            return
        }

        const target = new Date(targetDate).getTime()
        if (isNaN(target)) return

        const update = () => {
            const now = Date.now()
            const diff = target - now
            const secondsRemaining = Math.floor(diff / 1000)
            const isOverdue = diff < 0

            // For display, we use absolute difference
            const absDiff = Math.abs(diff)
            const totalSeconds = Math.floor(absDiff / 1000)
            const minutes = Math.floor(totalSeconds / 60)
            const seconds = totalSeconds % 60

            const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
            const display = isOverdue ? `-${formattedTime}` : formattedTime

            setResult({
                display,
                isOverdue,
                secondsRemaining
            })
        }

        update() // Initial update
        const interval = setInterval(update, 1000)
        return () => clearInterval(interval)
    }, [targetDate])

    return result
}
