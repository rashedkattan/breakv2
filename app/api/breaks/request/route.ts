import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export async function POST(request: NextRequest) {
    try {
        const { username, duration, type } = await request.json()

        if (!username || !duration || !type) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Get employee data
        const employees = await sheetsClient.getEmployees()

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

        const employee = updatedEmployees.find(e => e.username === username)

        if (!employee) {
            return NextResponse.json(
                { error: 'Employee not found' },
                { status: 404 }
            )
        }

        // Check system settings
        // const settings = await sheetsClient.getSettings() // This line is now redundant as settings are fetched above

        if (settings.maintenanceMode) {
            return NextResponse.json(
                { error: 'System is currently in maintenance mode. Break requests are disabled.' },
                { status: 503 }
            )
        }

        if (type === 'quick' && !settings.quickBreaksEnabled) {
            return NextResponse.json(
                { error: 'Quick breaks are currently disabled.' },
                { status: 403 }
            )
        }

        // Check if employee can request break
        if (employee.status !== 'available') {
            return NextResponse.json(
                { error: `Cannot request break while ${employee.status}` },
                { status: 400 }
            )
        }

        // Check if sufficient break time for regular breaks
        if (type === 'regular' && employee.remainingTime < duration) {
            return NextResponse.json(
                { error: 'Insufficient break time remaining' },
                { status: 400 }
            )
        }

        // Get current queue to determine position
        const queue = await sheetsClient.getBreakQueue()
        const position = queue.length + 1

        // Create break request
        const breakRequest = {
            id: generateId(),
            username,
            fullName: employee.fullName,
            type: type as 'regular' | 'quick',
            duration,
            requestedAt: new Date().toISOString(),
            position,
        }

        await sheetsClient.addToQueue(breakRequest)

        // Update employee status to in-queue
        await sheetsClient.updateEmployee(username, {
            status: 'in-queue',
        })

        return NextResponse.json({
            success: true,
            requestId: breakRequest.id,
            queuePosition: position,
            message: `Break request submitted. You are #${position} in queue`,
        })
    } catch (error) {
        console.error('Break request error:', error)
        return NextResponse.json(
            { error: 'Failed to submit break request' },
            { status: 500 }
        )
    }
}

function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
}
