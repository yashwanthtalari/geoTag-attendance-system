import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'

export function ConnectionStatus() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  return <span className={`connection-status ${online ? 'online' : 'offline'}`} role="status" aria-live="polite" title="Device network status. Attendance data in this prototype stays on this device.">
    {online ? <Wifi size={13} /> : <WifiOff size={13} />}
    {online ? 'Device online' : 'Offline'}
  </span>
}
