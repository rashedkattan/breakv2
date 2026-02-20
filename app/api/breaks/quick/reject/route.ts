import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// POST - Reject a quick break request
export async function POST(request: NextRequest) {
    try {
        const { requestId } = await request.json()

        if (!requestId) {
            return NextResponse.json(
                { error: 'Request ID is required' },
                { status: 400 }
            )
        }

        // Reject the break using the existing rejectBreak method
        // This will remove it from queue and set employee status back to available
        await sheetsClient.rejectBreak(requestId)

        return NextResponse.json({
            success: true,
            message: 'Quick break rejected successfully'
        })
    } catch (error) {
        console.error('Reject quick break error:', error)
        return NextResponse.json(
            { error: 'Failed to reject quick break' },
            { status: 500 }
        )
    }
}
