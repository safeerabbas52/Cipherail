export function generateStaticParams() {
  return [];
}

export default function NotFound() {
  return (
    <div style={{ display: 'flex', minHeight: '60vh', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center' }}>
      <h2 style={{ marginBottom: '0.5rem', fontSize: '1.5rem', fontWeight: 'bold' }}>Page Not Found</h2>
      <p style={{ marginBottom: '1.5rem', color: '#64748b' }}>Could not find the requested page.</p>
      <a href="/" style={{ padding: '0.5rem 1rem', background: '#0284c7', color: '#fff', borderRadius: '0.375rem', textDecoration: 'none' }}>Return Home</a>
    </div>
  );
}
