export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; left?: string; m?: string }> }) {
  const { error, left, m } = await searchParams;
  const locked = error === 'locked';
  const n = Number(left), mins = Number(m) || 15;
  const msg = locked
    ? `Trop d’essais : réessaie dans ${mins} min · Too many attempts: try again in ${mins} min`
    : n === 1 ? 'Code incorrect, 1 essai restant · Wrong code, 1 attempt left'
    : n > 1 ? `Code incorrect, ${n} essais restants · Wrong code, ${n} attempts left`
    : 'Code incorrect · Wrong code';
  const field = { minHeight: 48, borderRadius: 12, border: '1px solid rgba(130,205,255,.2)', background: '#0b1825', color: '#e7f3fb', padding: '0 14px', fontSize: 16 };
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'radial-gradient(60% 55% at 50% 40%,#0d2a44,#03080e)' }}>
      <form method="post" action="/api/login" style={{ width: '100%', maxWidth: 360, borderRadius: 22, padding: 24, display: 'flex', flexDirection: 'column', gap: 14, background: '#07111b', border: '1px solid rgba(130,205,255,.12)' }}>
        <span style={{ color: '#8ea6b8', fontSize: 15, fontWeight: 600 }}>Wellness Hologram</span>
        <h1 style={{ margin: 0, fontSize: 26 }}>Code d’accès</h1>
        <label htmlFor="password" style={{ color: '#8ea6b8', fontSize: 14 }}>Access code</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required style={field} />
        {error ? <p role="alert" style={{ margin: 0, color: '#ff6c80', fontSize: 14 }}>{msg}</p> : null}
        <button type="submit" disabled={locked} style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#62d6ff', color: '#03080e', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Entrer · Enter</button>
      </form>
    </main>
  );
}
