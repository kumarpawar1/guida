/* SPDX-License-Identifier: AGPL-3.0-or-later. Pure JVM test, no Android/network dependency. */
package org.guida.patenteb;
public final class PilotPolicyTest {
    private static String repeat(String c,int count){StringBuilder s=new StringBuilder();while(count-->0)s.append(c);return s.toString();}
    private static final String E="https://policy-test.example.workers.dev", ID=repeat("a",32), G=repeat("b",32),
        T=repeat("c",64), AUTH="Bearer "+T, TAG="\""+T+"\"", V1=E+"/v1/channels/"+ID,
        V2=E+"/v2/channels/"+ID, U=V2+"/uploads/"+G, D=V2+"/generations/"+G+"/chunks/19";
    private static int checks;
    private static void equal(int expected,int actual){checks++;if(expected!=actual)throw new AssertionError("policy result "+checks);}
    private static int call(String url,String method,String match,String none,String type,String body){
        return leased(url,method,"",match,none,type,body);
    }
    private static int leased(String url,String method,String lease,String match,String none,String type,String body){
        return PilotPolicy.limit(E,url,method,AUTH,T,lease,match,none,type,body);
    }
    public static void main(String[] args){
        equal(PilotPolicy.LEGACY_LIMIT,call(V1,"GET","","","",""));
        equal(4096,call(V1,"PUT","","*","application/json","{}"));
        equal(4096,call(V1,"PUT",TAG,"","application/json","{}"));
        equal(4096,call(V1,"DELETE",TAG,"","",""));
        equal(PilotPolicy.LEGACY_LIMIT,call(V2,"GET","","","",""));
        equal(4096,call(V2,"DELETE",TAG,"","",""));
        equal(4096,call(U,"PUT","","*","application/json","{}"));
        equal(4096,call(U,"PUT",TAG,"","application/json","{}"));
        equal(4096,leased(U+"/chunks/0","PUT",TAG,"","","text/plain",repeat("A",PilotPolicy.CHUNK_LIMIT)));
        equal(4096,leased(U+"/chunks/19","PUT",TAG,"","","text/plain","X"));
        equal(4096,leased(U+"/commit","PUT",TAG,TAG,"","",""));
        equal(4096,leased(U+"/commit","PUT",TAG,"","*","",""));
        equal(4096,leased(U,"DELETE",TAG,"","","",""));
        equal(PilotPolicy.CHUNK_LIMIT,call(D,"GET",TAG,"","",""));
        for(String url:new String[]{V1+"?x=1",V1+"#x",V1+"/",V1.replace(".workers.dev",".workers.dev.invalid"),
            V1.replace("https:","http:"),V1.replace("https://","https://user@"),V1.replace("workers.dev","workers.dev:443"),
            V1.replace("channels/","channels/%2e/"),U+"/chunks/20",U+"/chunks/00",D.replace("/19","/../19"),E+"/health"})
            equal(0,call(url,"GET","","","",""));
        equal(0,call(V1,"GET","","","application/json","{}"));
        equal(0,call(V1,"POST","","*","application/json","{}"));
        equal(0,call(V1,"PUT",TAG,"*","application/json","{}"));
        equal(0,call(V1,"PUT","","*","application/json",repeat("a",PilotPolicy.LEGACY_LIMIT+1)));
        equal(0,call(U,"PUT","","*","application/json",repeat("a",4097)));
        equal(0,leased(U+"/chunks/0","PUT",TAG,"","","text/plain",repeat("a",PilotPolicy.CHUNK_LIMIT+1)));
        equal(0,leased(U+"/chunks/0","PUT",TAG,"","","text/plain","\né"));
        equal(0,leased(U+"/commit","PUT",TAG,"","*","application/json","{}"));
        equal(0,call(D,"GET","","","",""));
        equal(0,PilotPolicy.limit(E,V1,"GET","Bearer "+T+"\n",T,"","","","",""));
        equal(0,PilotPolicy.limit(E,V1,"GET",AUTH,"invalid","","","","",""));
        equal(0,PilotPolicy.limit(E+"/",V1,"GET",AUTH,T,"","","","",""));
        equal(0,PilotPolicy.limit("http://synthetic.invalid.workers.dev",V1,"GET",AUTH,T,"","","","",""));
        equal(0,PilotPolicy.limit(E,V1,"GET",AUTH,T,"","\n","","",""));
        equal(0,PilotPolicy.limit(E,V1,"GET",AUTH,T,"","","","text/plain",""));
        equal(0,call(U+"/chunks/0","PUT","","","text/plain","X"));
        equal(0,call(U+"/commit","PUT",TAG,"","",""));
        equal(0,call(U,"DELETE","","","",""));
        equal(0,leased(U+"/chunks/0","PUT",T,"","","text/plain","X"));
        equal(0,leased(U+"/chunks/0","PUT",TAG+"\n","","","text/plain","X"));
        equal(0,leased(U,"PUT",TAG,"","*","application/json","{}"));
        equal(0,leased(V1,"GET",TAG,"","","",""));
        equal(0,leased(V2,"GET",TAG,"","","",""));
        equal(0,leased(D,"GET",TAG,TAG,"","",""));
        equal(0,leased(V2,"DELETE",TAG,TAG,"","",""));
        equal(0,PilotPolicy.limit(PilotPolicy.INERT_ENDPOINT,PilotPolicy.INERT_ENDPOINT+"/v2/channels/"+ID,"GET",AUTH,T,"","","","",""));
        System.out.println("PASS "+checks+" Android native relay policy checks (no networking)");
    }
}
