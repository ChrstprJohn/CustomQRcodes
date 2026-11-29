import openArtwork from './gallery-open-art.json'
import photos from './gallery-photo-art.json'

const originalNames = ['Wild Poppy', 'Blue Hour Ceramic', 'Highland Alpaca', 'Moon Jelly', 'Apricot Arcade', 'Garden Koi']

const samples = [
  ...originalNames.map(name => ({ name, artist: 'BrandQR sample' })),
  ...openArtwork.map(({ label: name, ...credit }) => ({ name, ...credit })),
  ...photos.map(({ label: name, ...credit }) => ({ name, ...credit })),
]
const lead = [0, 1, 8, 9, 11, 15]
const order = [...lead, ...samples.map((_, index) => index).filter(index => !lead.includes(index))]

export const galleryArtwork = order.map((sampleIndex, index) => ({
  ...samples[sampleIndex],
  sampleIndex,
  code: import.meta.env.BASE_URL + 'gallery-qr/' + index + '.webp',
  verified: true,
}))
