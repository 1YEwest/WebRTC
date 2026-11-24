import { useCallback, useEffect, useRef, useState } from 'react'

const SIGNALING_URL = 'wss://inai-col3.fishrungames.com/signaling/'

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

type SignalMessage =
  | { type: 'hello' }
  | { type: 'offer'; sdp: RTCSessionDescriptionInit }
  | { type: 'answer'; sdp: RTCSessionDescriptionInit }
  | { type: 'candidate'; candidate: RTCIceCandidateInit }
  | { type: 'peer-left' }

export type Status = 'idle' | 'connecting' | 'waiting' | 'in-call' | 'error'

export function useWebRTC() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)

  const wsRef = useRef<WebSocket | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const localRef = useRef<MediaStream | null>(null)
  const pendingRef = useRef<RTCIceCandidateInit[]>([])
  const queueRef = useRef<Promise<void>>(Promise.resolve())

  const send = useCallback((message: SignalMessage) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message))
    }
  }, [])

  const closePeer = useCallback(() => {
    const pc = pcRef.current
    if (pc) {
      pc.onicecandidate = null
      pc.ontrack = null
      pc.onconnectionstatechange = null
      pc.close()
      pcRef.current = null
    }
    pendingRef.current = []
  }, [])

  const createPeer = useCallback(() => {
    closePeer()
    const pc = new RTCPeerConnection(RTC_CONFIG)
    pcRef.current = pc

    localRef.current?.getTracks().forEach((track) => {
      pc.addTrack(track, localRef.current as MediaStream)
    })

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        send({ type: 'candidate', candidate: event.candidate.toJSON() })
      }
    }

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0])
    }

    pc.onconnectionstatechange = () => {
      if (pcRef.current !== pc) return
      if (pc.connectionState === 'connected') {
        setStatus('in-call')
      } else if (pc.connectionState === 'failed') {
        setError('Не удалось установить соединение')
        setStatus('waiting')
        setRemoteStream(null)
      }
    }

    return pc
  }, [closePeer, send])

  const flushCandidates = useCallback(async (pc: RTCPeerConnection) => {
    const pending = pendingRef.current
    pendingRef.current = []
    for (const candidate of pending) {
      await pc.addIceCandidate(candidate)
    }
  }, [])

  const handleMessage = useCallback(
    async (message: SignalMessage) => {
      switch (message.type) {
        case 'hello': {
          const pc = createPeer()
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          send({ type: 'offer', sdp: offer })
          break
        }
        case 'offer': {
          const pc = createPeer()
          await pc.setRemoteDescription(message.sdp)
          await flushCandidates(pc)
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          send({ type: 'answer', sdp: answer })
          break
        }
        case 'answer': {
          const pc = pcRef.current
          if (pc && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(message.sdp)
            await flushCandidates(pc)
          }
          break
        }
        case 'candidate': {
          const pc = pcRef.current
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(message.candidate)
          } else {
            pendingRef.current.push(message.candidate)
          }
          break
        }
        case 'peer-left': {
          closePeer()
          setRemoteStream(null)
          setStatus('waiting')
          break
        }
      }
    },
    [closePeer, createPeer, flushCandidates, send],
  )

  const cleanup = useCallback(() => {
    const ws = wsRef.current
    wsRef.current = null
    if (ws) {
      ws.onopen = null
      ws.onmessage = null
      ws.onclose = null
      ws.onerror = null
      ws.close()
    }
    closePeer()
    localRef.current?.getTracks().forEach((track) => track.stop())
    localRef.current = null
    setLocalStream(null)
    setRemoteStream(null)
  }, [closePeer])

  const connect = useCallback(async () => {
    if (wsRef.current) return
    setError(null)
    setStatus('connecting')
    setMicOn(true)
    setCamOn(true)

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    } catch {
      setError('Нет доступа к камере или микрофону')
      setStatus('error')
      return
    }
    localRef.current = stream
    setLocalStream(stream)

    const ws = new WebSocket(SIGNALING_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setStatus('waiting')
      send({ type: 'hello' })
    }

    ws.onmessage = async (event) => {
      let message: SignalMessage
      try {
        const raw = typeof event.data === 'string' ? event.data : await (event.data as Blob).text()
        message = JSON.parse(raw)
      } catch {
        return
      }
      queueRef.current = queueRef.current
        .then(() => handleMessage(message))
        .catch((e) => console.error(e))
    }

    ws.onerror = () => {
      setError('Ошибка соединения с сервером')
    }

    ws.onclose = () => {
      if (wsRef.current !== ws) return
      cleanup()
      setStatus('idle')
    }
  }, [cleanup, handleMessage, send])

  const disconnect = useCallback(() => {
    cleanup()
    setStatus('idle')
    setError(null)
  }, [cleanup])

  const toggleMic = useCallback(() => {
    const stream = localRef.current
    if (!stream) return
    const next = !stream.getAudioTracks().every((t) => t.enabled)
    stream.getAudioTracks().forEach((t) => (t.enabled = next))
    setMicOn(next)
  }, [])

  const toggleCam = useCallback(() => {
    const stream = localRef.current
    if (!stream) return
    const next = !stream.getVideoTracks().every((t) => t.enabled)
    stream.getVideoTracks().forEach((t) => (t.enabled = next))
    setCamOn(next)
  }, [])

  useEffect(() => cleanup, [cleanup])

  return {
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
  }
}
