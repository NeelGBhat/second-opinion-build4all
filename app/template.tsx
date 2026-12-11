/** Re-mounts on every navigation: a short, calm entrance (skipped when reduced motion is requested). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
