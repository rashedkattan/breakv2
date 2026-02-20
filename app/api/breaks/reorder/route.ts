import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const { orderedIds } = await request.json()

        if (!Array.isArray(orderedIds)) {
            return NextResponse.json(
                { error: 'orderedIds must be an array' },
                { status: 400 }
            )
        }

        await sheetsClient.reorderQueue(orderedIds)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Reorder queue error:', error)
        return NextResponse.json(
            { error: 'Failed to reorder queue' },
            { status: 500 }
        )
    }
}
