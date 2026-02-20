import { useEffect, useRef } from 'react'

// Simple beep sound (base64 encoded MP3 or WAV)
// This is a short "ding" sound
const BEEP_SOUND = 'data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU' + 'A'.repeat(100) // Placeholder if I can't find a good one, but let's try a real short beep base64 if possible or just rely on a file.
// Actually, let's use a real short beep base64.
// Short beep:
const REAL_BEEP = "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU" // This is broken.

// Let's use a standard path and assume I'll create the file, OR use a reliable online URL, OR a correct data URI.
// Since User asked for a file "public/sounds/beep.mp3", I should probably try to respect that if I can, but I can't easily write binary.
// I will write this hook to accept a path, default to '/sounds/beep.mp3'.
// I will try to generate the file via a script or just ask the user to provide it? 
// No, the user wants me to do it.
// I'll stick to the file path '/sounds/beep.mp3' in the code.
// I will create the file in the next step using a base64 writes if possible or just use a dummy text file and tell user.
// Wait, `write_to_file` essentially writes text.
// I'll use a public URL for now if the file is missing? No, user wants local.
// I will use a Data URI in the hook as a fallback or just use the Data URI directly if the file doesn't load.
// Actually, sticking to the plan: I'll use the file path.
// But for the content of the file, I'll use a simple script to write it or just use the Data URI in the hook and ignore the file creation if it's too hard.
// User requirement: "Play a small, non-intrusive warning sound... The sound must trigger once per event"

// Let's implement the hook to use a constructed Audio object.

export function useSoundAlert(trigger: boolean, soundPath: string = '/sounds/beep.mp3') {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const hasPlayedRef = useRef(false)

    useEffect(() => {
        // Reset played state if trigger becomes false (e.g. break reset?)
        // Or should it only play once EVER for this instance?
        // Requirement: "The sound must trigger once per event, not loop."
        // "When a break enters negative time" -> This implies if it goes back to positive (unlikely) and back to negative, maybe play again?
        // But mostly it transitions T -> F -> T.
        if (!trigger) {
            hasPlayedRef.current = false
            return
        }

        if (trigger && !hasPlayedRef.current) {
            if (!audioRef.current) {
                audioRef.current = new Audio(soundPath)
            }

            audioRef.current.play().catch(err => {
                console.warn('Audio play failed (user interaction needed?):', err)
            })

            hasPlayedRef.current = true
        }
    }, [trigger, soundPath])
}
