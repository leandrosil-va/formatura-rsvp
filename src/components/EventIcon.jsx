import { Church, Camera, GraduationCap, Music, PartyPopper, ScrollText, Star, UtensilsCrossed, Wine } from 'lucide-react'

export const EVENT_ICONS = {
  scroll: { Icon: ScrollText, label: 'Diploma' },
  utensils: { Icon: UtensilsCrossed, label: 'Jantar' },
  party: { Icon: PartyPopper, label: 'Festa' },
  church: { Icon: Church, label: 'Cerimônia' },
  music: { Icon: Music, label: 'Música' },
  camera: { Icon: Camera, label: 'Fotos' },
  glass: { Icon: Wine, label: 'Brinde' },
  star: { Icon: Star, label: 'Estrela' },
}

export default function EventIcon({ name, ...props }) {
  const Icon = EVENT_ICONS[name]?.Icon || GraduationCap
  return <Icon {...props} />
}
