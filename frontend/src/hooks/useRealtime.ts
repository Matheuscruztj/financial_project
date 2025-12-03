import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

export function useRealtime(apiBase: string, token: string, authHeaders: Record<string, string>, onBalanceChanged?: (data: any) => void, onNewTransaction?: (tx: any) => void) {
  const [socket, setSocket] = useState<Socket | null>(null)

  useEffect(() => {
    if (!token) return
    const s = io(apiBase, { transports: ['websocket'], autoConnect: true })
    setSocket(s)
    const join = async () => {
      const res = await fetch(`${apiBase}/api/users/profile`, { headers: authHeaders })
      const data = await res.json()
      const uid = data?.user?._id || data?._id || ''
      if (uid) s.emit('join-user', uid)
    }
    join()
    s.on('balance-changed', (d: any) => { onBalanceChanged?.(d) })
    s.on('new-transaction', (tx: any) => { onNewTransaction?.(tx) })
    return () => { s.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return socket
}

