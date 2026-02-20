import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient, ChatMessage } from '@/lib/sheets/client'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { sender, senderName, recipient, role, message } = body

        // Validate required fields
        if (!sender || !senderName || !recipient || !role || !message) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        // Validate role
        if (role !== 'admin' && role !== 'employee') {
            return NextResponse.json(
                { error: 'Invalid role' },
                { status: 400 }
            )
        }

        // Create chat message
        const chatMessage: ChatMessage = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            sender,
            senderName,
            recipient,
            role,
            message: message.trim(),
            timestamp: new Date().toISOString(),
        }

        await sheetsClient.addChatMessage(chatMessage)

        return NextResponse.json({
            success: true,
            message: chatMessage
        })
    } catch (error) {
        console.error('Error sending chat message:', error)
        return NextResponse.json(
            { error: 'Failed to send message' },
            { status: 500 }
        )
    }
}
