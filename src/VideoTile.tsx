import { useEffect, useRef } from 'react'

type Props = {
  title: string
  stream: MediaStream | null
  muted?: boolean
  placeholder: string
}

export default function VideoTile({ title, stream, muted = false, placeholder }: Props) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream
    }
  }, [stream])

  return (
    <div className="tile">
      <div className="tile-title">{title}</div>
      <div className="tile-body">
        <video ref={ref} autoPlay playsInline muted={muted} />
        {!stream && <div className="tile-placeholder">{placeholder}</div>}
      </div>
    </div>
  )
}
