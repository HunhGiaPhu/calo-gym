import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'

// Ảnh nhỏ của món đã chụp; bấm để xem to, bấm bất kỳ đâu hoặc Esc để đóng.
export default function Thumb({ id }) {
  const p = useLiveQuery(() => db.photos.get(id), [id])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!p) return null
  return (
    <>
      <button type="button" className="thumb" aria-label="Xem ảnh món" onClick={() => setOpen(true)}>
        <img src={p.src} alt="" />
      </button>
      {open && (
        <div className="photo-view" role="dialog" aria-label="Ảnh món" onClick={() => setOpen(false)}>
          <img src={p.src} alt="Ảnh món" />
        </div>
      )}
    </>
  )
}
