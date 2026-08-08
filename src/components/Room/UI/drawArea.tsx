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
    <div className='border-0 border-red-500 p-2 sm:p-3 lg:p-4 xl:p-6 py-2 h-full w-full min-w-0 gap-2 sm:gap-3 lg:gap-4 flex flex-col justify-center min-h-0'>

      <Canvas roomCode={roomCode} canDraw={canDraw} color={color} size={size} currentTurn={currentTurn} />

      <div className="min-h-8 sm:min-h-10 max-w-[800px] w-full min-w-0 mx-auto border border-white/70 flex flex-nowrap items-center justify-start overflow-x-auto overflow-y-hidden text-white [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/30">

        {/* Tools */}
        <div className="h-full shrink-0 flex items-center px-1.5 sm:px-2 xl:px-4 gap-1.5 sm:gap-2.5 xl:gap-6 border-r border-white/40">
          <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px] shrink-0" strokeWidth={2} />
          <Eraser className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px] shrink-0" strokeWidth={2} />
          <Slash className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px] shrink-0" strokeWidth={2} />
          <Circle className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px] shrink-0" strokeWidth={2} />
          <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 xl:w-[18px] xl:h-[18px] shrink-0" strokeWidth={2} />
        </div>

        {/* Brush Sizes */}
        <div className="h-full shrink-0 flex items-center px-2 sm:px-4 xl:px-8 gap-2 sm:gap-4 xl:gap-10 border-r border-white/40">
          <div
            onClick={() => selectSize(6)}
            className={`shrink-0 w-1.5 h-1.5 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 6 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <div
            onClick={() => selectSize(10)}
            className={`shrink-0 w-2.5 h-2.5 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 10 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <div
            onClick={() => selectSize(16)}
            className={`shrink-0 w-4 h-4 rounded-full bg-white ${canDraw ? 'cursor-pointer' : ''} ${size === 16 ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
        </div>

        {/* Colors */}
        <div className="h-full shrink-0 flex items-center px-1.5 sm:px-2.5 xl:px-4 gap-1.5 sm:gap-2 xl:gap-3 border-r border-white/40">
          <button
            type="button"
            onClick={() => selectColor('#000000')}
            className={`w-4 h-4 xl:w-5 xl:h-5 shrink-0 bg-black ${color === '#000000' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <button
            type="button"
            onClick={() => selectColor('#2E5CB8')}
            className={`w-4 h-4 xl:w-5 xl:h-5 shrink-0 bg-[#2E5CB8] ${color === '#2E5CB8' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <button
            type="button"
            onClick={() => selectColor('#E53935')}
            className={`w-4 h-4 xl:w-5 xl:h-5 shrink-0 bg-[#E53935] ${color === '#E53935' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <button
            type="button"
            onClick={() => selectColor('#43A047')}
            className={`w-4 h-4 xl:w-5 xl:h-5 shrink-0 bg-[#43A047] ${color === '#43A047' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
          <button
            type="button"
            onClick={() => selectColor('#FDD835')}
            className={`w-4 h-4 xl:w-5 xl:h-5 shrink-0 bg-[#FDD835] ${color === '#FDD835' ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          />
        </div>

        {/* Trash */}
        <div
          onClick={clearCanvas}
          className={`shrink-0 flex justify-center items-center ml-auto mr-1.5 sm:mr-2 px-1.5 ${canDraw ? 'cursor-pointer' : ''}`}
        >
          <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 xl:w-[22px] xl:h-[22px] shrink-0" strokeWidth={2} />
        </div>

      </div>

    </div>
  )
}

export default drawArea
