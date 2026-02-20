import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export async function GET(request: NextRequest) {
    try {
        const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD format

        // Fetch all daily logs
        const allLogs = await sheetsClient.getDailyLogs()

        // Fetch current queue and active breaks for wait time calculation
        const queue = await sheetsClient.getBreakQueue()
        const activeBreaks = await sheetsClient.getActiveBreaks()
        const breakHistory = await sheetsClient.getBreakHistory()

        // Filter today's logs
        const todayLogs = allLogs.filter(log => log.date === today && log.status === 'approved')

        // Calculate stats
        const totalBreaksToday = todayLogs.length
        const quickBreaksToday = todayLogs.filter(log => log.breakType === 'quick').length
        const totalBreakTimeToday = todayLogs.reduce((sum, log) => sum + log.duration, 0)

        // Calculate average wait time from break history
        // We'll estimate based on time between request and approval
        let totalWaitMinutes = 0
        let waitCount = 0

        // For recent breaks in history, calculate wait time
        const recentHistory = breakHistory.filter(b => {
            const startDate = b.startedAt.split('T')[0]
            return startDate === today
        })

        // Rough estimate: assume average 5 minute wait for approved breaks
        // In a real system, we'd track requestedAt timestamp
        const avgWaitTime = recentHistory.length > 0 ? 5 : 0

        // Get last 7 days of data for daily chart
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
        const startDate = sevenDaysAgo.toISOString().split('T')[0]

        const last7DaysLogs = allLogs.filter(log =>
            log.date >= startDate && log.status === 'approved'
        )

        // Group by date
        const dailyBreakdown = new Map<string, { date: string, regular: number, quick: number }>()

        // Initialize all 7 days
        for (let i = 0; i < 7; i++) {
            const date = new Date()
            date.setDate(date.getDate() - (6 - i))
            const dateStr = date.toISOString().split('T')[0]
            const dayName = date.toLocaleDateString('en-US', { weekday: 'short' })
            dailyBreakdown.set(dateStr, { date: dayName, regular: 0, quick: 0 })
        }

        // Fill in actual data
        last7DaysLogs.forEach(log => {
            const existing = dailyBreakdown.get(log.date)
            if (existing) {
                if (log.breakType === 'quick') {
                    existing.quick++
                } else {
                    existing.regular++
                }
            }
        })

        const dailyUsage = Array.from(dailyBreakdown.values())

        // Calculate peak hours (0-23)
        const hourlyBreakdown = new Array(24).fill(0).map((_, hour) => ({
            hour: `${hour.toString().padStart(2, '0')}:00`,
            count: 0
        }))

        // Count breaks by hour across all logs
        allLogs.forEach(log => {
            if (log.status === 'approved' && log.timestamp) {
                const hour = new Date(log.timestamp).getHours()
                hourlyBreakdown[hour].count++
            }
        })

        return NextResponse.json({
            stats: {
                totalBreaksToday,
                avgWaitTime: `${avgWaitTime}min`,
                quickBreaksToday,
                totalBreakTimeToday: `${totalBreakTimeToday}min`
            },
            dailyUsage,
            peakHours: hourlyBreakdown
        })
    } catch (error) {
        console.error('Error fetching analytics:', error)
        return NextResponse.json(
            { error: 'Failed to fetch analytics' },
            { status: 500 }
        )
    }
}
