/* Guida Android edition. SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

import java.util.regex.Pattern;

/** Pure, testable API boundary. No navigation, redirects, arbitrary headers or URLs. */
final class PilotPolicy {
    static final String INERT_ENDPOINT="https://synthetic.invalid.workers.dev";
    static final int LEGACY_LIMIT=768*1024, CHUNK_LIMIT=256*1024, MANIFEST_LIMIT=4096;
    private static final String ID="[a-f0-9]{32}", ORD="(?:[0-9]|1[0-9])";
    private static final Pattern ENDPOINT=Pattern.compile("https://[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.workers\\.dev");
    private static final Pattern TAG=Pattern.compile("\"[a-f0-9]{64}\"");
    private static final Pattern TOKEN=Pattern.compile("[a-f0-9]{64}");
    private static final Pattern V1=Pattern.compile("/v1/channels/"+ID);
    private static final Pattern V2=Pattern.compile("/v2/channels/"+ID);
    private static final Pattern UPLOAD=Pattern.compile("/v2/channels/"+ID+"/uploads/"+ID);
    private static final Pattern CHUNK=Pattern.compile("/v2/channels/"+ID+"/uploads/"+ID+"/chunks/"+ORD);
    private static final Pattern COMMIT=Pattern.compile("/v2/channels/"+ID+"/uploads/"+ID+"/commit");
    private static final Pattern DOWNLOAD=Pattern.compile("/v2/channels/"+ID+"/generations/"+ID+"/chunks/"+ORD);
    static boolean endpoint(String value){return value!=null&&ENDPOINT.matcher(value).matches();}
    static boolean tag(String value){return value!=null&&TAG.matcher(value).matches();}
    static boolean token(String value){return value!=null&&TOKEN.matcher(value).matches();}
    static boolean retryAfter(String value){return value!=null&&value.matches("[0-9]{1,6}");}
    private static boolean empty(String value){return value==null||value.isEmpty();}
    private static boolean precondition(String match,String none){return (tag(match)&&empty(none))||(empty(match)&&"*".equals(none));}
    private static boolean ascii(String body,int limit){
        if(body==null||body.isEmpty()||body.length()>limit)return false;
        for(int i=0;i<body.length();i++)if(body.charAt(i)<32||body.charAt(i)>126)return false;
        return true;
    }
    // Returns a per-route response byte limit, or zero when the entire request is invalid.
    static int limit(String endpoint,String resource,String method,String authorization,String pilotKey,String lease,
                     String match,String none,String type,String body){
        if(INERT_ENDPOINT.equals(endpoint)||!endpoint(endpoint)||resource==null||resource.length()>512||!resource.startsWith(endpoint+"/")||
           authorization==null||authorization.length()!=71||!authorization.startsWith("Bearer ")||
           !token(authorization.substring(7))||!token(pilotKey))return 0;
        String path=resource.substring(endpoint.length());
        boolean noBody=empty(body)&&empty(type), noTag=empty(match)&&empty(none);
        boolean noLease=empty(lease), hasLease=tag(lease);
        if(V1.matcher(path).matches()&&noLease){
            if("GET".equals(method)&&noBody&&noTag)return LEGACY_LIMIT;
            if("DELETE".equals(method)&&noBody&&tag(match)&&empty(none))return MANIFEST_LIMIT;
            if("PUT".equals(method)&&"application/json".equals(type)&&precondition(match,none)&&ascii(body,LEGACY_LIMIT))return MANIFEST_LIMIT;
        }else if(V2.matcher(path).matches()&&noLease){
            // A v2 root read can return the existing v1 encrypted envelope during
            // migration. The shared client validates the manifest/envelope format.
            if("GET".equals(method)&&noBody&&noTag)return LEGACY_LIMIT;
            if("DELETE".equals(method)&&noBody&&tag(match)&&empty(none))return MANIFEST_LIMIT;
        }else if(UPLOAD.matcher(path).matches()){
            if("PUT".equals(method)&&noLease&&"application/json".equals(type)&&precondition(match,none)&&ascii(body,MANIFEST_LIMIT))return MANIFEST_LIMIT;
            if("DELETE".equals(method)&&hasLease&&noBody&&noTag)return MANIFEST_LIMIT;
        }else if(CHUNK.matcher(path).matches()&&hasLease){
            if("PUT".equals(method)&&"text/plain".equals(type)&&noTag&&ascii(body,CHUNK_LIMIT))return MANIFEST_LIMIT;
        }else if(COMMIT.matcher(path).matches()&&hasLease){
            if("PUT".equals(method)&&noBody&&precondition(match,none))return MANIFEST_LIMIT;
        }else if(DOWNLOAD.matcher(path).matches()&&noLease){
            if("GET".equals(method)&&noBody&&tag(match)&&empty(none))return CHUNK_LIMIT;
        }
        return 0;
    }
    private PilotPolicy(){}
}
