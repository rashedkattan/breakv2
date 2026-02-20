import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

// POST - Admin rejects a break request
export async function POST(request: NextRequest) {
    try {
        const { requestId, reason } = await request.json()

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

        // Update employee status back to available
        await sheetsClient.updateEmployee(breakRequest.username, {
            status: 'available',
        })

        // Remove from queue
        await sheetsClient.removeFromQueue(requestId)

        // Add to daily log as rejected
        await sheetsClient.addDailyLog({
            date: new Date().toISOString().split('T')[0],
            username: breakRequest.username,
            fullName: breakRequest.fullName,
            breakType: breakRequest.type,
            duration: breakRequest.duration,
            timestamp: new Date().toISOString(),
            status: 'rejected',
        })

        return NextResponse.json({
            success: true,
            message: `Break request rejected for ${breakRequest.fullName}`,
            reason: reason || 'No reason provided',
        })
    } catch (error) {
        console.error('Reject break error:', error)
        return NextResponse.json(
            { error: 'Failed to reject break request' },
            { status: 500 }
        )
    }
}
