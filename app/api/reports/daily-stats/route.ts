import { NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const [employees, history] = await Promise.all([
            sheetsClient.getEmployees(),
            sheetsClient.getBreakHistory()
        ])

        const now = new Date()
        const todayStr = now.toISOString().split('T')[0]

        // Filter history for today
        const todaysBreaks = history.filter(h => {
            if (!h.endedAt) return false // Ignore active breaks for history sum, or include? 
            // "endedAt" is usually ISO.
            return h.endedAt.startsWith(todayStr)
        })

        const activeBreaks = await sheetsClient.getActiveBreaks()

        const stats = employees.map(emp => {
            // Sum completed breaks
            const empHistory = todaysBreaks.filter(h => h.username === emp.username)
            const completedDuration = empHistory.reduce((sum, h) => sum + h.actualDuration, 0)
            const exceededDuration = empHistory.reduce((sum, h) => sum + h.overtimeMinutes, 0)

            // Add active break duration if any (projected or current)
            // Ideally we show "Used so far".
            const active = activeBreaks.find(b => b.username === emp.username)
            let currentActiveDuration = 0
            if (active && active.startedAt) {
                const start = new Date(active.startedAt).getTime()
                const durationMinutes = Math.floor((now.getTime() - start) / 60000)
                currentActiveDuration = Math.max(0, durationMinutes)
            }

            const totalUsed = completedDuration + currentActiveDuration

            // Default allowance is 60 minutes
            // If we have a custom allowance field in future we'd use it.
            // For now, remainingTime is stored in employee record, but user wants "Calculated".
            // So: Allowance = 60. Remaining = 60 - TotalUsed.
            // But wait, if they have custom allowance? The employee.remainingTime is the source of truth for "current balance".
            // But user said "I think it didn't update", so they want a check.
            // Let's calculate: Remaining = 60 - TotalUsed. 
            // If TotalUsed > 60, Remaining = 0.

            return {
                username: emp.username,
                fullName: emp.fullName,
                allowance: 60,
                totalUsed,
                totalExceeded: exceededDuration, // precise from confirmed history
                remainingCalculated: Math.max(0, 60 - totalUsed),
                remainingStored: emp.remainingTime, // for comparison
                isExceeded: totalUsed > 60
            }
        })

        return NextResponse.json({ stats })
    } catch (error) {
        console.error('Failed to get daily stats:', error)
        return NextResponse.json(
            { error: 'Failed to get daily stats' },
            { status: 500 }
        )
    }
}

export async function POST(request: Request) {
    try {
        const { stats } = await request.json()
        if (!stats || !Array.isArray(stats)) {
            return NextResponse.json({ error: 'Invalid stats data' }, { status: 400 })
        }

        await sheetsClient.syncDailyStats(stats)

        return NextResponse.json({ success: true, message: 'Synced to Google Sheets' })
    } catch (error: any) {
        console.error('Failed to sync daily stats:', error)
        return NextResponse.json(
            { error: `Failed to sync daily stats: ${error.message}` },
            { status: 500 }
        )
    }
}
