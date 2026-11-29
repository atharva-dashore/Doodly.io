import { useEffect, useRef, type PointerEvent } from 'react'
import Image from 'next/image'
import { socket } from '@/lib/socket'
import { EVENTS } from '../../../../shared/event'
import { CANVAS_CONFIG, CanvasSnapshot, StrokePointData, StrokeStartData } from '../../../../shared/canvas'

// Fixed internal drawing resolution — every client maps its own on-screen
// canvas size to this grid, so broadcast coordinates line up for everyone.
const CANVAS_WIDTH = CANVAS_CONFIG.WIDTH
const CANVAS_HEIGHT = CANVAS_CONFIG.HEIGHT

type CanvasProps = {
  roomCode: string
  canDraw: boolean
  color: string
  size: number
  currentTurn: number
}

const canvas = ({ roomCode, canDraw, color, size, currentTurn }: CanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isDrawingRef = useRef(false)
  const lastLocalPointRef = useRef<StrokePointData | null>(null)

  const lastRemotePointRef = useRef<StrokePointData | null>(null)
  const remoteStyleRef = useRef<{ color: string; size: number }>({ color: '#000000', size: 4 })

  const getContext = () => canvasRef.current?.getContext('2d') ?? null

  const toCanvasPoint = (e: PointerEvent<HTMLCanvasElement>): StrokePointData => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    }
  }

  const drawSegment = (
    from: StrokePointData | null,
    to: StrokePointData,
    style: { color: string; size: number }
  ) => {
    const ctx = getContext()
    if (!ctx) return

    ctx.strokeStyle = style.color
    ctx.lineWidth = style.size
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.beginPath()
    ctx.moveTo(from?.x ?? to.x, from?.y ?? to.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }

  const clearCanvas = () => {
    const ctx = getContext()
    if (ctx) {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }
  }

  // A new turn always starts with a blank canvas.
  useEffect(() => {
    clearCanvas()
    lastLocalPointRef.current = null
    lastRemotePointRef.current = null
  }, [currentTurn])

  // Mirror the drawer's strokes for everyone else in the room.
  useEffect(() => {
    const onStart = (data: StrokeStartData) => {
      remoteStyleRef.current = { color: data.color, size: data.size }
      lastRemotePointRef.current = { x: data.x, y: data.y }
      drawSegment(null, { x: data.x, y: data.y }, remoteStyleRef.current)
    }

    const onDraw = (data: StrokePointData) => {
      drawSegment(lastRemotePointRef.current, data, remoteStyleRef.current)
      lastRemotePointRef.current = data
    }

    const onEnd = () => {
      lastRemotePointRef.current = null
    }

    const onClear = () => {
      clearCanvas()
    }

    // Everything drawn so far this turn, for late joiners and reconnects.
    const onSnapshot = ({ strokes }: CanvasSnapshot) => {
      clearCanvas()

      for (const stroke of strokes) {
        const style = { color: stroke.color, size: stroke.size }
        let previous: StrokePointData | null = null

        for (let i = 0; i + 1 < stroke.points.length; i += 2) {
          const point = { x: stroke.points[i], y: stroke.points[i + 1] }
          drawSegment(previous, point, style)
          previous = point
        }

        // If the drawer is mid-stroke, live points continue from here.
        remoteStyleRef.current = style
        lastRemotePointRef.current = previous
      }
    }

    socket.on(EVENTS.START_STROKE, onStart)
    socket.on(EVENTS.DRAW_STROKE, onDraw)
    socket.on(EVENTS.END_STROKE, onEnd)
    socket.on(EVENTS.CLEAR_CANVAS, onClear)
    socket.on(EVENTS.CANVAS_SNAPSHOT, onSnapshot)

    // Ask only once we're listening, so the snapshot can't arrive too early.
    socket.emit(EVENTS.GET_CANVAS, { roomCode })

    return () => {
      socket.off(EVENTS.START_STROKE, onStart)
      socket.off(EVENTS.DRAW_STROKE, onDraw)
      socket.off(EVENTS.END_STROKE, onEnd)
      socket.off(EVENTS.CLEAR_CANVAS, onClear)
      socket.off(EVENTS.CANVAS_SNAPSHOT, onSnapshot)
    }
  }, [roomCode])

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return

    const point = toCanvasPoint(e)
    isDrawingRef.current = true
    lastLocalPointRef.current = point

    drawSegment(null, point, { color, size })
    socket.emit(EVENTS.START_STROKE, { roomCode, ...point, color, size })
  }

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !isDrawingRef.current) return

    const point = toCanvasPoint(e)
    drawSegment(lastLocalPointRef.current, point, { color, size })
    lastLocalPointRef.current = point

    socket.emit(EVENTS.DRAW_STROKE, { roomCode, ...point })
  }

  const handlePointerUp = () => {
    if (!canDraw || !isDrawingRef.current) return

    isDrawingRef.current = false
    lastLocalPointRef.current = null
    socket.emit(EVENTS.END_STROKE, { roomCode })
  }

  return (
    <div className='flex-1 min-h-0 w-full max-w-240 max-h-150 aspect-[8/5] mx-auto bg-[#F8F5EC] bg-[linear-gradient(to_right,rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:30px_30px] bg-[position:-8px_0,-8px_0] relative'>

      <div className='absolute -top-7 -left-6'><Image src="/blue_tape.png" alt="tape" width={75} height={150} /></div>
      <div className='absolute -bottom-7 -right-6 rotate-180'><Image src="/blue_tape.png" alt="tape" width={75} height={150} /></div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`absolute inset-0 w-full h-full touch-none ${canDraw ? 'cursor-crosshair' : 'cursor-not-allowed'}`}
      />

    </div>
  )
}

export default canvas
