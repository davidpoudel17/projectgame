const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8001'

export class WebSocketManager {
  constructor() {
    this.ws = null
    this.reconnectAttempts = 0
    this.maxReconnects = 5
    this.reconnectDelay = 1000
    this.handlers = {}
    this.pendingMessages = []
    this.connected = false
    this.sessionId = null
    this.pingInterval = null
    this.token = null
  }

  connect(token) {
    this.token = token
    const url = `${WS_URL}/ws/game/?token=${encodeURIComponent(token)}`

    this.ws = new WebSocket(url)

    this.ws.onopen = () => {
      this.connected = true
      this.reconnectAttempts = 0
      this._startPing()
      this._flushPending()
      this._emit('connected', {})
    }

    this.ws.onclose = (event) => {
      this.connected = false
      this.sessionId = null
      this._stopPing()
      this._emit('disconnected', { code: event.code })

      if (event.code !== 1000 && event.code !== 4001 && this.reconnectAttempts < this.maxReconnects) {
        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts)
        this.reconnectAttempts++
        setTimeout(() => this.connect(this.token), delay)
      }
    }

    this.ws.onerror = (error) => {
      this._emit('error', { error })
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'session_started') {
          this.sessionId = data.session_id
        }
        this._emit(data.type, data)
        this._emit('*', data)
      } catch (e) {
        console.error('WS parse error:', e)
      }
    }
  }

  disconnect() {
    this._stopPing()
    if (this.ws) {
      this.ws.close(1000, 'User logout')
      this.ws = null
    }
    this.connected = false
    this.reconnectAttempts = this.maxReconnects // Prevent reconnect
  }

  send(type, data = {}) {
    const message = JSON.stringify({ type, ...data, client_ts: Date.now() })
    if (this.connected && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(message)
    } else {
      this.pendingMessages.push(message)
    }
  }

  shoot(x, y) {
    this.send('shoot', { x, y })
  }

  hit(targetId, sequence) {
    this.send('hit', { target_id: targetId, sequence })
  }

  endGame() {
    this.send('end_game', {})
  }

  on(event, handler) {
    if (!this.handlers[event]) this.handlers[event] = []
    this.handlers[event].push(handler)
    return () => this.off(event, handler)
  }

  off(event, handler) {
    if (this.handlers[event]) {
      this.handlers[event] = this.handlers[event].filter(h => h !== handler)
    }
  }

  _emit(event, data) {
    const handlers = this.handlers[event] || []
    handlers.forEach(h => {
      try { h(data) } catch (e) { console.error('WS handler error:', e) }
    })
  }

  _startPing() {
    this.pingInterval = setInterval(() => {
      if (this.connected) this.send('ping', {})
    }, 30000)
  }

  _stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
  }

  _flushPending() {
    while (this.pendingMessages.length > 0 && this.connected) {
      this.ws.send(this.pendingMessages.shift())
    }
  }

  get isConnected() {
    return this.connected
  }
}

// Singleton
const wsManager = new WebSocketManager()
export default wsManager
