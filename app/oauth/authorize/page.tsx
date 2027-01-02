import { checkAuthorize } from '@/lib/oauth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Holo · Claude' };

/** Écran d'autorisation : relier Claude à l'app. Le code d'accès est toujours demandé. */
export default async function Authorize({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const p = checkAuthorize(q);
  const locked = q.error === 'locked', left = Number(q.left), mins = Number(q.m) || 15;
  const msg = locked ? `Trop d’essais : réessaie dans ${mins} min · Too many attempts: try again in ${mins} min`
    : q.error ? `Code incorrect, ${left} essai${left > 1 ? 's' : ''} restant${left > 1 ? 's' : ''} · Wrong code, ${left} left` : '';
  const mute = { margin: 0, color: '#a9bfd0', fontSize: 15, lineHeight: 1.5 };
  return (
    <main style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, boxSizing: 'border-box', background: 'radial-gradient(60% 55% at 50% 40%,#0d2a44,#03080e)' }}>
      <form method="post" action="/api/oauth/approve" style={{ width: '100%', maxWidth: 380, boxSizing: 'border-box', borderRadius: 22, padding: 24, display: 'flex', flexDirection: 'column', gap: 14, background: '#07111b', border: '1px solid rgba(130,205,255,.12)' }}>
        <span style={{ color: '#a9bfd0', fontSize: 15, fontWeight: 600 }}>Holo</span>
        {!p.ok ? <>
          <h1 style={{ margin: 0, fontSize: 24 }}>Lien incomplet</h1>
          <p style={mute}>Recommence depuis Claude. · Start again from Claude.</p>
        </> : <>
          <h1 style={{ margin: 0, fontSize: 24 }}>Relier Claude à Holo ?</h1>
          <p style={mute}>Claude pourra noter, corriger et retirer tes repas, et lire tes objectifs, tes repas et tes séances du jour. · Claude will be able to log, edit and remove your meals, and read your targets, meals and workouts.</p>
          <p style={mute}>Retour vers / Returns to: <b style={{ color: '#e7f3fb' }}>{new URL(p.value.redirect_uri).hostname}</b></p>
          <p style={{ ...mute, color: '#f0bd5c' }}>Continue seulement si tu viens d’ajouter Holo dans ton Claude. · Only continue if you have just added Holo in your own Claude.</p>
          {Object.entries({ ...p.value, response_type: 'code', code_challenge_method: 'S256' }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <label htmlFor="password" style={{ color: '#a9bfd0', fontSize: 14 }}>Code d’accès · Access code</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required style={{ minHeight: 48, borderRadius: 12, border: '1px solid rgba(130,205,255,.3)', background: '#0b1825', color: '#e7f3fb', padding: '0 14px', fontSize: 16 }} />
          {msg ? <p role="alert" style={{ margin: 0, color: '#ff8c9c', fontSize: 14 }}>{msg}</p> : null}
          <button type="submit" disabled={locked} style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#dff6ff', color: '#03080e', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Relier · Connect</button>
        </>}
      </form>
    </main>
  );
}
