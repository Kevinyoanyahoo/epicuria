import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error) => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Connexion nécessaire pour la voix naturelle en ligne.' }, { status: 401 });
    const input = await req.json().catch(() => ({}));
    const text = typeof input.text === 'string' ? input.text.replace(/<[^>]*>/g, '').trim() : '';
    if (!text || text.length > 900 || !['fr', 'en'].includes(input.language) || typeof input.female !== 'boolean') {
      return Response.json({ error: 'Dialogue invalide ou trop long.' }, { status: 400 });
    }
    const result = await base44.asServiceRole.integrations.Core.GenerateSpeech({
      text, voice: input.female ? 'honey' : 'river', language_code: input.language,
    });
    return Response.json({ url: result.url });
  } catch (error) {
    return Response.json({ error: 'La voix naturelle est momentanément indisponible.' }, { status: 500 });
  }
}