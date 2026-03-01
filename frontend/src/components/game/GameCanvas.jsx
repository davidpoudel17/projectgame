import React, { useRef, useEffect, useCallback, useState } from 'react'
import { useWebSocket } from '../../hooks/useWebSocket'
import useAuthStore from '../../store/authStore'

// ─── Game Constants ──────────────────────────────────────────────────────────
const CANVAS_W = 800
const CANVAS_H = 600
const TARGET_SIZE = 40
const TARGET_SPEED_MIN = 80
const TARGET_SPEED_MAX = 180
const SPAWN_INTERVAL = 1200
const MAX_TARGETS = 8
const TARGET_COLORS = ['#00d4ff', '#ff00ff', '#ff6b00', '#00ff88', '#ffcc00']
const BULLET_SPEED = 600

// ─── Types ────────────────────────────────────────────────────────────────────
let nextId = 1
function createTarget(canvasW, canvasH) {
  const side = Math.floor(Math.random() * 4)
  let x, y, vx, vy
  const speed = TARGET_SPEED_MIN + Math.random() * (TARGET_SPEED_MAX - TARGET_SPEED_MIN)
  const angle = Math.random() * Math.PI * 2
  vx = Math.cos(angle) * speed
  vy = Math.sin(angle) * speed

  switch (side) {
    case 0: x = Math.random() * canvasW; y = -TARGET_SIZE; break
    case 1: x = canvasW + TARGET_SIZE; y = Math.random() * canvasH; break
    case 2: x = Math.random() * canvasW; y = canvasH + TARGET_SIZE; break
    default: x = -TARGET_SIZE; y = Math.random() * canvasH; break
  }

  return {
    id: `t_${nextId++}`,
    x, y, vx, vy,
    radius: TARGET_SIZE / 2,
    hp: 1,
    color: TARGET_COLORS[Math.floor(Math.random() * TARGET_COLORS.length)],
    points: Math.floor(Math.random() * 3 + 1) * 10,
    rotation: 0,
    rotSpeed: (Math.random() - 0.5) * 4,
    scale: 0.1,
  }
}

