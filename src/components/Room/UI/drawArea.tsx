import { useState } from 'react'
import Canvas from '../components/canvas'
import { Circle, Dot, Eraser, Pencil, Slash, Square, Trash2 } from 'lucide-react'
import { socket } from '@/lib/socket'
import { EVENTS } from '../../../../shared/event'

type DrawAreaProps = {
  roomCode: string
  canDraw: boolean
  currentTurn: number
}

const drawArea = ({ roomCode, canDraw, currentTurn }: DrawAreaProps) => {
  const [color, setColor] = useState('#000000')
  const [size, setSize] = useState(10)

  const selectSize = (s: number) => {
    if (canDraw) setSize(s)
  }

  const selectColor = (c: string) => {
    if (canDraw) setColor(c)
  }

  const clearCanvas = () => {
    if (!canDraw) return
    socket.emit(EVENTS.CLEAR_CANVAS, { roomCode })
  }

  return (
    <div className='border-0 border-red-500 p-8 py-2 h-full gap-4 flex flex-col'>

      <Canvas roomCode={roomCode} canDraw={canDraw} color={color} size={size} currentTurn={currentTurn} />

      <div className="h-14 border border-white/70 flex items-center text-white">

  {/* Tools */}
  <div className="h-full flex items-center px-4 gap-6 border-r border-white/40">
    <Pencil size={24} strokeWidth={2} />
    <Eraser size={24} strokeWidth={2} />
    <Slash size={24} strokeWidth={2} />
    <Circle size={24} strokeWidth={2} />
    <Square size={24} strokeWidth={2} />
  </div>

  {/* Brush Sizes */}
  <div className="h-full flex items-center px-8 gap-10 border-r border-white/40">
    <div
      onClick={() => selectSize(6)}
      className={`w-1.5 h-1.5 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 6 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <div
      onClick={() => selectSize(10)}
      className={`w-2.5 h-2.5 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 10 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <div
      onClick={() => selectSize(16)}
      className={`w-4 h-4 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 16 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
  </div>

  {/* Colors */}
  <div className="h-full flex items-center px-4 gap-3 border-r border-white/40">
    <button
      type="button"
      onClick={() => selectColor('#000000')}
      className={`w-7 h-7 bg-black ${color === '#000000' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <button
      type="button"
      onClick={() => selectColor('#2E5CB8')}
      className={`w-7 h-7 bg-[#2E5CB8] ${color === '#2E5CB8' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <button
      type="button"
      onClick={() => selectColor('#E53935')}
      className={`w-7 h-7 bg-[#E53935] ${color === '#E53935' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <button
      type="button"
      onClick={() => selectColor('#43A047')}
      className={`w-7 h-7 bg-[#43A047] ${color === '#43A047' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
    <button
      type="button"
      onClick={() => selectColor('#FDD835')}
      className={`w-7 h-7 bg-[#FDD835] ${color === '#FDD835' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
    />
  </div>

  {/* Trash */}
  <div
    onClick={clearCanvas}
    className={`flex-1 flex justify-center items-center ${canDraw ? 'cursor-pointer' : ''}`}
  >
    <Trash2 size={28} strokeWidth={2} />
  </div>

</div>

    </div>
  )
}

export default drawArea
