import { APEX_HOST } from "@/lib/site/hosts";

/**
 * Personal Agent Protocol manifest, website-only: no agent, API or session interface is declared,
 * so no auth issuer is either. organization.domain must equal the requested host minus "www.".
 */
export function poppyManifest(host: string | null) {
  const h = (host ?? APEX_HOST).toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  return { protocol_version: "0.1", organization: { name: "Security Exile", domain: h || APEX_HOST }, web: {} };
}
