import campus from '../assets/campus-1448.webp'
import campusSmall from '../assets/campus-768.webp'

// Sharing these attributes lets demo headers reuse the image already loaded for the map.
export const mapImage = {
  src: campus,
  srcSet: `${campusSmall} 768w, ${campus} 1448w`,
  sizes: '(max-width: 839px) min(89vw, 600px), (max-width: 1370px) 50vw, 680px',
}
