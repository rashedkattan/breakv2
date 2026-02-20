import { NextRequest, NextResponse } from 'next/server'
import { sheetsClient, ChatMessage } from '@/lib/sheets/client'

export async function GET(request: NextRequest) {
    try {
        const allMessages = await sheetsClient.getChatMessages(200)

        // Get unique employee usernames who have chatted
        const employeeConversations = new Map<string, { username: string, fullName: string, lastMessage: string, lastTimestamp: string }>()

        allMessages.forEach((msg: ChatMessage) => {
            if (msg.role === 'employee') {
                // Track employee conversations
                if (!employeeConversations.has(msg.sender) ||
                    new Date(msg.timestamp) > new Date(employeeConversations.get(msg.sender)!.lastTimestamp)) {
                    employeeConversations.set(msg.sender, {
                        username: msg.sender,
                        fullName: msg.senderName,
                        lastMessage: msg.message,
                        lastTimestamp: msg.timestamp
                    })
                }
            }
        })

        // Convert map to array and sort by last message timestamp (most recent first)
        const conversations = Array.from(employeeConversations.values())
            .sort((a, b) => new Date(b.lastTimestamp).getTime() - new Date(a.lastTimestamp).getTime())

        return NextResponse.json({ conversations })
    } catch (error) {
        console.error('Error fetching conversations:', error)
        return NextResponse.json(
            { error: 'Failed to fetch conversations' },
            { status: 500 }
        )
    }
}
