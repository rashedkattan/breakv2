import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get employee's own status (queue position, break status, etc.)
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const username = searchParams.get('username')

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }

        // Get employee data
        const employees = await sheetsClient.getEmployees()
        const employee = employees.find(e => e.username === username)

        if (!employee) {
            return NextResponse.json(
                { error: 'Employee not found' },
                { status: 404 }
            )
        }

        let queuePosition = null
        let requestId = null
        let estimatedWaitTime = null

        // If in queue, get position
        if (employee.status === 'in-queue') {
            const queue = await sheetsClient.getBreakQueue()
            const myRequest = queue.find(req => req.username === username)

            if (myRequest) {
                queuePosition = myRequest.position
                requestId = myRequest.id
                // Estimate 5 minutes per person ahead
                estimatedWaitTime = queuePosition > 1 ? `${(queuePosition - 1) * 5}-${(queuePosition - 1) * 5 + 5} minutes` : 'Next'
            }
        }

        // If on break, get remaining time
        let breakTimeRemaining = null
        if (employee.status === 'in-break') {
            const activeBreaks = await sheetsClient.getActiveBreaks()
            const myBreak = activeBreaks.find(brk => brk.username === username)

            if (myBreak) {
                const started = new Date(myBreak.startedAt)
                const ends = new Date(myBreak.endsAt)
                const now = new Date()
                breakTimeRemaining = Math.max(0, Math.floor((ends.getTime() - now.getTime()) / 60000))
            }
        }

        const activeBreaks = await sheetsClient.getActiveBreaks()
        const myBreak = activeBreaks.find(brk => brk.username === username)

        return NextResponse.json({
            status: employee.status,
            remainingTime: employee.remainingTime,
            queuePosition,
            requestId,
            estimatedWaitTime,
            breakTimeRemaining,
            breakStartTime: employee.status === 'in-break' ? myBreak?.startedAt : null,
            breakEndTime: employee.status === 'in-break' ? myBreak?.endsAt : null,
        })
    } catch (error) {
        console.error('Get status error:', error)
        return NextResponse.json(
            { error: 'Failed to get status' },
            { status: 500 }
        )
    }
}
