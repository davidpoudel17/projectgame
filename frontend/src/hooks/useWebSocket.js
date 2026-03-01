import { useEffect, useRef, useState, useCallback } from 'react'
import wsManager from '../ws/WebSocketManager'
import useAuthStore from '../store/authStore'

export function useWebSocket() {
  const { accessToken, updateBalance } = useAuthStore()
  const [isConnected, setIsConnected] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [balance, setBalance] = useState(null)
  const [lastMessage, setLastMessage] = useState(null)
  const [error, setError] = useState(null)
  const handlersRef = useRef([])

  useEffect(() => {
    if (!accessToken) return

    wsManager.connect(accessToken)

    const unsubs = [
      wsManager.on('connected', () => setIsConnected(true)),
      wsManager.on('disconnected', () => setIsConnected(false)),
      wsManager.on('error', ({ error }) => setError(error?.message || 'WS Error')),
      wsManager.on('session_started', (data) => {
        setSessionId(data.session_id)
        setBalance(data.balance)
        updateBalance(data.balance)
      }),
      wsManager.on('shoot_confirmed', (data) => {
        setBalance(data.balance)
        updateBalance(data.balance)
      }),
      wsManager.on('hit_confirmed', (data) => {
        setBalance(data.balance)
        updateBalance(data.balance)
      }),
      wsManager.on('insufficient_funds', (data) => {
        setBalance(data.balance)
        updateBalance(data.balance)
      }),
      wsManager.on('*', (data) => setLastMessage(data)),
    ]

    return () => {
      unsubs.forEach(unsub => unsub())
      wsManager.disconnect()
    }
  }, [accessToken])

  const shoot = useCallback((x, y) => wsManager.shoot(x, y), [])
  const hit = useCallback((targetId, sequence) => wsManager.hit(targetId, sequence), [])
  const endGame = useCallback(() => wsManager.endGame(), [])

  const onMessage = useCallback((type, handler) => {
    return wsManager.on(type, handler)
  }, [])

  return {
    isConnected,
    sessionId,
    balance,
    lastMessage,
    error,
    shoot,
    hit,
    endGame,
    onMessage,
  }
}
