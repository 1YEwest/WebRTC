import VideoTile from './VideoTile'
import { useWebRTC, Status } from './useWebRTC'

const STATUS_TEXT: Record<Status, string> = {
  idle: 'Не подключено',
  connecting: 'Подключение...',
  waiting: 'Ожидание собеседника...',
  'in-call': 'Звонок идёт',
  error: 'Ошибка',
}

export default function App() {
  const {
    status,
    error,
    localStream,
    remoteStream,
    micOn,
    camOn,
    connect,
    disconnect,
    toggleMic,
    toggleCam,
  } = useWebRTC()

  const connected = status === 'waiting' || status === 'in-call'
  const busy = status === 'connecting'

  return (
    <div className="app">
      <h1>Видеособеседование</h1>
      <div className="status">
        {STATUS_TEXT[status]}
        {error && <span className="error"> — {error}</span>}
      </div>

      <div className="tiles">
        <VideoTile title="Вы" stream={localStream} muted placeholder="Камера выключена" />
        <VideoTile title="Собеседник" stream={remoteStream} placeholder="Нет собеседника" />
      </div>

      <div className="controls">
        <button onClick={connect} disabled={connected || busy}>
          Connect
        </button>
        <button onClick={disconnect} disabled={!connected && !busy}>
          Disconnect
        </button>
        <button onClick={toggleMic} disabled={!localStream}>
          {micOn ? 'Mute' : 'Unmute'}
        </button>
        <button onClick={toggleCam} disabled={!localStream}>
          {camOn ? 'Camera off' : 'Camera on'}
        </button>
      </div>
    </div>
  )
}
