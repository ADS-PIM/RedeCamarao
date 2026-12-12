import { brandLogoUrl } from '../data/brand'

export function Brand() {
  return <img className="brand-logo" src={brandLogoUrl} width={1200} height={320} alt="" loading="eager" fetchPriority="high" decoding="sync" />
}
