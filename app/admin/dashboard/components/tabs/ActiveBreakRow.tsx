import { usePreciseTimer } from '@/app/hooks/usePreciseTimer'
import { ActiveBreak } from '@/app/hooks/useActiveBreaks'
import { useEffect, useMemo } from 'react'

interface ActiveBreakRowProps {
    breakData: ActiveBreak
    onExceeded: (id: string) => void
    onResolved: (id: string) => void
}

export default function ActiveBreakRow({ breakData, onExceeded, onResolved }: ActiveBreakRowProps) {
    // Calculate target time once
    const targetDate = useMemo(() => {
        // Use startedAtRaw (ISO) if available, otherwise try startTime (less reliable)
        const startString = breakData.startedAtRaw || breakData.startTime
        if (!startString) return null

        const start = new Date(startString).getTime()
        if (isNaN(start)) return null

        return new Date(start + breakData.duration * 60 * 1000)
    }, [breakData.startedAtRaw, breakData.startTime, breakData.duration])

    const { display, isOverdue, secondsRemaining } = usePreciseTimer(targetDate)

    // Calculate progress for the bar
    const progressPercent = useMemo(() => {
        if (!breakData.duration) return 0
        // Total duration in seconds
        const totalSeconds = breakData.duration * 60
        // Elapsed = Total - Remaining
        // If overdue, elapsed > total. 
        // secondsRemaining is negative when overdue.
        // e.g. remaining = 10 (valid). elapsed = 50. progress = 50/60.
        // e.g. remaining = -10 (overdue). elapsed = 70. progress = 100%.

        if (isOverdue) return 100

        const elapsedSeconds = totalSeconds - secondsRemaining
        const pct = (elapsedSeconds / totalSeconds) * 100
        return Math.min(Math.max(pct, 0), 100)
    }, [breakData.duration, isOverdue, secondsRemaining])

    useEffect(() => {
        if (isOverdue) {
            onExceeded(breakData.id)
        } else {
            onResolved(breakData.id)
        }
    }, [isOverdue, breakData.id, onExceeded, onResolved])

    return (
        <tr className={`border-b transition-colors ${isOverdue ? 'bg-red-50 dark:bg-red-900/10 border-red-200 animate-pulse-slow' : 'border-neutral-200 dark:border-neutral-800'}`}>
            <td className="px-6 py-4">
                <div>
                    <div className="font-medium text-neutral-900 dark:text-neutral-100">{breakData.employeeName}</div>
                    <div className="text-sm text-neutral-500 dark:text-neutral-400">@{breakData.username}</div>
                </div>
            </td>
            <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                {breakData.breakType}
            </td>
            <td className="px-6 py-4 text-sm text-neutral-900 dark:text-neutral-100">
                {breakData.startTime}
            </td>
            <td className="px-6 py-4 text-sm">
                <div className="flex items-center gap-3">
                    <span className={`font-mono font-medium ${isOverdue ? 'text-red-600 dark:text-red-400 font-bold' : 'text-neutral-900 dark:text-neutral-100'}`}>
                        {display}
                    </span>
                    <div className="flex-1 h-2 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden w-24">
                        <div
                            className={`h-full rounded-full transition-all duration-1000 ${isOverdue ? 'bg-red-500 w-full' :
                                progressPercent > 80 ? 'bg-orange-500' : 'bg-green-500'
                                }`}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>
            </td>
            <td className="px-6 py-4 text-sm text-center">
                {isOverdue && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                        Exceeded
                    </span>
                )}
            </td>
        </tr>
    )
}
