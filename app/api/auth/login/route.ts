import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'
import { verifyPassword } from '@/lib/auth/utils'

export async function POST(request: NextRequest) {
    try {
        const { username, password } = await request.json()

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }

        // Get users from Google Sheets
        const users = await sheetsClient.getUsers()
        const user = users.find(u => u.username === username)

        if (!user) {
            return NextResponse.json(
                { error: 'Invalid username' },
                { status: 401 }
            )
        }

        // Admin users require password verification
        if (user.role === 'admin') {
            if (!password) {
                return NextResponse.json(
                    { error: 'Password is required for admin login' },
                    { status: 400 }
                )
            }

            // Verify admin password
            if (!verifyPassword(password, user.passwordHash)) {
                return NextResponse.json(
                    { error: 'Invalid password' },
                    { status: 401 }
                )
            }
        }
        // Employees can login without password (passwordless authentication)

        // Return user data (without password hash)
        return NextResponse.json({
            user: {
                username: user.username,
                fullName: user.fullName,
                role: user.role,
            },
        })
    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { error: 'An error occurred during login' },
            { status: 500 }
        )
    }
}
