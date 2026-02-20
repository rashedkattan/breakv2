import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get all pending break requests (for admin)
export async function GET() {
    try {
        const queue = await sheetsClient.getBreakQueue()

        // Format for admin dashboard
        const formattedQueue = queue.map(req => ({
            id: req.id,
            employeeName: req.fullName,
            username: req.username,
            breakType: `${req.duration} min`,
            requestedTime: req.duration.toString(),
            timestamp: new Date(req.requestedAt).toLocaleTimeString(),
            queuePosition: req.position,
        }))

        return NextResponse.json({ queue: formattedQueue })
    } catch (error) {
        console.error('Get queue error:', error)
        return NextResponse.json(
            { error: 'Failed to get queue' },
            { status: 500 }
        )
    }
}
// POST - Handle queue actions (approve, reject)
export async function POST(request: NextRequest) {
    try {
        const { action, requestId } = await request.json()

        if (!requestId || !action) {
            return NextResponse.json(
                { error: 'requestId and action are required' },
                { status: 400 }
            )
        }

        if (action === 'approve') {
            await sheetsClient.approveBreak(requestId)
            return NextResponse.json({ success: true, message: 'Break approved' })
        } else if (action === 'reject') {
            await sheetsClient.rejectBreak(requestId)
            return NextResponse.json({ success: true, message: 'Break rejected' })
        }

        return NextResponse.json(
            { error: 'Invalid action' },
            { status: 400 }
        )
    } catch (error) {
        console.error('Queue action error:', error)
        return NextResponse.json(
            { error: 'Failed to process queue action' },
            { status: 500 }
        )
    }
}
