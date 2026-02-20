import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get employees currently on break
export async function GET() {
    try {
        const activeBreaks = await sheetsClient.getActiveBreaks()

        // Calculate elapsed time for each
        const formattedBreaks = activeBreaks.map(brk => {
            const started = new Date(brk.startedAt)
            const now = new Date()
            const elapsed = Math.floor((now.getTime() - started.getTime()) / 60000) // minutes

            return {
                id: brk.id,
                employeeName: brk.fullName,
                username: brk.username,
                breakType: `${brk.breakMinutes} min`,
                startTime: started.toISOString(), // Use ISO format for reliability
                startedAtRaw: brk.startedAt, // Pass raw ISO string
                duration: brk.breakMinutes,
                elapsed: Math.min(elapsed, brk.breakMinutes), // Cap at duration
            }
        })

        return NextResponse.json({ employees: formattedBreaks })
    } catch (error) {
        console.error('Get active breaks error:', error)
        return NextResponse.json(
            { error: 'Failed to get active breaks' },
            { status: 500 }
        )
    }
}
// POST - Handle active break actions (end, extend, timeout)
export async function POST(request: NextRequest) {
    try {
        const { action, id, username, minutes } = await request.json()

        if (!action) {
            return NextResponse.json(
                { error: 'Action is required' },
                { status: 400 }
            )
        }

        if (action === 'end') {
            if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })
            await sheetsClient.removeActiveBreak(id)
            // Update employee status to available
            // (This logic should ideally be in a dedicated method like endBreak properly log history etc, 
            // but for now removing active break is step 1. 
            // Ideally we need the username to update status. 
            // The client implementation of removeActiveBreak doesn't update status automatically.
            // We should fetch active break details first if username is missing.)

            // ... Looking at client.ts `timeoutEmployee` does `updateEmployee`.
            // Ideally `endBreak` should be a client method too.
            // For now let's reuse what we have or do it manually here.

            // Since we might not have username in request if only ID is sent, let's assume UI sends username too or we fetch it.
            // Let's assume UI sends relevant data.

            if (username) {


                // Fetch active break details first for accurate history
                const activeBreaks = await sheetsClient.getActiveBreaks()
                const activeBreak = activeBreaks.find(b => b.id === id)

                if (activeBreak) {
                    const now = new Date()
                    const startTime = new Date(activeBreak.startedAt)
                    const actualDurationMinutes = Math.floor((now.getTime() - startTime.getTime()) / 60000)
                    const exceeded = actualDurationMinutes > activeBreak.breakMinutes
                    const overtimeMinutes = exceeded ? actualDurationMinutes - activeBreak.breakMinutes : 0

                    // Fetch current employee data to update remaining time
                    const employees = await sheetsClient.getEmployees()
                    const employee = employees.find(e => e.username === username)

                    let newRemainingTime = employee?.remainingTime || 60
                    // Deduct actual duration (minimum 1 minute if it was started?)
                    // Let's rely on standard math, but maybe floor at 0.
                    if (employee) {
                        const durationToDeduct = Math.max(1, actualDurationMinutes)
                        newRemainingTime = Math.max(0, employee.remainingTime - durationToDeduct)
                    }

                    await sheetsClient.updateEmployee(username, {
                        status: 'available',
                        lastBreakEnd: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        remainingTime: newRemainingTime
                    })

                    await sheetsClient.addBreakHistory({
                        id,
                        username,
                        fullName: activeBreak.fullName,
                        breakMinutes: activeBreak.breakMinutes,
                        startedAt: activeBreak.startedAt,
                        endedAt: now.toISOString(),
                        actualDuration: actualDurationMinutes,
                        exceeded,
                        overtimeMinutes,
                        endedEarly: !exceeded && actualDurationMinutes < activeBreak.breakMinutes,
                        extendedBy: 0,
                        approvedBy: 'admin'
                    })
                } else {
                    // Fallback if active break not found
                    // Just update status
                    await sheetsClient.updateEmployee(username, {
                        status: 'available',
                        lastBreakEnd: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    })

                    const now = new Date()
                    await sheetsClient.addBreakHistory({
                        id,
                        username,
                        fullName: '',
                        breakMinutes: 0,
                        startedAt: '',
                        endedAt: now.toISOString(),
                        actualDuration: 0,
                        exceeded: false,
                        overtimeMinutes: 0,
                        endedEarly: true,
                        extendedBy: 0,
                        approvedBy: 'admin'
                    })
                }
            }

            return NextResponse.json({ success: true, message: 'Break ended' })

        } else if (action === 'extend') {
            if (!id || !minutes) return NextResponse.json({ error: 'ID and minutes required' }, { status: 400 })

            await sheetsClient.extendActiveBreak(id, minutes)
            return NextResponse.json({ success: true, message: 'Extended' })

        } else if (action === 'timeout') {
            if (!username) return NextResponse.json({ error: 'Username required' }, { status: 400 })
            await sheetsClient.timeoutEmployee(username)
            return NextResponse.json({ success: true, message: 'Employee timed out' })
        }

        return NextResponse.json(
            { error: 'Invalid action' },
            { status: 400 }
        )
    } catch (error) {
        console.error('Active break action error:', error)
        return NextResponse.json(
            { error: 'Failed to process action' },
            { status: 500 }
        )
    }
}
