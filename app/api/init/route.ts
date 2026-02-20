import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export async function POST(request: NextRequest) {
    try {
        await sheetsClient.initializeSheets()

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Initialize error:', error)
        return NextResponse.json(
            { error: 'Failed to initialize sheets' },
            { status: 500 }
        )
    }
}
