import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient } from '@/lib/sheets/client'

export const dynamic = 'force-dynamic'
import { generateUsername, hashPassword } from '@/lib/auth/utils'

// Get all employees
export async function GET(request: NextRequest) {
    try {
        const employees = await sheetsClient.getEmployees()
        return NextResponse.json({ employees })
    } catch (error) {
        console.error('Get employees error:', error)
        return NextResponse.json(
            { error: 'Failed to get employees' },
            { status: 500 }
        )
    }
}

// Add new employee
export async function POST(request: NextRequest) {
    try {
        const { fullName, password } = await request.json()

        if (!fullName || !password) {
            return NextResponse.json(
                { error: 'Full name and password are required' },
                { status: 400 }
            )
        }

        // Get existing users to generate unique username
        const users = await sheetsClient.getUsers()
        const username = generateUsername(fullName, users.map(u => u.username))

        // Create user account
        await sheetsClient.addUser({
            username,
            fullName,
            role: 'employee',
            passwordHash: hashPassword(password),
            createdAt: new Date().toISOString(),
        })

        // Create employee record
        await sheetsClient.addEmployee({
            username,
            fullName,
            remainingTime: 60,
            quickBreaksUsed: 0,
            status: 'available',
            lastBreakEnd: null,
            backgroundUrl: null,
            regularBreaksUsed: 0,
        })

        return NextResponse.json({
            success: true,
            username,
            fullName,
        })
    } catch (error) {
        console.error('Add employee error:', error)
        return NextResponse.json(
            { error: 'Failed to add employee' },
            { status: 500 }
        )
    }
}

// Delete employee
export async function DELETE(request: NextRequest) {
    try {
        const { username } = await request.json()

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }

        await sheetsClient.deleteEmployee(username)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Delete employee error:', error)
        return NextResponse.json(
            { error: 'Failed to delete employee' },
            { status: 500 }
        )
    }
}

// Update employee
export async function PUT(request: NextRequest) {
    try {
        const { username, updates } = await request.json()

        if (!username) {
            return NextResponse.json(
                { error: 'Username is required' },
                { status: 400 }
            )
        }
        if (!updates || typeof updates !== 'object' || Object.keys(updates).length === 0) {
            return NextResponse.json(
                { error: 'Updates object is required and cannot be empty.' },
                { status: 400 }
            )
        }

        // Validate allowed fields
        const allowedFields = ['fullName', 'remainingTime', 'quickBreaksUsed', 'status', 'lastBreakEnd', 'backgroundUrl', 'regularBreaksUsed'];
        const invalidFields = Object.keys(updates).filter(f => !allowedFields.includes(f));
        if (invalidFields.length > 0) {
            return NextResponse.json(
                { error: `Invalid update fields: ${invalidFields.join(', ')}` },
                { status: 400 }
            )
        }

        // Check if full name is being updated, if so update User record as well
        if (updates.fullName) {
            await sheetsClient.updateUser(username, { fullName: updates.fullName })
        }

        await sheetsClient.updateEmployee(username, updates)

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Update employee error:', error)
        return NextResponse.json(
            { error: 'Failed to update employee' },
            { status: 500 }
        )
    }
}
