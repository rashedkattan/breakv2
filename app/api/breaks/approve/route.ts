import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

// POST - Admin approves a break request
export async function POST(request: NextRequest) {
    try {
        const { requestId } = await request.json()

        if (!requestId) {
            return NextResponse.json(
                { error: 'Request ID is required' },
                { status: 400 }
            )
        }

        // Get the request from queue
        const queue = await sheetsClient.getBreakQueue()
        const breakRequest = queue.find(req => req.id === requestId)

        if (!breakRequest) {
            return NextResponse.json(
                { error: 'Break request not found' },
                { status: 404 }
            )
        }

        // Create active break
        const now = new Date()
        const endsAt = new Date(now.getTime() + breakRequest.duration * 60000)

        await sheetsClient.addActiveBreak({
            id: `brk_${Date.now()}_${breakRequest.username}`,
            username: breakRequest.username,
            fullName: breakRequest.fullName,
            breakMinutes: breakRequest.duration,
            startedAt: now.toISOString(),
            endsAt: endsAt.toISOString(),
            elapsed: 0,
        })

        // Update employee status and deduct break time
        const employees = await sheetsClient.getEmployees()
        const employee = employees.find(e => e.username === breakRequest.username)

        if (employee) {
            await sheetsClient.updateEmployee(breakRequest.username, {
                status: 'in-break',
                remainingTime: employee.remainingTime - breakRequest.duration,
                lastBreakEnd: endsAt.toISOString(),
            })
        }

        // Remove from queue
        await sheetsClient.removeFromQueue(requestId)

        // Recalculate queue positions
        const updatedQueue = await sheetsClient.getBreakQueue()
        // TODO: Update positions for remaining requests

        // Add to daily log
        await sheetsClient.addDailyLog({
            date: new Date().toISOString().split('T')[0],
            username: breakRequest.username,
            fullName: breakRequest.fullName,
            breakType: breakRequest.type,
            duration: breakRequest.duration,
            timestamp: now.toISOString(),
            status: 'approved',
        })

        return NextResponse.json({
            success: true,
            message: `Break approved for ${breakRequest.fullName}`,
        })
    } catch (error) {
        console.error('Approve break error:', error)
        return NextResponse.json(
            { error: 'Failed to approve break request' },
            { status: 500 }
        )
    }
}
