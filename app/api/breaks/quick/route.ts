import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get pending quick break requests
export async function GET() {
    try {
        // Get all break requests from the queue
        const allRequests = await sheetsClient.getBreakQueue()

        // Filter for quick breaks only
        const quickBreakRequests = allRequests.filter(req => req.type === 'quick')

        // Format for the component (matches QuickBreakRequest interface)
        const formattedRequests = quickBreakRequests.map(req => ({
            id: req.id,
            employeeName: req.fullName,
            username: req.username,
            breakDuration: req.duration,
            requestedAt: new Date(req.requestedAt).toLocaleTimeString()
        }))

        // Get usage stats from employees
        const employees = await sheetsClient.getEmployees()
        const usageStats: Record<string, number> = {}
        employees.forEach(emp => {
            usageStats[emp.username] = emp.quickBreaksUsed || 0
        })

        return NextResponse.json({
            requests: formattedRequests,
            usageStats
        })
    } catch (error) {
        console.error('Get quick breaks error:', error)
        return NextResponse.json(
            { error: 'Failed to get quick breaks' },
            { status: 500 }
        )
    }
}
