// SPDX-License-Identifier: AGPL-3.0-or-later
// Allowlisted, value-free diagnostics. Never emit request URLs, headers, bodies,
// credentials, raw exception messages or actual revision tags.
const strong=/^"[a-f0-9]{64}"$/;
const weak=/^W\/"[a-f0-9]{64}"$/;
const methods=new Set(['GET','PUT','DELETE','OPTIONS']);
const encodings=new Set(['gzip','br','zstd','deflate','identity']);
export function describeResponse(number,method,response){
 const tag=response.headers.get('etag');
 const encoding=response.headers.get('content-encoding');
 return {request:number,method:methods.has(method)?method:'other',status:response.status,
  etag:tag===null?'missing':strong.test(tag)?'strong':weak.test(tag)?'weak':'other',
  encoding:encoding===null?'absent':encodings.has(encoding)?encoding:'other',
  json:/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''),
  noTransform:/(?:^|,\s*)no-transform(?:,|$)/i.test(response.headers.get('cache-control')||''),
  retryAfter:response.headers.has('retry-after')};
}
