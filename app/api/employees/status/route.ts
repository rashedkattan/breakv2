import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'

// GET - Get all employees with their current status
export async function GET() {
    try {
        const employees = await sheetsClient.getEmployees()

        // Enrich with queue/break info logic if needed, 
        // but getEmployees likely returns the core status fields:
        // status, remainingTime, lastBreakEnd, etc.

        // For the live status board, we might want to join with active queue info
        // to show queue position.

        const queue = await sheetsClient.getBreakQueue()

        // Check for expired cooldowns
        const settings = await sheetsClient.getSettings()
        const updatedEmployees = await Promise.all(employees.map(async (emp) => {
            if (emp.status === 'cooldown' && emp.lastBreakEnd) {
                const breakEndTime = new Date(emp.lastBreakEnd).getTime()
                const now = Date.now()
                // Use globalCooldown from settings
                if (now - breakEndTime >= settings.globalCooldown * 60 * 1000) {
                    try {
                        await sheetsClient.removeCooldown(emp.username)
                        return { ...emp, status: 'available', lastBreakEnd: null } as any
                    } catch (err) {
                        console.error(`Failed to auto-expire cooldown for ${emp.username}`, err)
                    }
                }
            }
            return emp
        }))

        const enrichedEmployees = updatedEmployees.map(emp => {
            const queueItem = queue.find(q => q.username === emp.username)

            let cooldownEndsAt = null
            if (emp.status === 'cooldown' && emp.lastBreakEnd) {
                // We need to parse lastBreakEnd. It might be "10:30 AM" (bad) or ISO.
                // If it's time string only, we assume today.
                // Ideally we should store ISO. But let's try to parse.
                // Actually, `removeCooldown` logic above used `new Date(emp.lastBreakEnd)`.
                // If that works, we can use it.
                const breakEnd = new Date(emp.lastBreakEnd).getTime()
                if (!isNaN(breakEnd)) {
                    cooldownEndsAt = new Date(breakEnd + settings.globalCooldown * 60 * 1000).toISOString()
                }
            }

            return {
                ...emp,
                queuePosition: queueItem?.position,
                cooldownEndsAt,
                // Add any other calculated fields here
            }
        })

        return NextResponse.json({ employees: enrichedEmployees })
    } catch (error) {
        console.error('Get employee status error:', error)
        return NextResponse.json(
            { error: 'Failed to get employee status' },
            { status: 500 }
        )
    }
}
