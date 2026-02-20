import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'
import { verifyPassword } from '@/lib/auth/utils'

export async function POST(request: NextRequest) {
    try {
        const { password } = await request.json()

        if (!password) {
            return NextResponse.json(
                { error: 'Password is required' },
                { status: 400 }
            )
        }

        // Verify against any admin user
        const users = await sheetsClient.getUsers()
        const adminUsers = users.filter(u => u.role === 'admin')

        const isValid = adminUsers.some(admin => verifyPassword(password, admin.passwordHash))

        if (!isValid) {
            return NextResponse.json(
                { error: 'Invalid admin password' },
                { status: 401 }
            )
        }

        await sheetsClient.resetAllBreakData()
        return NextResponse.json({ success: true, message: 'System reset successful' })
    } catch (error) {
        console.error('Reset API Error:', error)
        return NextResponse.json({ error: 'Failed to reset system data' }, { status: 500 })
    }
}
