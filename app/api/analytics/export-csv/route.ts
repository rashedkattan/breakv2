import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const startDate = searchParams.get('startDate') || undefined
        const endDate = searchParams.get('endDate') || undefined
        const username = searchParams.get('username') || undefined

        // Fetch daily logs with date filtering
        let logs = await sheetsClient.getDailyLogs(startDate, endDate)

        // Apply username filter if provided
        if (username && username !== 'all') {
            logs = logs.filter(log => log.username === username)
        }

        // Sort by date (most recent first)
        const sortedLogs = logs.sort((a, b) => {
            return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        })

        // Create CSV header
        const headers = [
            'Date',
            'Employee Username',
            'Employee Name',
            'Break Type',
            'Duration (minutes)',
            'Timestamp',
            'Status'
        ]

        // Create CSV rows
        const rows = sortedLogs.map(log => [
            log.date,
            log.username,
            log.fullName,
            log.breakType,
            log.duration.toString(),
            log.timestamp,
            log.status
        ])

        // Combine headers and rows
        const csvData = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n')

        // Generate filename based on filters
        const today = new Date().toISOString().split('T')[0]
        let filename = `break-data-${today}.csv`

        if (startDate && endDate) {
            filename = `break-data-${startDate}-to-${endDate}.csv`
        } else if (startDate) {
            filename = `break-data-from-${startDate}.csv`
        }

        // Return CSV with proper headers
        return new NextResponse(csvData, {
            status: 200,
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="${filename}"`,
            },
        })
    } catch (error) {
        console.error('Error exporting CSV:', error)
        return NextResponse.json(
            { error: 'Failed to export CSV' },
            { status: 500 }
        )
    }
}
