// REQ-627: the Nova mark without its sky disc; the still variant under reduced motion.
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function DatabricksLogo({ className = 'w-8 h-8' }) {
  return <img src={reduced() ? '/favicon.svg#barestill' : '/favicon.svg#bare'} alt="go/inspire" className={className} />;
}
