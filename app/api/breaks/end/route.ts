import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

// POST - Employee ends their own break
export async function POST(request: NextRequest) {
    try {
        const { username } = await request.json()

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }

        // Find active break for user
        const activeBreaks = await sheetsClient.getActiveBreaks()
        const activeBreak = activeBreaks.find(b => b.username === username)

        if (!activeBreak) {
            return NextResponse.json(
                { error: 'No active break found' },
                { status: 404 }
            )
        }

        // Calculate duration and statistics
        const startTime = new Date(activeBreak.startedAt)
        const endTime = new Date()
        const actualDurationMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / 60000)

        const exceeded = actualDurationMinutes > activeBreak.breakMinutes
        const overtimeMinutes = exceeded ? actualDurationMinutes - activeBreak.breakMinutes : 0

        // Calculate NEW remaining time
        // Need to fetch current employee data first to be safe, or assume what's in activeBreak (but activeBreak doesn't have remainingTime)
        const employees = await sheetsClient.getEmployees()
        const employee = employees.find(e => e.username === username)

        let newRemainingTime = employee?.remainingTime || 60
        if (employee) {
            const durationToDeduct = Math.max(1, actualDurationMinutes)
            newRemainingTime = Math.max(0, employee.remainingTime - durationToDeduct)
        }

        // Record to history
        await sheetsClient.addBreakHistory({
            id: activeBreak.id,
            username: activeBreak.username,
            fullName: activeBreak.fullName,
            breakMinutes: activeBreak.breakMinutes,
            startedAt: activeBreak.startedAt,
            endedAt: endTime.toISOString(),
            actualDuration: actualDurationMinutes,
            exceeded,
            overtimeMinutes,
            endedEarly: !exceeded && actualDurationMinutes < activeBreak.breakMinutes,
            extendedBy: 0,
            approvedBy: 'Self',
        })

        // Remove from active breaks
        await sheetsClient.removeActiveBreak(activeBreak.id)

        // Update employee status to cooldown AND update remaining time
        await sheetsClient.updateEmployee(username, {
            status: 'cooldown',
            lastBreakEnd: endTime.toISOString(),
            remainingTime: newRemainingTime
        })

        return NextResponse.json({
            success: true,
            message: 'Break ended successfully',
        })
    } catch (error) {
        console.error('End break error:', error)
        return NextResponse.json(
            { error: 'Failed to end break' },
            { status: 500 }
        )
    }
}
