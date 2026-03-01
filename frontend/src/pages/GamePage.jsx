import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import GameCanvas from '../components/game/GameCanvas'

export default function GamePage() {
  const navigate = useNavigate()
  const [gameOver, setGameOver] = useState(false)
  const [finalScore, setFinalScore] = useState(0)

  const handleGameOver = useCallback(({ score }) => {
    setFinalScore(score)
    setGameOver(true)
  }, [])

  if (gameOver) {
    return (
      <div className="min-h-screen bg-arcade-bg">
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-[80vh]">
          <div className="card text-center max-w-md w-full">
            <div className="text-6xl mb-6">🎮</div>
            <h2 className="font-arcade text-3xl neon-text mb-2">GAME OVER</h2>
            <div className="text-arcade-warning text-4xl font-bold my-6">
              {finalScore.toLocaleString()} pts
            </div>
            <div className="space-y-3">
              <button onClick={() => navigate('/game')} className="btn-primary w-full py-3">
                PLAY AGAIN
              </button>
              <button onClick={() => navigate('/')} className="btn-secondary w-full py-3">
                BACK TO LOBBY
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-arcade-bg">
      <Navbar />
      <div className="py-6 px-4">
        <GameCanvas onGameOver={handleGameOver} />
      </div>
    </div>
  )
}
