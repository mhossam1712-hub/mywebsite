import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Abdalla Eye Clinic',
    short_name: 'Abdalla Eye',
    description:
      'Specialist ophthalmology clinic in Alexandria, Egypt offering LASIK, cataract surgery, glaucoma management, retina care, and comprehensive eye exams.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0e7490',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