function createBullet(x, y, tx, ty) {
  const dx = tx - x
  const dy = ty - y
  const dist = Math.sqrt(dx * dx + dy * dy)
  return {
    id: `b_${nextId++}`,
    x, y,
    vx: (dx / dist) * BULLET_SPEED,
    vy: (dy / dist) * BULLET_SPEED,
    radius: 4,
    alive: true,
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function GameCanvas({ onGameOver }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    targets: [],
    bullets: [],
    particles: [],
    score: 0,
    running: true,
    lastTime: 0,
    spawnTimer: 0,
    frameCount: 0,
    fps: 0,
    fpsTimer: 0,
    shotSequence: 0,
  })
  const [uiScore, setUiScore] = useState(0)
  const [uiBalance, setUiBalance] = useState(null)
  const [uiConnected, setUiConnected] = useState(false)
  const [gameMessage, setGameMessage] = useState('')
  const animRef = useRef(null)

  const { isConnected, balance, shoot, hit, endGame, onMessage } = useWebSocket()
  const { user } = useAuthStore()

  // Sync connection status
  useEffect(() => setUiConnected(isConnected), [isConnected])
  useEffect(() => { if (balance !== null) setUiBalance(balance) }, [balance])

  // Handle WS messages
  useEffect(() => {
    const unsubs = [
      onMessage('shoot_confirmed', (data) => {
        stateRef.current.shotSequence = data.sequence
        setUiBalance(data.balance)
      }),
      onMessage('hit_confirmed', (data) => {
        setUiBalance(data.balance)
        flashMessage(`+${data.reward} 🪙`, '#00ff88')
      }),
      onMessage('insufficient_funds', () => {
        flashMessage('NO COINS!', '#ff0044')
      }),
      onMessage('error', (data) => {
        console.warn('Game error:', data.message)
      }),
    ]
    return () => unsubs.forEach(u => u())
  }, [onMessage])

  function flashMessage(text, color) {
    setGameMessage({ text, color })
    setTimeout(() => setGameMessage(''), 2000)
  }

  // ─── Game Loop ─────────────────────────────────────────────────────────────
  const gameLoop = useCallback((timestamp) => {
    const state = stateRef.current
    if (!state.running) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const dt = Math.min((timestamp - (state.lastTime || timestamp)) / 1000, 0.05)
    state.lastTime = timestamp
    state.frameCount++
    state.fpsTimer += dt
    if (state.fpsTimer >= 1) {
      state.fps = Math.round(state.frameCount / state.fpsTimer)
      state.frameCount = 0
      state.fpsTimer = 0
    }

    // Spawn targets
    state.spawnTimer += dt
    if (state.spawnTimer >= SPAWN_INTERVAL / 1000 && state.targets.length < MAX_TARGETS) {
      state.targets.push(createTarget(CANVAS_W, CANVAS_H))
      state.spawnTimer = 0
    }

    // Update targets
    state.targets = state.targets.filter(t => {
      t.x += t.vx * dt
      t.y += t.vy * dt
      t.rotation += t.rotSpeed * dt
      t.scale = Math.min(t.scale + dt * 3, 1)
      // Bounce off walls
      if (t.x - t.radius < 0 || t.x + t.radius > CANVAS_W) t.vx *= -1
      if (t.y - t.radius < 0 || t.y + t.radius > CANVAS_H) t.vy *= -1
      t.x = Math.max(t.radius, Math.min(CANVAS_W - t.radius, t.x))
      t.y = Math.max(t.radius, Math.min(CANVAS_H - t.radius, t.y))
      return t.hp > 0
    })

    // Update bullets
    state.bullets = state.bullets.filter(b => {
      if (!b.alive) return false
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.x < 0 || b.x > CANVAS_W || b.y < 0 || b.y > CANVAS_H) return false

      // Collision with targets
      for (let t of state.targets) {
        if (t.hp <= 0) continue
        const dx = b.x - t.x
        const dy = b.y - t.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < t.radius + b.radius) {
          t.hp -= 1
          b.alive = false
          if (t.hp <= 0) {
            state.score += t.points
            setUiScore(state.score)
            // Emit particles
            for (let i = 0; i < 12; i++) {
              const angle = (i / 12) * Math.PI * 2
              state.particles.push({
                x: t.x, y: t.y,
                vx: Math.cos(angle) * (100 + Math.random() * 150),
                vy: Math.sin(angle) * (100 + Math.random() * 150),
                life: 1, color: t.color, radius: 3 + Math.random() * 3,
              })
            }
            // Notify server
            hit(t.id, state.shotSequence)
          }
          return false
        }
      }
      return b.alive
    })

    // Update particles
    state.particles = state.particles.filter(p => {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt * 2
      p.radius *= 0.97
      return p.life > 0
    })

    // ─── Render ───────────────────────────────────────────────────────────────
    // Background
    ctx.fillStyle = '#0a0a0f'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // Grid
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.05)'
    ctx.lineWidth = 1
    for (let x = 0; x <= CANVAS_W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke()
    }
    for (let y = 0; y <= CANVAS_H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke()
    }

    // Targets
    for (const t of state.targets) {
      if (t.hp <= 0) continue
      ctx.save()
      ctx.translate(t.x, t.y)
      ctx.rotate(t.rotation)
      ctx.scale(t.scale, t.scale)

      // Glow
      ctx.shadowBlur = 20
      ctx.shadowColor = t.color

      // Outer ring
      ctx.beginPath()
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2)
      ctx.strokeStyle = t.color
      ctx.lineWidth = 2
      ctx.stroke()

      // Inner cross
      ctx.beginPath()
      ctx.moveTo(-t.radius + 8, 0); ctx.lineTo(t.radius - 8, 0)
      ctx.moveTo(0, -t.radius + 8); ctx.lineTo(0, t.radius - 8)
      ctx.strokeStyle = t.color
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Center dot
      ctx.beginPath()
      ctx.arc(0, 0, 4, 0, Math.PI * 2)
      ctx.fillStyle = t.color
      ctx.fill()

      ctx.restore()
    }

    // Bullets
    ctx.shadowBlur = 15
    ctx.shadowColor = '#ffcc00'
    ctx.fillStyle = '#ffcc00'
    for (const b of state.bullets) {
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
      ctx.fill()
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = p.life
      ctx.shadowBlur = 8
      ctx.shadowColor = p.color
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.shadowBlur = 0

    // FPS counter
    ctx.fillStyle = 'rgba(96, 96, 160, 0.8)'
    ctx.font = '11px monospace'
    ctx.fillText(`FPS: ${state.fps}`, 10, CANVAS_H - 10)

    animRef.current = requestAnimationFrame(gameLoop)
  }, [hit])

  useEffect(() => {
    animRef.current = requestAnimationFrame(gameLoop)
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [gameLoop])

  // Click = shoot
  const handleCanvasClick = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = CANVAS_W / rect.width
    const scaleY = CANVAS_H / rect.height
    const x = (e.clientX - rect.left) * scaleX
    const y = (e.clientY - rect.top) * scaleY

    // Local bullet
    stateRef.current.bullets.push(
      createBullet(CANVAS_W / 2, CANVAS_H, x, y)
    )

    // Server shoot event
    shoot(x, y)
  }, [shoot])

  const handleEndGame = useCallback(() => {
    stateRef.current.running = false
    if (animRef.current) cancelAnimationFrame(animRef.current)
    endGame()
    onGameOver && onGameOver({ score: stateRef.current.score })
  }, [endGame, onGameOver])

  return (
    <div className="flex flex-col items-center gap-4">
      {/* HUD */}
      <div className="w-full max-w-[800px] flex items-center justify-between px-2">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${uiConnected ? 'bg-arcade-success animate-pulse' : 'bg-arcade-danger'}`} />
            <span className="text-xs text-arcade-muted">{uiConnected ? 'CONNECTED' : 'DISCONNECTED'}</span>
          </div>
          <div className="text-arcade-warning font-bold">
            🪙 {uiBalance !== null ? uiBalance.toLocaleString() : '...'}
          </div>
        </div>
        <div className="text-arcade-primary font-bold text-lg">
          SCORE: {uiScore.toLocaleString()}
        </div>
        <button onClick={handleEndGame} className="btn-danger text-xs py-1 px-3">
          END GAME
        </button>
      </div>

      {/* Game Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          className="border border-arcade-border rounded-xl cursor-crosshair scanline"
          style={{ maxWidth: '100%', height: 'auto' }}
        />

        {/* Game Message Overlay */}
        {gameMessage && (
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
              text-2xl font-bold pointer-events-none animate-float"
            style={{ color: gameMessage.color, textShadow: `0 0 20px ${gameMessage.color}` }}
          >
            {gameMessage.text}
          </div>
        )}

        {/* Not connected overlay */}
        {!uiConnected && (
          <div className="absolute inset-0 bg-arcade-bg bg-opacity-80 flex items-center justify-center rounded-xl">
            <div className="text-center">
              <div className="text-arcade-danger text-xl font-bold mb-2">CONNECTING...</div>
              <div className="text-arcade-muted text-sm">Establishing game server connection</div>
            </div>
          </div>
        )}
      </div>

      <p className="text-arcade-muted text-xs text-center">
        CLICK TO SHOOT · Each shot costs 1 coin · Hit targets to earn coins
      </p>
    </div>
  )
}
