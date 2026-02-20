import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient, ChatMessage } from '@/lib/sheets/client'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const username = searchParams.get('username')

        const allMessages = await sheetsClient.getChatMessages(200) // Get last 200 messages

        // If username provided, filter messages for that specific conversation
        if (username) {
            // Filter messages where:
            // - User sent to admin: sender === username AND recipient === 'admin'
            // - Admin sent to user: sender === 'admin' AND recipient === username
            const filteredMessages = allMessages.filter((msg: ChatMessage) =>
                (msg.sender === username && msg.recipient === 'admin') ||
                (msg.sender === 'admin' && msg.recipient === username)
            )

            return NextResponse.json({ messages: filteredMessages })
        }

        // Return all messages (for admin to see all conversations)
        return NextResponse.json({ messages: allMessages })
    } catch (error) {
        console.error('Error fetching chat messages:', error)
        return NextResponse.json(
            { error: 'Failed to fetch messages' },
            { status: 500 }
        )
    }
}
