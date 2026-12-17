import Link from 'next/link';
export default function PhaseNotice({ title, phase, children }: {title: string; phase: number; children: React.ReactNode}) {
  return <section className="notice"><p className="eyebrow">Development preview · Phase 1</p><h1>{title}</h1><p>{children}</p><p className="status">Scheduled for phase {phase}. This feature is not available yet.</p><Link className="button" href="/">Return to project overview</Link></section>;
}
