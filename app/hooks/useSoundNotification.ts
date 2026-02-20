'use client'

import { useCallback } from 'react'

export const useSoundNotification = () => {
    const playNotification = useCallback((enabled: boolean = true) => {
        if (!enabled) return

        try {
            // Check if AudioContext is available
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext
            if (!AudioContext) {
                console.warn('Web Audio API not supported')
                return
            }

            // Create audio context
            const audioContext = new AudioContext()

            console.log('[SoundNotification] Attempting to play sound. State:', audioContext.state)

            // Create a pleasant notification sound using oscillators
            const createNotificationSound = async () => {
                // Resume context if suspended (browser requirement)
                if (audioContext.state === 'suspended') {
                    await audioContext.resume()
                }

                const now = audioContext.currentTime

                // Create oscillator for the main tone (bell-like sound)
                const oscillator1 = audioContext.createOscillator()
                const oscillator2 = audioContext.createOscillator()
                const gainNode = audioContext.createGain()

                // First tone - higher frequency
                oscillator1.frequency.setValueAtTime(800, now) // E5 note
                oscillator1.type = 'sine'

                // Second tone - slightly lower for richness
                oscillator2.frequency.setValueAtTime(1000, now) // Higher harmonic
                oscillator2.type = 'sine'

                // Connect oscillators to gain node
                oscillator1.connect(gainNode)
                oscillator2.connect(gainNode)
                gainNode.connect(audioContext.destination)

                // Create envelope for natural sound decay
                gainNode.gain.setValueAtTime(0, now)
                gainNode.gain.linearRampToValueAtTime(0.3, now + 0.01) // Quick attack
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3) // Smooth decay

                // Start and stop
                oscillator1.start(now)
                oscillator2.start(now)
                oscillator1.stop(now + 0.3)
                oscillator2.stop(now + 0.3)

                // Clean up
                setTimeout(() => {
                    oscillator1.disconnect()
                    oscillator2.disconnect()
                    gainNode.disconnect()
                    audioContext.close()
                }, 400)
            }

            createNotificationSound()

        } catch (error) {
            console.error('Error playing notification sound:', error)
        }
    }, [])

    return { playNotification }
}
