import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// POST - Approve a quick break request
export async function POST(request: NextRequest) {
    try {
        const { requestId } = await request.json()

        if (!requestId) {
            return NextResponse.json(
                { error: 'Request ID is required' },
                { status: 400 }
            )
        }

        // Approve the break using the existing approveBreak method
        // This will move it from queue to active breaks
        await sheetsClient.approveBreak(requestId)

        return NextResponse.json({
            success: true,
            message: 'Quick break approved successfully'
        })
    } catch (error) {
        console.error('Approve quick break error:', error)
        return NextResponse.json(
            { error: 'Failed to approve quick break' },
            { status: 500 }
        )
    }
}
