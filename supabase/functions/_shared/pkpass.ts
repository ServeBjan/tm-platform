/**
 * Builds and signs an Apple Wallet .pkpass (a zip of pass.json, pictures, a manifest of SHA-1
 * hashes and a detached PKCS#7 signature made with the pass certificate + Apple's WWDR cert).
 */
import forge from 'npm:node-forge@1.3.1';
import { zipSync } from 'npm:fflate@0.8.2';

const enc = new TextEncoder();

async function sha1Hex(bytes: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest('SHA-1', bytes as BufferSource);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface AppleCreds {
  passTypeId: string;
  teamId: string;
  certPem: string;
  keyPem: string;
  keyPassword?: string;
  wwdrPem: string;
}

export function appleCreds(): AppleCreds | null {
  const env = (k: string) => Deno.env.get(k) ?? '';
  const c = {
    passTypeId: env('APPLE_PASS_TYPE_ID'),
    teamId: env('APPLE_TEAM_ID'),
    certPem: env('APPLE_PASS_CERT_PEM').replace(/\\n/g, '\n'),
    keyPem: env('APPLE_PASS_KEY_PEM').replace(/\\n/g, '\n'),
    keyPassword: env('APPLE_PASS_KEY_PASSWORD') || undefined,
    wwdrPem: env('APPLE_WWDR_PEM').replace(/\\n/g, '\n'),
  };
  return c.passTypeId && c.teamId && c.certPem && c.keyPem && c.wwdrPem ? c : null;
}

function sign(manifest: Uint8Array, creds: AppleCreds): Uint8Array {
  const cert = forge.pki.certificateFromPem(creds.certPem);
  const wwdr = forge.pki.certificateFromPem(creds.wwdrPem);
  const key = creds.keyPassword ? forge.pki.decryptRsaPrivateKey(creds.keyPem, creds.keyPassword) : forge.pki.privateKeyFromPem(creds.keyPem);
  if (!key) throw new Error('Pass key could not be read');
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(new TextDecoder().decode(manifest), 'utf8');
  p7.addCertificate(cert);
  p7.addCertificate(wwdr);
  p7.addSigner({
    key,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: new Date() },
    ],
  });
  p7.sign({ detached: true });
  const der = forge.asn1.toDer(p7.toAsn1()).getBytes();
  const out = new Uint8Array(der.length);
  for (let i = 0; i < der.length; i += 1) out[i] = der.charCodeAt(i) & 0xff;
  return out;
}

/** files: name → bytes (pass.json is added from passJson). */
export async function buildPkpass(passJson: unknown, files: Record<string, Uint8Array>, creds: AppleCreds): Promise<Uint8Array> {
  const all: Record<string, Uint8Array> = { 'pass.json': enc.encode(JSON.stringify(passJson)), ...files };
  const manifest: Record<string, string> = {};
  for (const [name, bytes] of Object.entries(all)) manifest[name] = await sha1Hex(bytes);
  const manifestBytes = enc.encode(JSON.stringify(manifest));
  all['manifest.json'] = manifestBytes;
  all['signature'] = sign(manifestBytes, creds);
  return zipSync(all, { level: 6 });
}
