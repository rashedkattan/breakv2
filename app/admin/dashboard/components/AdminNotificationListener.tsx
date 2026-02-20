'use client'

import { useEffect, useRef } from 'react'
import toast from 'react-hot-toast'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'

export default function AdminNotificationListener() {
        // Track known chat message IDs
        const knownChatIdsRef = useRef<Set<string>>(new Set())
    const { playNotification } = useSoundNotification()
    const knownRequestsRef = useRef<Set<string>>(new Set())
    const isFirstLoadRef = useRef(true)
    const settingsRef = useRef({ playSounds: true })

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch('/api/settings')
                if (response.ok) {
                    const contentType = response.headers.get('content-type')
                    if (contentType && contentType.includes('application/json')) {
                        const data = await response.json()
                        settingsRef.current = data
                    }
                }
            } catch (error) {
                console.error('Failed to fetch settings for notifications:', error)
            }
        }

        fetchSettings()
        const settingsInterval = setInterval(fetchSettings, 5000)
        return () => clearInterval(settingsInterval)
    }, [])

    const knownExceededBreaksRef = useRef<Set<string>>(new Set())

    useEffect(() => {
        const checkNotifications = async () => {
            // 1. Check for NEW requests
            try {
                const response = await fetch('/api/breaks/queue')
                            // 3. Check for new chat messages from employees
                            try {
                                const response = await fetch('/api/chat/conversations?role=admin')
                                if (response.ok) {
                                    const data = await response.json()
                                    const messages = data.messages || []
                                    // Only consider messages sent by employees to admin
                                    const employeeMessages = messages.filter((msg: any) => msg.role === 'employee')
                                    const currentIds = new Set<string>(employeeMessages.map((m: any) => m.id))
                                    if (!isFirstLoadRef.current) {
                                        const newMsgs = employeeMessages.filter((msg: any) => !knownChatIdsRef.current.has(msg.id))
                                        if (newMsgs.length > 0) {
                                            playNotification(settingsRef.current.playSounds)
                                            toast('New message from employee', {
                                                icon: '💬',
                                                duration: 5000,
                                                position: 'top-right',
                                            })
                                        }
                                    }
                                    knownChatIdsRef.current = currentIds
                                }
                            } catch (error) {
                                console.error('Failed to fetch chat messages for notifications:', error)
                            }
                if (response.ok) {
                    const data = await response.json()
                    const queue = data.queue || []
                    const currentIds = new Set<string>(queue.map((r: any) => r.id as string))

                    if (!isFirstLoadRef.current) {
                        const newItems = queue.filter((req: any) => !knownRequestsRef.current.has(req.id))
                        if (newItems.length > 0) {
                            console.log(`[NotificationListener] Found ${newItems.length} new requests!`)
                            playNotification(settingsRef.current.playSounds)
                            toast.success(`New break request from ${newItems[0].employeeName}${newItems.length > 1 ? ` and ${newItems.length - 1} others` : ''}`, {
                                duration: 5000,
                                position: 'top-right',
                            })
                        }
                    }
                    knownRequestsRef.current = currentIds
                }
            } catch (error) {
                console.error('Failed to fetch requests for notifications:', error)
            }

            // 2. Check for EXCEEDED breaks (Active)
            try {
                const response = await fetch('/api/breaks/active')
                if (response.ok) {
                    const data = await response.json()
                    const activeBreaks = data.employees || []

                    const currentExceededIds = new Set<string>()
                    const now = Date.now()

                    activeBreaks.forEach((brk: any) => {
                        if (brk.startedAtRaw) {
                            const start = new Date(brk.startedAtRaw).getTime()
                            const durationMs = brk.duration * 60 * 1000
                            if (now - start > durationMs) {
                                currentExceededIds.add(brk.id)
                            }
                        }
                    })

                    // Check for NEW exceeded breaks that weren't known before
                    const newExceeded = [...currentExceededIds].filter(id => !knownExceededBreaksRef.current.has(id))

                    if (newExceeded.length > 0) {
                        // Find the name of the first new exceeded person
                        const employeeName = activeBreaks.find((b: any) => b.id === newExceeded[0])?.employeeName || 'Employee'

                        console.log(`[NotificationListener] Found ${newExceeded.length} exceeded breaks!`)

                        // Play sound (always play if new exceeded found, even if first load? Maybe not first load if page refreshed, but exceeding is a critical state so maybe yes. 
                        // But let's stick to "not first load" for sound to avoid noise on refresh, OR since this is "exceeded", maybe we WANT to know immediately on login?
                        // Let's allow it on first load too if it wasn't tracked locally, but actually `knownExceededBreaksRef` starts empty.
                        // If I refresh page, I don't want 5 dings if 5 people are over.
                        // So let's suppress on first load IF we consider the "Queue" logic. 
                        // But for Exceeded, maybe we want a reminder? 
                        // Let's stick to consistent behavior: warning when it *becomes* exceeded or if we discover it new. 
                        // To avoid spam on F5, we might suppress initial sound for existing exceeded breaks. 

                        if (!isFirstLoadRef.current) { // Only notify for "newly detected" transitions after load
                            playNotification(settingsRef.current.playSounds)
                            toast.error(`Break limit exceeded for ${employeeName}${newExceeded.length > 1 ? ` and ${newExceeded.length - 1} others` : ''}!`, {
                                duration: 8000, // Longer duration for error
                                position: 'top-center',
                                icon: '⚠️'
                            })
                        } else {
                            // On first load, maybe just log it or show a silent toast? 
                            // User wants "warn the admin". 
                            // If I login and someone is 10 mins over, I should probably know. 
                            // But usually "notification" implies "change of state".
                            // I'll silently track them so next poll doesn't trigger, unless they transition now.
                            console.log('[NotificationListener] Initial load found exceeded breaks (suppressing sound):', newExceeded)
                        }
                    }

                    // Update ref
                    knownExceededBreaksRef.current = currentExceededIds
                }
            } catch (error) {
                console.error('Failed to fetch active breaks for notifications:', error)
            }

            isFirstLoadRef.current = false
        }

        // Initial fetch
        checkNotifications()

        // Poll every 1 second
        const interval = setInterval(checkNotifications, 1000)
        return () => clearInterval(interval)
    }, [playNotification])

    return null // This component doesn't render anything
}
