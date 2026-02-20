import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get employees in cooldown
export async function GET() {
    try {
        const employees = await sheetsClient.getEmployees()

        // Filter employees in cooldown and calculate remaining time
        const cooldownEmployees = employees
            .filter(emp => emp.status === 'cooldown')
            .map(emp => {
                const cooldownTotal = 30 // Standard cooldown in minutes

                // Calculate actual cooldown remaining from lastBreakEnd
                let cooldownRemaining = 0
                if (emp.lastBreakEnd) {
                    const breakEndTime = new Date(emp.lastBreakEnd).getTime()
                    const now = Date.now()
                    const elapsedMinutes = Math.floor((now - breakEndTime) / 60000)
                    cooldownRemaining = Math.max(0, cooldownTotal - elapsedMinutes)
                } else {
                    // If no lastBreakEnd, assume full cooldown
                    cooldownRemaining = cooldownTotal
                }

                return {
                    id: `cd_${emp.username}`,
                    employeeName: emp.fullName,
                    username: emp.username,
                    cooldownRemaining,
                    cooldownTotal,
                }
            })

        return NextResponse.json({ employees: cooldownEmployees })
    } catch (error) {
        console.error('Get cooldown error:', error)
        return NextResponse.json(
            { error: 'Failed to get cooldown employees' },
            { status: 500 }
        )
    }
}

// POST - Remove or adjust cooldown
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { action, username, minutes } = body

        if (!action || !username) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        if (action === 'remove') {
            await sheetsClient.removeCooldown(username)
            return NextResponse.json({ success: true, message: 'Cooldown removed' })
        } else if (action === 'adjust') {
            if (typeof minutes !== 'number' || minutes < 0) {
                return NextResponse.json(
                    { error: 'Invalid minutes value' },
                    { status: 400 }
                )
            }
            await sheetsClient.adjustCooldown(username, minutes)
            return NextResponse.json({ success: true, message: 'Cooldown adjusted' })
        } else {
            return NextResponse.json(
                { error: 'Invalid action' },
                { status: 400 }
            )
        }
    } catch (error) {
        console.error('Cooldown action error:', error)
        return NextResponse.json(
            { error: 'Failed to perform action' },
            { status: 500 }
        )
    }
}
