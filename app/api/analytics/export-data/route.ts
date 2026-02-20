import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const startDate = searchParams.get('startDate') || undefined
        const endDate = searchParams.get('endDate') || undefined
        const username = searchParams.get('username') || undefined

        // Fetch break history (detailed logs)
        // If getBreakHistory supports filtering, great. If not, we filter here.
        // Assuming getBreakHistory exists and lists all.
        let history = await sheetsClient.getBreakHistory(username === 'all' ? undefined : username)

        // Filter by date if provided
        if (startDate || endDate) {
            history = history.filter(item => {
                const itemDate = new Date(item.endedAt).toISOString().split('T')[0]
                if (startDate && itemDate < startDate) return false
                if (endDate && itemDate > endDate) return false
                return true
            })
        }

        // Sort by endedAt descending
        history.sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())

        return NextResponse.json(history)
    } catch (error) {
        console.error('Error exporting data:', error)
        return NextResponse.json(
            { error: 'Failed to export data' },
            { status: 500 }
        )
    }
}
