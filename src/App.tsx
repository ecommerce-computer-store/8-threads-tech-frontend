import React, { useState, useEffect } from 'react'
import api from './api/axios'
import './App.css'

interface DemoPasswordResponse {
  password: string
}

function App() {
  const [demoPassword, setDemoPassword] = useState<string>('loading...')
  const [username, setUsername] = useState<string>('')
  const [password, setPassword] = useState<string>('')

  useEffect(() => {
    api.get<DemoPasswordResponse>('/api/demo/password')
      .then(res => setDemoPassword(res.data.password))
      .catch(() => setDemoPassword('(backend offline)'))
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    alert(`Submitted!\nUsername: ${username}\nPassword: ${password}`)
  }

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">Sign In</h1>

        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
        </div>

        <div className="field">
          <span className="demo-hint">
            Password from backend: <code>{demoPassword}</code>
          </span>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>

        <button className="btn" onClick={handleSubmit}>Login</button>
      </div>
    </div>
  )
}

export default App
