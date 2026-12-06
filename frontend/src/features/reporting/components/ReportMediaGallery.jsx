// Owner: Hermosada
import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ApiRequestError } from '@/core/api/client'
import { useSession } from '@/core/session/useSession'

export function ReportMediaGallery({ media }) {
  if (!media?.length) {
    return <p className="text-sm text-muted-foreground">No photos attached.</p>
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {media.map((item) => (
        <ReportMediaImage key={item.mediaId} item={item} />
      ))}
    </div>
  )
}

function ReportMediaImage({ item }) {
  const { userId } = useSession()
  const image = useQuery({
    queryKey: ['reporting', 'media', item.mediaId, userId],
    enabled: userId != null,
    queryFn: async () => {
      const response = await fetch(item.url, {
        headers: { Accept: item.mediaType, 'X-User-Id': String(userId) },
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new ApiRequestError(response.status, body?.message ?? response.statusText)
      }
      return response.blob()
    },
  })
  const src = useMemo(() => (image.data ? URL.createObjectURL(image.data) : null), [image.data])

  useEffect(() => () => {
    if (src) URL.revokeObjectURL(src)
  }, [src])

  if (image.isPending) return <div className="aspect-square animate-pulse rounded-md bg-muted" role="status">Loading photo…</div>
  if (image.isError) {
    return (
      <p className="col-span-3 text-sm text-destructive" role="alert">
        Couldn't load photo: {image.error.message}
      </p>
    )
  }
  return <img src={src} alt="Photo attached to this report" className="aspect-square w-full rounded-md border object-cover" />
}
