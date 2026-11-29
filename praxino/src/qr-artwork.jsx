import React, { useState } from 'react'
import { galleryArtwork } from '../../src/samples'

const featuredSamples = [0, 1, 3, 4, 5, 2, 37, 38, 11, 41, 29, 7]

export const featuredArtwork = featuredSamples.map(sampleIndex => {
  const item = galleryArtwork.find(item => item.sampleIndex === sampleIndex)
  return {
    ...item,
    artist: item.artist === 'BrandQR sample' ? 'BrandQR' : item.artist,
    shortTitle: sampleIndex === 29 ? 'Figure of Autumn' : undefined,
  }
})

export function QrArtworkImage({ item, alt = '', loading = 'lazy', fetchPriority }) {
  const [result, setResult] = useState(null)
  const status = result?.src === item.code ? result.status : 'loading'

  return <span className="qr-art-window" data-image-status={status}>
    <img src={item.code} alt={alt} width="512" height="512" loading={loading} fetchPriority={fetchPriority} draggable="false"
      onLoad={() => setResult({ src: item.code, status: 'loaded' })}
      onError={() => setResult({ src: item.code, status: 'unavailable' })} />
  </span>
}
