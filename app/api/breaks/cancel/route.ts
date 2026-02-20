import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

// POST - Employee cancels their own break request
export async function POST(request: NextRequest) {
    try {
        const { requestId, username } = await request.json()

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }

        // Get the request from queue if requestId is provided
        const queue = await sheetsClient.getBreakQueue()
        let breakRequest = requestId ? queue.find(req => req.id === requestId) : null

        // If no requestId provided or not found by ID, try finding by username
        if (!breakRequest) {
            breakRequest = queue.find(req => req.username === username)
        }

        // If still not found, but user wants to cancel (force reset), just checking status
        // But for safety, if we found a request, ensure it belongs to user
        if (breakRequest && breakRequest.username !== username) {
            return NextResponse.json(
                { error: 'You can only cancel your own requests' },
                { status: 403 }
            )
        }

        // Update employee status back to available
        await sheetsClient.updateEmployee(username, {
            status: 'available',
        })

        // Remove from queue if we found a request
        if (breakRequest) {
            await sheetsClient.removeFromQueue(breakRequest.id)
        }
        // If no request found, we mainly just reset the status (stuck state recovery)

        return NextResponse.json({
            success: true,
            message: 'Break request cancelled',
        })
    } catch (error) {
        console.error('Cancel break error:', error)
        return NextResponse.json(
            { error: 'Failed to cancel break request' },
            { status: 500 }
        )
    }
}
