'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

export interface ChatMessage {
    id: string
    sender: string
    senderName: string
    role: 'admin' | 'employee'
    message: string
    timestamp: string
}

interface UseChatPollingOptions {
    username: string
    pollingInterval?: number // in milliseconds
    enabled?: boolean
}

export const useChatPolling = ({ username, pollingInterval = 3000, enabled = true }: UseChatPollingOptions) => {
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [loading, setLoading] = useState(true)
    const [hasNewMessages, setHasNewMessages] = useState(false)
    const lastMessageIdRef = useRef<string | null>(null)
    const isFirstLoadRef = useRef(true)

    const fetchMessages = useCallback(async () => {
        if (!enabled) return

        try {
            const response = await fetch(`/api/chat/messages?username=${username}`)
            if (response.ok) {
                const data = await response.json()
                const newMessages: ChatMessage[] = data.messages || []

                // Check for new messages
                if (!isFirstLoadRef.current && newMessages.length > 0) {
                    const latestMessage = newMessages[newMessages.length - 1]
                    if (lastMessageIdRef.current && latestMessage.id !== lastMessageIdRef.current) {
                        setHasNewMessages(true)
                    }
                    lastMessageIdRef.current = latestMessage.id
                } else if (newMessages.length > 0) {
                    lastMessageIdRef.current = newMessages[newMessages.length - 1].id
                }

                isFirstLoadRef.current = false
                setMessages(newMessages)
            }
            setLoading(false)
        } catch (error) {
            console.error('Error fetching chat messages:', error)
            setLoading(false)
        }
    }, [username, enabled])

    useEffect(() => {
        if (!enabled) return;

        // Initial fetch
        fetchMessages();

        // Debounced polling
        let lastCall = Date.now();
        const interval = setInterval(() => {
            const now = Date.now();
            if (now - lastCall >= Math.max(pollingInterval, 5000)) { // Minimum 5s interval
                fetchMessages();
                lastCall = now;
            }
        }, Math.max(pollingInterval, 5000));

        return () => {
            clearInterval(interval);
        };
    }, [fetchMessages, pollingInterval, enabled]);

    const markAsRead = useCallback(() => {
        setHasNewMessages(false)
    }, [])

    const sendMessage = useCallback(async (messageText: string, senderName: string, role: 'admin' | 'employee', recipient: string) => {
        try {
            const response = await fetch('/api/chat/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sender: username,
                    senderName,
                    recipient,
                    role,
                    message: messageText
                })
            })

            if (response.ok) {
                // Immediately fetch new messages to update UI
                await fetchMessages()
                return true
            }
            return false
        } catch (error) {
            console.error('Error sending message:', error)
            return false
        }
    }, [username, fetchMessages])

    return {
        messages,
        loading,
        hasNewMessages,
        markAsRead,
        sendMessage,
        refetch: fetchMessages
    }
}
