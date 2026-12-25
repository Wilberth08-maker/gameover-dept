import { BARBERS } from '../../data/business'
import { BookButton } from './BookButton'

/** Un botón debajo de cada foto, en el mismo orden que cuelgan en la escena. */
export function RoomPanel() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {BARBERS.map((barber) => (
        <BookButton key={barber.id} barber={barber} label="AGENDAR" />
      ))}
    </div>
  )
}
